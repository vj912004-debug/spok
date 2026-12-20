'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Paperclip, Trash2, Upload } from 'lucide-react';
import { api, apiDownload, apiUpload } from '@/lib/api';
import { Btn, Panel, dmy } from './kit';
import { toast } from './toast';

type File = { id: string; title: string | null; originalName: string; sizeBytes: number; createdAt: string; category: string | null };

/** Drawings, photos and signed copies on any record (15 MB max). */
export function Attachments({ entityType, entityId, canEdit }: { entityType: string; entityId: string; canEdit: boolean }) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const load = useCallback(() => {
    api<File[]>(`/attachments?entityType=${encodeURIComponent(entityType)}&entityId=${entityId}`).then(setFiles).catch(() => setFiles([]));
  }, [entityType, entityId]);
  useEffect(load, [load]);

  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(list)) {
        const fd = new FormData();
        fd.append('file', f);
        fd.append('entityType', entityType);
        fd.append('entityId', entityId);
        await apiUpload('/attachments', fd);
      }
      toast.ok('Uploaded');
      load();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); if (input.current) input.current.value = ''; }
  };

  return (
    <Panel title={<span className="flex items-center gap-1.5"><Paperclip className="h-3.5 w-3.5" />Files ({files.length})</span>}
      actions={canEdit ? <><input ref={input} type="file" multiple hidden onChange={(e) => void upload(e.target.files)} /><Btn size="xs" disabled={busy} onClick={() => input.current?.click()}><Upload className="h-3 w-3" />Upload</Btn></> : null}>
      <div onDragOver={(e) => canEdit && e.preventDefault()} onDrop={(e) => { if (!canEdit) return; e.preventDefault(); void upload(e.dataTransfer.files); }}>
        {files.length === 0 ? <p className="text-xs text-[var(--ink-muted)]">{canEdit ? 'Drop drawings, photos or signed copies here.' : 'No files.'}</p> : (
          <ul className="space-y-1 text-xs">
            {files.map((f) => (
              <li key={f.id} className="flex items-center gap-2">
                <button type="button" className="min-w-0 flex-1 truncate text-left text-[var(--navy)] hover:underline" onClick={() => apiDownload(`/attachments/${f.id}/download`, { open: true }).catch((e) => toast.error(e.message))}>{f.title ?? f.originalName}</button>
                <span className="text-[var(--ink-faint)]">{Math.max(1, Math.round(f.sizeBytes / 1024))} KB · {dmy(f.createdAt)}</span>
                {canEdit ? <button type="button" aria-label={`Delete ${f.originalName}`} onClick={async () => { if (!confirm(`Delete ${f.originalName}?`)) return; await api(`/attachments/${f.id}`, { method: 'DELETE' }); load(); }} className="rounded p-0.5 text-[var(--ink-faint)] hover:text-red-600"><Trash2 className="h-3 w-3" /></button> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
