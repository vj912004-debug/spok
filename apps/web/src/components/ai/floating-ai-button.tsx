'use client';

import { Sparkles } from 'lucide-react';

/** Persistent floating entry to Sumesh AI Assistant — does not block page work. */
export function FloatingAiButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed bottom-5 right-5 z-[45] flex h-12 w-12 items-center justify-center rounded-full bg-[var(--navy)] text-white shadow-lg shadow-[var(--navy)]/30 transition hover:scale-105 hover:bg-[var(--navy-deep)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy)] md:bottom-6 md:right-6"
      aria-label="Open Sumesh AI Assistant"
      title="Sumesh AI Assistant"
    >
      <Sparkles className="h-5 w-5" />
    </button>
  );
}
