'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, setToken } from './api';

export type AuthProfile = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: { id: string; code: string; name: string };
  permissions: string[];
  customerId?: string | null;
  vendorId?: string | null;
};

type AuthContextValue = {
  user: AuthProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (code: string) => boolean;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readCachedUser(): AuthProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('sumesh_user');
    if (!raw) return null;
    return JSON.parse(raw) as AuthProfile;
  } catch {
    return null;
  }
}

function writeCachedUser(user: AuthProfile | null) {
  if (typeof window === 'undefined') return;
  try {
    if (user) localStorage.setItem('sumesh_user', JSON.stringify(user));
    else localStorage.removeItem('sumesh_user');
  } catch {
    /* ignore quota */
  }
}

export function AuthProvider({
  children,
  initialUser = null,
  initialToken = null,
}: {
  children: ReactNode;
  initialUser?: AuthProfile | null;
  initialToken?: string | null;
}) {
  const [user, setUser] = useState<AuthProfile | null>(initialUser);
  const [loading, setLoading] = useState(!initialUser);

  const refresh = useCallback(async () => {
    try {
      const me = await api<AuthProfile>('/auth/me');
      setUser(me);
      writeCachedUser(me);
    } catch {
      setUser(null);
      setToken(null);
      writeCachedUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialToken) {
      setToken(initialToken);
    }
    if (initialUser) {
      writeCachedUser(initialUser);
      setLoading(false);
      // Revalidate in background; keep shell visible.
      void api<AuthProfile>('/auth/me')
        .then((me) => {
          setUser(me);
          writeCachedUser(me);
        })
        .catch(() => {
          /* keep initialUser until explicit logout */
        });
      return;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('sumesh_token') : null;
    if (!token) {
      writeCachedUser(null);
      setLoading(false);
      return;
    }
    // Promote localStorage token into cookie so server layouts can auth.
    setToken(token);
    const cached = readCachedUser();
    if (cached) {
      setUser(cached);
      setLoading(false);
    }
    let cancelled = false;
    const safety = window.setTimeout(() => {
      if (!cancelled) {
        if (!readCachedUser()) {
          setUser(null);
          setToken(null);
        }
        setLoading(false);
      }
    }, 8000);
    void refresh().finally(() => window.clearTimeout(safety));
    return () => {
      cancelled = true;
      window.clearTimeout(safety);
    };
  }, [refresh, initialUser, initialToken]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ accessToken: string; user: AuthProfile }>('/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ email, password }),
    });
    setToken(res.accessToken);
    setUser(res.user);
    writeCachedUser(res.user);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    writeCachedUser(null);
    setUser(null);
  }, []);

  const hasPermission = useCallback(
    (code: string) => {
      if (!user) return false;
      if (user.role.code === 'SUPER_ADMIN') return true;
      return user.permissions.includes(code);
    },
    [user],
  );

  const value = useMemo(
    () => ({ user, loading, login, logout, hasPermission, refresh }),
    [user, loading, login, logout, hasPermission, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
