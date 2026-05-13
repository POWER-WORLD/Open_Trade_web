const baseUrl = process.env.NEXT_PUBLIC_SERVICE_EXECUTOR_API_BASE_URL;

if (!baseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SERVICE_EXECUTOR_API_BASE_URL env variable.");
}

export const API_BASE_URL = baseUrl.replace(/\/$/, "");

export async function apiRequest<T>(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { message?: string; error?: { details?: unknown } | unknown };
      const details = payload.error && typeof payload.error === "object" && "details" in payload.error ? (payload.error as { details?: unknown }).details : null;
      const detailMessage = details && typeof details === "object" ? JSON.stringify(details) : null;
      throw new Error(payload.message || detailMessage || "Request failed");
    }

    const message = await response.text();
    throw new Error(message || "Request failed");
  }

  return (await response.json()) as T;
}
