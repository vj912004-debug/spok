'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

/**
 * Safe draft autosave — never posts inventory/finance; only stores JSON draft via workspace API.
 */
export function useFormDraft<T extends Record<string, unknown>>(opts: {
  module: string;
  formKey: string;
  enabled?: boolean;
  debounceMs?: number;
}) {
  const { module, formKey, enabled = true, debounceMs = 1200 } = opts;
  const [restored, setRestored] = useState<T | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void api<{ payload?: T } | null>(
      `/workspace/drafts?module=${encodeURIComponent(module)}&formKey=${encodeURIComponent(formKey)}`,
    )
      .then((d) => {
        if (!cancelled && d && (d as any).payload) setRestored((d as any).payload as T);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, module, formKey]);

  const saveDraft = useCallback(
    (payload: T) => {
      if (!enabled) return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setSaving(true);
        void api('/workspace/drafts', {
          method: 'POST',
          body: JSON.stringify({ module, formKey, payload }),
        })
          .then(() => setLastSavedAt(new Date().toISOString()))
          .catch(() => undefined)
          .finally(() => setSaving(false));
      }, debounceMs);
    },
    [enabled, module, formKey, debounceMs],
  );

  const clearDraft = useCallback(async () => {
    await api(
      `/workspace/drafts?module=${encodeURIComponent(module)}&formKey=${encodeURIComponent(formKey)}`,
      { method: 'DELETE' },
    ).catch(() => undefined);
    setRestored(null);
    setLastSavedAt(null);
  }, [module, formKey]);

  return { restored, saveDraft, clearDraft, saving, lastSavedAt };
}
