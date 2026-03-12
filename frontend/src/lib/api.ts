const API_BASE = import.meta.env.VITE_API_URL || "";

interface ApiOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
  isFormData?: boolean;
}

/**
 * Enhances the native fetch API with automatic JWT token attachment and error handling.
 * 
 * @template T - The expected response type.
 * @param path - The API endpoint path (relative to API_BASE).
 * @param options - Configuration for the request (method, body, headers).
 * @returns A promise resolving to the JSON response.
 * @throws Error if the response is not OK.
 */
export async function apiFetch<T = any>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const { method = "GET", body, headers = {}, isFormData = false } = options;

  const token = localStorage.getItem("access_token");

  const defaultHeaders: Record<string, string> = {};

  if (token) {
    defaultHeaders["Authorization"] = `Bearer ${token}`;
  }

  if (!isFormData && body) {
    defaultHeaders["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { ...defaultHeaders, ...headers },
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `Request failed with status ${res.status}`);
  }

  return res.json();
}

/**
 * Creates a WebSocket connection for real-time communication.
 * Automatically handles protocol switching (http -> ws) and token attachment.
 * 
 * @param path - The WebSocket endpoint path.
 * @returns A new WebSocket instance.
 */
export function createWebSocket(path: string): WebSocket {
  const API_BASE =
    import.meta.env.VITE_API_URL || "http://localhost:8000";

  const wsBase = API_BASE
    .replace("http://", "ws://")
    .replace("https://", "wss://");

  const token = localStorage.getItem("access_token");

  const url = `${wsBase}${path}?token=${token}`;

  console.log("WS CONNECT:", url); // debug

  return new WebSocket(url);
}