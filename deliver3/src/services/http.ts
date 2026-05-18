const baseUrl = process.env.NEXT_PUBLIC_SERVICE_EXECUTOR_API_BASE_URL;

if (!baseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SERVICE_EXECUTOR_API_BASE_URL env variable.");
}

export const API_BASE_URL = baseUrl.replace(/\/$/, "");

export async function apiRequest<T>(path: string, options: RequestInit = {}) {
  const timestamp = new Date().toISOString();
  const method = options.method || 'GET';
  console.log(`[apiRequest] ${timestamp} | ${method} ${API_BASE_URL}${path}`);
  
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  
  console.log(`[apiRequest] Response status: ${response.status}`);

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { message?: string; error?: any };

      // Try to extract detailed validation errors
      const details = payload?.error && typeof payload.error === "object" && 'details' in payload.error ? payload.error.details : payload?.error;
      const detailMessage = details && typeof details === "object" ? JSON.stringify(details, null, 2) : String(details ?? '');

      const fallbackMessage = `${response.status} ${response.statusText}`.trim();
      const message = payload?.message ? `${payload.message}${detailMessage ? ' - ' + detailMessage : ''}` : detailMessage || fallbackMessage || 'Request failed';
      throw new Error(message);
    }

    const message = await response.text();
    throw new Error(message || `${response.status} ${response.statusText}` || "Request failed");
  }

  const data = (await response.json()) as T;
  console.log(`[apiRequest] Response data received`);
  return data;
}
