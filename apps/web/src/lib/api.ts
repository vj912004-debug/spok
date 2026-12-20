/** Empty = same-origin `/api` (Next rewrite → Nest). Avoids CORS host mismatches. */
const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export type ApiError = {
  statusCode: number;
  message: string | string[];
  error?: string;
};

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('sumesh_token');
}

function writeAuthCookie(token: string | null) {
  if (typeof document === 'undefined') return;
  if (token) {
    document.cookie = `sumesh_token=${encodeURIComponent(token)}; Path=/; SameSite=Lax; Max-Age=28800`;
  } else {
    document.cookie = 'sumesh_token=; Path=/; SameSite=Lax; Max-Age=0';
  }
}

/** Company (GSTIN) the user is working in; sent with every request. */
export function getCompanyId() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('sumesh_company');
}
export function setCompanyId(id: string | null) {
  if (typeof window === 'undefined') return;
  if (id) localStorage.setItem('sumesh_company', id);
  else localStorage.removeItem('sumesh_company');
}
function companyHeader(): Record<string, string> {
  const c = getCompanyId();
  return c ? { 'x-company-id': c } : {};
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem('sumesh_token', token);
  else localStorage.removeItem('sumesh_token');
  writeAuthCookie(token);
}

export async function api<T>(
  path: string,
  options: RequestInit & { auth?: boolean; timeoutMs?: number } = {},
): Promise<T> {
  const { auth = true, headers, timeoutMs = 12000, signal, ...rest } = options;
  const token = getToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  let res: Response;
  try {
    const base = API_URL || '';
    res = await fetch(`${base}/api${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
        ...companyHeader(),
        ...headers,
      },
    });
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    const where = API_URL || 'this app’s /api proxy';
    throw new Error(
      aborted
        ? `API timed out at ${where}. Is the backend running? (npm run dev:api)`
        : `Cannot reach API at ${where}. Start the backend with: npm run dev:api`,
    );
  } finally {
    clearTimeout(timer);
  }

  const raw = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    if (!res.ok && raw) data = { message: raw.slice(0, 200) };
  }
  if (!res.ok) {
    const msg = data.message;
    let message = Array.isArray(msg) ? msg.join(', ') : typeof msg === 'string' ? msg : '';
    if (!message) message = typeof data.error === 'string' ? data.error : '';
    if (!message && (res.status === 500 || res.status === 502 || res.status === 503)) {
      message = 'API unavailable. Start the backend with: npm run dev:api';
    }
    if (!message) message = 'Request failed';
    throw Object.assign(new Error(message), { statusCode: res.status, data });
  }
  return data as T;
}

/** Multipart upload helper — does not force JSON Content-Type. */
export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  const token = getToken();
  const base = API_URL || '';
  const res = await fetch(`${base}/api${path}`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...companyHeader(),
    },
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message || data.error || 'Upload failed';
    throw Object.assign(new Error(message), { statusCode: res.status, data });
  }
  return data as T;
}

/** Download a file (PDF / Excel) with auth + company headers and save or open it. */
export async function apiDownload(path: string, opts: { open?: boolean } = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL || ''}/api${path}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...companyHeader() },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { message?: string }).message || 'Download failed');
  }
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition') ?? '';
  const name = /filename="?([^";]+)"?/.exec(cd)?.[1] ?? 'download';
  const url = URL.createObjectURL(blob);
  if (opts.open) {
    window.open(url, '_blank', 'noopener');
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Build a query string, skipping empty values. */
export function qs(params: Record<string, string | number | boolean | null | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
}
