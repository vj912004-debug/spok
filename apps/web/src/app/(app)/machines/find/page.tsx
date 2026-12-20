'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Btn, ErrorNote, PageHeader, Panel, TextIn } from '@/components/erp/kit';

function Find() {
  const sp = useSearchParams();
  const router = useRouter();
  const [serial, setSerial] = useState(sp.get('serial') ?? '');
  const [error, setError] = useState('');
  const go = async (s: string) => {
    if (!s.trim()) return;
    setError('');
    try { const m = await api<{ id: string }>(`/machines/by-serial/${encodeURIComponent(s.trim())}`); router.replace(`/machines/${m.id}`); } catch (e) { setError((e as Error).message); }
  };
  useEffect(() => { if (sp.get('serial')) void go(sp.get('serial')!); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <PageHeader title="Find a machine" />
      <div className="max-w-md p-4">
        <Panel>
          <form onSubmit={(e) => { e.preventDefault(); void go(serial); }} className="flex gap-2">
            <TextIn autoFocus value={serial} onChange={(e) => setSerial(e.target.value)} placeholder="Serial no., machine code or scanned QR" />
            <Btn kind="primary" type="submit">Open</Btn>
          </form>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">The QR on the name plate links here with the serial filled in.</p>
          <div className="mt-2"><ErrorNote>{error}</ErrorNote></div>
        </Panel>
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><Find /></Suspense>; }
