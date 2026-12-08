const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:6733/api/v1";

export const TOKEN_STORAGE_KEY = "infraaudit_access_token";
export const USER_STORAGE_KEY = "infraaudit_user";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthSession(token: string, user: unknown): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event("infraaudit-auth-changed"));
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.dispatchEvent(new Event("infraaudit-auth-changed"));
}

export async function apiClient<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE.replace(/\/$/, "")}${normalizedPath}`;
  const token = getStoredToken();

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    cache: options.cache ?? "no-store",
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      (payload && (payload.message || payload.error)) ||
      `Request failed with status ${res.status}`;
    throw new Error(Array.isArray(message) ? message.join(", ") : String(message));
  }

  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
}

