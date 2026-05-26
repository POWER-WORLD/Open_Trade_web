const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '';

type UnauthorizedHandler = (error: Error & { status?: number; payload?: unknown }) => void | Promise<void>;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null): void => {
  unauthorizedHandler = handler;
};

type ApiRequestOptions = {
  token?: string;
  headers?: Record<string, string>;
  body?: unknown;
  method?: string;
  [key: string]: unknown;
};

export const apiRequest = async (path: string, options: ApiRequestOptions = {}) => {
  const { token, headers = {}, body, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const error = new Error(data?.message || 'Request failed') as Error & {
      status?: number;
      payload?: unknown;
    };
    error.status = response.status;
    error.payload = data;

    if (response.status === 401 && unauthorizedHandler) {
      await unauthorizedHandler(error);
    }

    throw error;
  }

  return data;
};

export const getApiBaseUrl = () => API_BASE_URL;
