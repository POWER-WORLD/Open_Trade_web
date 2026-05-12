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
    const message = await response.text();
    throw new Error(message || "Request failed");
  }

  return (await response.json()) as T;
}
