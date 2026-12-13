const baseUrl = process.env.NEXT_PUBLIC_SERVICE_EXECUTOR_API_BASE_URL;

if (!baseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SERVICE_EXECUTOR_API_BASE_URL env variable.");
}

export const API_BASE_URL = baseUrl.replace(/\/$/, "");

const DEFAULT_TIMEOUT_MS = 15000;

let passwordRotationHandler: (() => void) | null = null;

export function registerPasswordRotationHandler(handler: () => void): void {
  passwordRotationHandler = handler;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal: externalSignal, headers, cache, ...restOptions } = options;

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const normalizedHeaders = new Headers(headers);
  if (!normalizedHeaders.has("Content-Type")) {
    normalizedHeaders.set("Content-Type", "application/json");
  }

  const hasAuth = normalizedHeaders.has("Authorization");
  const resolvedCache: RequestCache = cache ?? (hasAuth ? "no-store" : "default");

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...restOptions,
      headers: normalizedHeaders,
      cache: resolvedCache,
      signal: controller.signal,
    });

    if (!response.ok) {
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const payload = (await response.json()) as { message?: string; code?: string; error?: unknown };

        const rawError = payload?.error;
        const errorCode =
          (rawError && typeof rawError === "object" && "code" in rawError
            ? String((rawError as { code?: unknown }).code || "")
            : "") ||
          (payload?.code ? String(payload.code) : "") ||
          undefined;
        const details =
          rawError && typeof rawError === "object" && "details" in rawError
            ? (rawError as { details?: unknown }).details
            : rawError;
        const detailMessage =
          details === undefined || details === null
            ? ""
            : typeof details === "object"
              ? JSON.stringify(details, null, 2)
              : String(details);

        const fallbackMessage = `${response.status} ${response.statusText}`.trim();
        const message = payload?.message
          ? `${payload.message}${detailMessage ? " - " + detailMessage : ""}`
          : detailMessage || fallbackMessage || "Request failed";
        if (response.status === 403 && errorCode === "PASSWORD_CHANGE_REQUIRED" && passwordRotationHandler) {
          passwordRotationHandler();
        }
        throw new ApiError(message, response.status, details, errorCode);
      }

      const message = await response.text();
      throw new ApiError(message || `${response.status} ${response.statusText}` || "Request failed", response.status);
    }

    const data = (await response.json()) as T;
    return data;
  } catch (error) {
    if (timedOut) {
      throw new ApiError(`Request timed out after ${timeoutMs}ms`, 408);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
