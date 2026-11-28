/**
 * Resilient outbound HTTP client with timeout, bounded GET retries,
 * and per-origin circuit breaker protection for inter-service calls.
 */

const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_RETRY_DELAY_MS = 150;
const CIRCUIT_FAILURE_THRESHOLD = 5;
const CIRCUIT_RESET_TIMEOUT_MS = 15000;
const MAX_CIRCUIT_ORIGINS = 100;

/** @type {Map<string, { failures: number, openedAt: number, halfOpenInFlight: boolean }>} */
const circuitStates = new Map();

function getOriginKey(url) {
  try {
    return new URL(url).origin;
  } catch {
    return String(url || 'unknown');
  }
}

function getCircuitState(origin) {
  let state = circuitStates.get(origin);
  if (!state) {
    if (circuitStates.size >= MAX_CIRCUIT_ORIGINS) {
      const oldestKey = circuitStates.keys().next().value;
      if (oldestKey !== undefined) {
        circuitStates.delete(oldestKey);
      }
    }
    state = { failures: 0, openedAt: 0, halfOpenInFlight: false };
    circuitStates.set(origin, state);
  }
  return state;
}

function assertCircuitAvailable(origin) {
  const state = getCircuitState(origin);
  if (state.openedAt === 0) {
    return { isHalfOpenProbe: false };
  }

  const elapsed = Date.now() - state.openedAt;
  if (elapsed < CIRCUIT_RESET_TIMEOUT_MS) {
    const err = new Error(`Circuit breaker open for upstream ${origin}`);
    err.code = 'CIRCUIT_OPEN';
    err.statusCode = 503;
    throw err;
  }

  if (state.halfOpenInFlight) {
    const err = new Error(`Circuit breaker half-open probe already active for ${origin}`);
    err.code = 'CIRCUIT_OPEN';
    err.statusCode = 503;
    throw err;
  }

  state.halfOpenInFlight = true;
  return { isHalfOpenProbe: true };
}

function recordCircuitSuccess(origin) {
  const state = getCircuitState(origin);
  state.failures = 0;
  state.openedAt = 0;
  state.halfOpenInFlight = false;
}

function recordCircuitFailure(origin) {
  const state = getCircuitState(origin);
  state.halfOpenInFlight = false;
  state.failures += 1;
  if (state.failures >= CIRCUIT_FAILURE_THRESHOLD || state.openedAt > 0) {
    state.openedAt = Date.now();
  }
}

function releaseHalfOpen(origin) {
  const state = circuitStates.get(origin);
  if (state) {
    state.halfOpenInFlight = false;
  }
}

function buildTimeoutSignal(timeoutMs, externalSignal) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!externalSignal) {
    return timeoutSignal;
  }
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([externalSignal, timeoutSignal]);
  }
  return timeoutSignal;
}

function sleep(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
  });
}

/**
 * Resets circuit breaker state (all origins or a specific origin). Intended for tests.
 * @param {string} [origin]
 */
export function resetCircuitBreaker(origin) {
  if (origin) {
    circuitStates.delete(getOriginKey(origin));
    return;
  }
  circuitStates.clear();
}

/**
 * Executes fetch() with AbortSignal.timeout, per-origin circuit breaker,
 * and bounded retries exclusively for idempotent GET requests.
 *
 * @param {string} url
 * @param {RequestInit & { timeoutMs?: number, retries?: number, retryDelayMs?: number, bypassCircuitBreaker?: boolean }} [options]
 * @returns {Promise<Response>}
 */
export async function fetchWithTimeout(url, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries,
    retryDelayMs = DEFAULT_RETRY_DELAY_MS,
    bypassCircuitBreaker = false,
    signal: externalSignal,
    ...fetchOptions
  } = options;

  const method = String(fetchOptions.method || 'GET').trim().toUpperCase();
  const maxRetries = method === 'GET' ? Math.min(2, Math.max(0, retries ?? 1)) : 0;
  const origin = getOriginKey(url);

  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    let probeAcquired = false;
    if (!bypassCircuitBreaker) {
      const check = assertCircuitAvailable(origin);
      probeAcquired = check.isHalfOpenProbe;
    }

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        method,
        signal: buildTimeoutSignal(timeoutMs, externalSignal)
      });

      if (response.status >= 500) {
        if (!bypassCircuitBreaker) {
          recordCircuitFailure(origin);
        }
        if (attempt < maxRetries) {
          await sleep(retryDelayMs * (attempt + 1));
          continue;
        }
        return response;
      }

      if (!bypassCircuitBreaker) {
        recordCircuitSuccess(origin);
      }
      return response;
    } catch (error) {
      lastError = error;
      if (probeAcquired) {
        releaseHalfOpen(origin);
      }
      const isCallerAbort = Boolean(externalSignal?.aborted);
      if (!bypassCircuitBreaker && !isCallerAbort) {
        recordCircuitFailure(origin);
      }
      if (isCallerAbort || attempt >= maxRetries) {
        throw error;
      }
      await sleep(retryDelayMs * (attempt + 1));
    }
  }

  throw lastError || new Error(`HTTP request failed for ${url}`);
}

/**
 * Executes fetchWithTimeout and parses JSON body safely without throwing on non-JSON payloads.
 *
 * @param {string} url
 * @param {RequestInit & { timeoutMs?: number, retries?: number, retryDelayMs?: number, bypassCircuitBreaker?: boolean }} [options]
 * @returns {Promise<{ ok: boolean, status: number, data: any, text: string, response: Response }>}
 */
export async function fetchJsonWithTimeout(url, options = {}) {
  const response = await fetchWithTimeout(url, options);
  const text = await response.text().catch(() => '');
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
    text,
    response
  };
}
