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

  // Bypass ngrok browser warning
  defaultHeaders["ngrok-skip-browser-warning"] = "true";

  if (!isFormData && body) {
    defaultHeaders["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { ...defaultHeaders, ...headers },
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get("content-type");

  if (!res.ok) {
    let errorDetail = "Unknown error";
    if (contentType && contentType.includes("application/json")) {
      const error = await res.json().catch(() => ({ detail: "Unknown error" }));
      errorDetail = error.detail || `Request failed with status ${res.status}`;
    } else {
      errorDetail = `Server returned ${res.status} (${res.statusText}). Expected JSON but got ${contentType || 'plain text'}.`;
    }

    if (res.status === 401) {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
    throw new Error(errorDetail);
  }

  if (contentType && contentType.includes("application/json")) {
    return res.json();
  } else {
    const text = await res.text();
    console.error("Non-JSON response:", text.substring(0, 200));
    throw new Error(`Expected JSON response but received ${contentType || 'HTML/Text'}. Check your VITE_API_URL if using ngrok.`);
  }
}

/**
 * Creates a WebSocket connection for real-time communication.
 * Automatically handles protocol switching (http -> ws) and token attachment.
 * 
 * @param path - The WebSocket endpoint path.
 * @returns A new WebSocket instance.
 */
export function createWebSocket(path: string): WebSocket {
  const wsBase = API_BASE
    .replace("http://", "ws://")
    .replace("https://", "wss://");

  const token = localStorage.getItem("access_token");

  const separator = path.includes("?") ? "&" : "?";
  const url = `${wsBase}${path}${separator}token=${token}`;

  console.log("WS CONNECT:", url); // debug

  return new WebSocket(url);
}