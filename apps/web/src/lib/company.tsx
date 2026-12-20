'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getCompanyId, setCompanyId } from './api';

export type CompanyBrief = { id: string; code: string; legalName: string; gstin: string; stateName: string; stateCode?: string; einvoiceApplicable?: boolean; isDefault?: boolean };
export type WorkContext = {
  company: CompanyBrief;
  companies: CompanyBrief[];
  fy: { id: string; code: string } | null;
  fys: { id: string; code: string; isCurrent: boolean; isClosed: boolean }[];
  permissions: string[];
  roleCode: string;
};

type Value = {
  ctx: WorkContext | null;
  error: string | null;
  switchCompany: (id: string) => void;
  can: (code: string) => boolean;
  reload: () => Promise<void>;
};

const Ctx = createContext<Value | null>(null);

/** Working company (GSTIN) + financial year. Switching reloads every screen with the new books. */
export function CompanyProvider({ children }: { children: ReactNode }) {
  const [ctx, setCtx] = useState<WorkContext | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const c = await api<WorkContext>('/context');
      if (getCompanyId() !== c.company.id) setCompanyId(c.company.id);
      setCtx(c);
      setError(null);
    } catch (e) {
      const err = e as Error & { statusCode?: number };
      if (err.statusCode === 403 && getCompanyId()) {
        setCompanyId(null);
        return reload();
      }
      setError(err.message);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const switchCompany = useCallback((id: string) => {
    setCompanyId(id);
    window.location.reload();
  }, []);

  const can = useCallback((code: string) => !!ctx && (ctx.roleCode === 'SUPER_ADMIN' || ctx.permissions.includes(code)), [ctx]);

  return <Ctx.Provider value={{ ctx, error, switchCompany, can, reload }}>{children}</Ctx.Provider>;
}

export function useCompany() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCompany outside CompanyProvider');
  return v;
}
