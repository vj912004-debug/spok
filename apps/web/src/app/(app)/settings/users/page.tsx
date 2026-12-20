'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { ErrorNote, PageHeader, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type U = { id: string; email: string; firstName: string; lastName: string; status: string; role: { code: string; name: string }; companies: { companyId: string; isDefault: boolean }[]; lastLoginAt: string | null };

export default function Users() {
  const { ctx, can } = useCompany();
  const [users, setUsers] = useState<U[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => { api<U[]>('/settings/users').then(setUsers).catch((e) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const companies = ctx?.companies ?? [];
  const toggle = async (u: U, cid: string, on: boolean) => {
    const ids = on ? [...u.companies.map((c) => c.companyId), cid] : u.companies.map((c) => c.companyId).filter((x) => x !== cid);
    if (!ids.length) { toast.error('A user needs at least one company.'); return; }
    const def = u.companies.find((c) => c.isDefault)?.companyId;
    try { await api(`/settings/users/${u.id}/companies`, { method: 'PUT', body: JSON.stringify({ companyIds: ids, defaultCompanyId: ids.includes(def ?? '') ? def : ids[0] }) }); load(); } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <div>
      <PageHeader title="Users & company access" sub="Which GSTIN each user may work in. Roles and permissions come from the role." />
      <div className="p-4">
        <ErrorNote>{error}</ErrorNote>
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">User</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Last login</th>{companies.map((c) => <th key={c.id} className="px-3 py-2 text-center">{c.code}</th>)}</tr></thead>
            <tbody>{users.map((u) => (
              <tr key={u.id} className="border-t border-[var(--border)]">
                <td className="px-3 py-1.5"><div className="font-medium">{u.firstName} {u.lastName}</div><div className="text-[11px] text-[var(--ink-muted)]">{u.email} · {u.status}</div></td>
                <td className="px-3 py-1.5">{u.role.name}</td>
                <td className="px-3 py-1.5 text-xs">{dmy(u.lastLoginAt)}</td>
                {companies.map((c) => {
                  const has = u.companies.find((x) => x.companyId === c.id);
                  return <td key={c.id} className="px-3 py-1.5 text-center"><input type="checkbox" aria-label={`${u.email} in ${c.code}`} disabled={!can('users:edit')} checked={!!has} onChange={(e) => toggle(u, c.id, e.target.checked)} />{has?.isDefault ? <span className="ml-1 text-[10px] text-[var(--ink-muted)]">default</span> : null}</td>;
                })}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
