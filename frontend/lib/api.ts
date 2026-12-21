const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api";

export function apiUrl(path: string) {
  const url = base.replace(/\/+$/, "") + "/" + path;
  // Keep development cookies same-site when the page is opened via localhost.
  if (typeof window !== "undefined" && /^http:\/\/(localhost|127\.0\.0\.1):/.test(url)) {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return url.replace(/^http:\/\/[^:]+/, "http://" + host);
    }
  }
  return url;
}

export type Profile = {
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  date_joined: string;
};

export type Fields = Record<string, string>;
export type Errors = Record<string, string[]>;

export class AuthError extends Error {
  constructor(readonly status: number, readonly errors: Errors) {
    super("Account request failed");
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl("auth/" + path + "/"), {
    cache: "no-store",
    credentials: "include",
    signal: AbortSignal.timeout(12000),
    ...options,
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json();
  if (!response.ok) {
    throw new AuthError(response.status, result.errors ?? {
      non_field_errors: ["Unable to complete your request. Please try again."],
    });
  }
  return result;
}

export function currentUser(signal: AbortSignal) {
  return request<Profile>("me", {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });
}

type AuthRoute = "register" | "login" | "logout" | "me" | "change-password"
  | "forgot-password" | "reset-password";

export async function submitAuth<T>(path: AuthRoute, fields: Fields = {}) {
  // Login rotates the CSRF secret. Get a fresh masked token before every write.
  const { csrfToken } = await request<{ csrfToken: string }>("csrf");
  return request<T>(path, {
    method: path === "me" ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json", "X-CSRFToken": csrfToken },
    body: JSON.stringify(fields),
  });
}
