import { auth } from './firebase';

let inMemoryAuthToken: string | null = null;

type UnauthorizedHandler = (reason?: string) => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setAuthToken(token: string) {
  inMemoryAuthToken = token;
}

export function clearAuthToken() {
  inMemoryAuthToken = null;
}

export async function getActiveBearerToken(): Promise<string | null> {
  try {
    await auth.authStateReady();
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken();
    }
  } catch {}
  return getAuthToken();
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = await getActiveBearerToken();
  const headers = new Headers(init.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (init.body && !headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(input, {
    ...init,
    credentials: init.credentials ?? 'same-origin',
    headers,
  });

  const urlStr = typeof input === 'string' ? input : input.toString();
  const isLoginEndpoint =
    urlStr.includes('/api/auth/login') ||
    urlStr.includes('/api/auth/firebase') ||
    urlStr.includes('/api/auth/change-password');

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
