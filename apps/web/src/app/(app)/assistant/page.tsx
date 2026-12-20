'use client';

import { AiAssistantPanel } from '@/components/ai/ai-assistant-panel';

export default function AssistantPage() {
  return (
    <div className="flex flex-1 flex-col">
      <AiAssistantPanel
        open
        inline
        onClose={() => undefined}
        module="general"
        pathname="/assistant"
      />
    </div>
  );
}
