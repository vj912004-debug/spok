import { cookies } from 'next/headers';

function apiOrigin() {
  return (
    process.env.API_PROXY_ORIGIN ||
    process.env.API_URL ||
    'http://127.0.0.1:4000'
  ).replace(/\/$/, '');
}

/** Server-side Nest fetch using the auth cookie. */
export async function serverApi<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = (await cookies()).get('sumesh_token')?.value;
  if (!token) {
    throw new Error('Not signed in');
  }
  const res = await fetch(`${apiOrigin()}/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message || data.error || `API ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function serverApiSafe<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data?: T; error?: string }> {
  try {
    const data = await serverApi<T>(path, init);
    return { data };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Request failed' };
  }
}
