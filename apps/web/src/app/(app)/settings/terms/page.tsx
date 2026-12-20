'use client';

import { useCallback, useEffect, useState } from 'react';
import { DOC_TYPE_LIST } from '@sumesh/domain';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, ErrorNote, Field, PageHeader, Panel, SelectIn, TextArea, TextIn } from '@/components/erp/kit';
import { Modal } from '@/components/erp/modal';
import { toast } from '@/components/erp/toast';

type T = { id?: string; code: string; name: string; docType: string | null; body: string; isDefault: boolean; isActive: boolean; companyId?: string | null };

export default function Terms() {
  const { can } = useCompany();
  const [rows, setRows] = useState<T[]>([]);
  const [edit, setEdit] = useState<T | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { api<T[]>('/settings/terms').then(setRows).catch((e) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const save = async () => {
    if (!edit) return;
    const { id, companyId: _c, ...body } = edit as T & { createdAt?: string; updatedAt?: string };
    delete (body as Record<string, unknown>).createdAt; delete (body as Record<string, unknown>).updatedAt;
    try { await api(`/settings/terms${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify({ ...body, docType: body.docType || undefined }) }); setEdit(null); load(); toast.ok('Saved'); } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <div>
      <PageHeader title="Terms templates" sub="Pre-filled into quotations, orders and invoices. The default per document type is used automatically." actions={can('settings:edit') ? <Btn kind="primary" onClick={() => setEdit({ code: '', name: '', docType: 'QTN', body: '', isDefault: true, isActive: true })}><Plus className="h-3.5 w-3.5" />New</Btn> : null} />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {rows.map((t) => (
          <Panel key={t.id} title={`${t.name} · ${t.docType ?? 'All documents'}${t.isDefault ? ' · default' : ''}${t.isActive ? '' : ' · inactive'}`} actions={can('settings:edit') ? <Btn size="xs" onClick={() => setEdit(t)}>Edit</Btn> : null}>
            <pre className="whitespace-pre-wrap font-sans text-xs text-[var(--ink-muted)]">{t.body}</pre>
          </Panel>
        ))}
        {!rows.length ? <p className="text-sm text-[var(--ink-muted)]">No templates yet.</p> : null}
      </div>
      {edit ? (
        <Modal title={edit.id ? 'Edit terms' : 'New terms'} wide onClose={() => setEdit(null)} footer={<><Btn onClick={() => setEdit(null)}>Back</Btn><Btn kind="primary" onClick={save}>Save</Btn></>}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Code" required><TextIn value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} /></Field>
            <Field label="Name" required><TextIn value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Document"><SelectIn value={edit.docType ?? ''} placeholder="All documents" options={DOC_TYPE_LIST.map((d) => ({ value: d.code, label: d.label }))} onChange={(e) => setEdit({ ...edit, docType: e.target.value || null })} /></Field>
            <Field label="Text" span={4} className="sm:col-span-3"><TextArea rows={10} value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} />Default</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />Active</label>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
