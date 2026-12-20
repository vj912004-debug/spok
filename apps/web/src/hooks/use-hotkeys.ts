'use client';

import { useEffect, useRef } from 'react';

export type HotkeyMap = Partial<Record<'F2' | 'F3' | 'F9' | 'Escape' | 'mod+k' | 'mod+s' | 'mod+p' | 'mod+Enter', (e: KeyboardEvent) => void>>;

/**
 * ST-ERP keyboard: F2 save, F3 new, F9 convert, Esc back, Ctrl/⌘+K search.
 * The most recently mounted handler for a key wins, so a modal can take over Esc.
 */
const stack: { map: React.RefObject<HotkeyMap> }[] = [];
let installed = false;

function keyOf(e: KeyboardEvent): keyof HotkeyMap | null {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'k') return 'mod+k';
  if (mod && e.key.toLowerCase() === 's') return 'mod+s';
  if (mod && e.key.toLowerCase() === 'p') return 'mod+p';
  if (mod && e.key === 'Enter') return 'mod+Enter';
  if (e.key === 'F2' || e.key === 'F3' || e.key === 'F9' || e.key === 'Escape') return e.key;
  return null;
}

function install() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('keydown', (e) => {
    let k = keyOf(e);
    if (!k) return;
    if (k === 'mod+s') k = 'F2';
    for (let i = stack.length - 1; i >= 0; i--) {
      const fn = stack[i]!.map.current?.[k];
      if (fn) {
        e.preventDefault();
        fn(e);
        return;
      }
    }
  });
}

export function useHotkeys(map: HotkeyMap) {
  const ref = useRef<HotkeyMap>(map);
  ref.current = map;
  useEffect(() => {
    install();
    const entry = { map: ref };
    stack.push(entry);
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
    };
  }, []);
}
