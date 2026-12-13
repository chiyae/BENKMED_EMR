export const AUTH_TOKEN_STORAGE_KEY = 'opd_auth_token';

type UnauthorizedHandler = (reason?: string) => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export function getAuthToken(): string | null {
  try {
    return sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string) {
  try {
    sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {}
}

export function clearAuthToken() {
  try {
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {}
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(init.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(input, {
    ...init,
    headers,
  });

  const urlStr = typeof input === 'string' ? input : input.toString();
  const isLoginEndpoint = urlStr.includes('/api/auth/login') || urlStr.includes('/api/auth/change-password');

  if (res.status === 401 && !isLoginEndpoint && unauthorizedHandler) {
    let reason = 'Your session expired. Please sign in again.';
    try {
      const cloned = res.clone();
      const data = await cloned.json();
      if (data?.error) reason = data.error;
    } catch {}
    unauthorizedHandler(reason);
  }

  return res;
}
