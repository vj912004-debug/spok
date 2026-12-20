import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthProvider, type AuthProfile } from '@/lib/auth';
import { AppShell } from '@/components/layout/app-shell';

async function loadUser(token: string): Promise<AuthProfile | null> {
  const base =
    process.env.API_PROXY_ORIGIN ||
    process.env.API_URL ||
    'http://127.0.0.1:4000';
  try {
    const res = await fetch(`${base}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as AuthProfile;
  } catch {
    return null;
  }
}

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const token = jar.get('sumesh_token')?.value;
  if (!token) {
    redirect('/login');
  }

  const user = await loadUser(token);
  if (!user) {
    redirect('/login');
  }

  // Nested AuthProvider wins for the protected app: SSR already has the user,
  // so AppShell never paints the infinite "Checking session…" gate.
  return (
    <AuthProvider initialUser={user} initialToken={token}>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}
