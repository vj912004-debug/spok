'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Syne } from 'next/font/google';
import { useAuth } from '@/lib/auth';
import './login.css';

const loginDisplay = Syne({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-login-display',
});

export default function LoginPage() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('admin@sumeshpetroleum.com');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace(user.customerId || user.vendorId ? '/portal' : '/dashboard');
  }, [loading, user, router]);

  useEffect(() => {
    document.documentElement.dataset.loginHydrated = '1';
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      let portal = false;
      try {
        const cached = JSON.parse(localStorage.getItem('sumesh_user') || '{}') as { customerId?: string | null; vendorId?: string | null };
        portal = !!(cached.customerId || cached.vendorId);
      } catch { /* ignore */ }
      router.replace(portal ? '/portal' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`login-screen ${loginDisplay.variable}`} suppressHydrationWarning>
      <div className="login-screen__atmos" aria-hidden />

      <div className="login-screen__pipeline" aria-hidden>
        <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" fill="none">
          <path
            d="M-40 310 H220 C260 310 280 250 340 250 H520 C580 250 600 180 660 180 H920 C980 180 1000 260 1060 260 H1240"
            stroke="rgba(232,163,23,0.35)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M-40 310 H220 C260 310 280 250 340 250 H520 C580 250 600 180 660 180 H920 C980 180 1000 260 1060 260 H1240"
            stroke="rgba(232,163,23,0.85)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M80 360 H300 C340 360 360 300 420 300 H700 C760 300 780 340 840 340 H1240"
            stroke="rgba(242,239,230,0.12)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="340" cy="250" r="9" fill="#070d16" stroke="#e8a317" strokeWidth="2" />
          <circle cx="660" cy="180" r="9" fill="#070d16" stroke="#e8a317" strokeWidth="2" />
          <circle cx="1060" cy="260" r="9" fill="#070d16" stroke="#e8a317" strokeWidth="2" />
          <rect
            x="470"
            y="95"
            width="120"
            height="70"
            rx="2"
            stroke="rgba(242,239,230,0.2)"
            strokeWidth="1.5"
            fill="rgba(26,58,82,0.35)"
          />
          <path d="M500 165 V210" stroke="rgba(242,239,230,0.25)" strokeWidth="3" />
          <path d="M560 165 V210" stroke="rgba(242,239,230,0.25)" strokeWidth="3" />
        </svg>
      </div>

      <div className="login-screen__frame">
        <header className="login-screen__brand">
          <div className="login-screen__mark">
            <div className="login-screen__mark-glyph" aria-hidden>
              SP
            </div>
            <p className="login-screen__mark-meta">Vadodara · Est. works</p>
          </div>
          <h1 className="login-screen__title">
            Sumesh
            <span>Petroleum</span>
          </h1>
          <div className="login-screen__rule" aria-hidden />
          <p className="login-screen__lede">
            Manufacturing, rental, and field service — one console for plant, fleet, and crew.
          </p>
        </header>

        <form id="sumesh-login-form" onSubmit={onSubmit} className="login-screen__panel">
          <div className="login-screen__panel-head">
            <h2>Sign in</h2>
            <p>Secure</p>
          </div>

          <div className="login-screen__fields">
            <label className="login-screen__field">
              <span>Email</span>
              <input
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="login-screen__field">
              <span>Password</span>
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
          </div>

          <p
            id="sumesh-login-error"
            role="alert"
            className={`login-screen__error ${error ? '' : 'hidden'}`}
          >
            {error || ' '}
          </p>

          <button type="submit" className="login-screen__submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Enter console'}
          </button>

          <p className="login-screen__hint">
            Demo: admin@sumeshpetroleum.com / Admin@123
          </p>
        </form>
      </div>
    </div>
  );
}
