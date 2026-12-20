'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Copy,
  FileUp,
  Loader2,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { api, apiUpload } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { suggestedQuestions } from '@/components/ai/suggested-questions';

type Citation = { type: string; id: string; label: string; href?: string };

type ChatResponse = {
  conversationId: string;
  reply: string;
  citations?: Citation[];
  tool?: string | null;
  data?: { items?: unknown[]; city?: string; count?: number } | null;
  navigateTo?: { href: string; label: string } | null;
  llmAvailable?: boolean;
  llmUsed?: boolean;
  disabled?: boolean;
  error?: string;
};

type SearchResponse = {
  summary: string;
  citations?: Citation[];
  data?: Record<string, unknown>;
};

type DocResponse = {
  id: string;
  originalName: string;
  status: string;
  summary?: string | null;
  extractedJson?: Record<string, unknown> | null;
  extractedTextPreview?: string;
  note?: string;
  error?: string | null;
};

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  navigateTo?: { href: string; label: string } | null;
  error?: string;
};

type Locale = 'en' | 'hi' | 'gu';

const WELCOME: Record<Locale, string> = {
  en: 'Hi boss, what can I help you with?',
  hi: 'हाय बॉस, मैं आपकी क्या मदद कर सकता हूँ?',
  gu: 'હાય બોસ, હું તમારી શું મદદ કરી શકું?',
};

function detectLocaleFromText(text: string): Locale | null {
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  const q = text.toLowerCase();
  if (
    /\b(gujarati|gujrati|gujararti|gujrarti|kem cho|gujarati ma|su chhe|mane|tame|kevi|rite|sikhvado|sikhavo|karu|karvanu|batavo)\b/.test(
      q,
    )
  ) {
    return 'gu';
  }
  if (
    /\b(hindi|kaise|kese|batao|samjhao|mujhe|chahiye|banaye|banana|dikhao|kitna|mera|meri|kya|hai|karo|madad|madat|sikhao)\b/.test(
      q,
    )
  ) {
    return 'hi';
  }
  return null;
}

const HISTORY_KEY = 'sumesh_ai_conversation_id';

/** Calm British male first — the closest built-in voice to a Jarvis delivery. */
const JARVIS_VOICE_NAMES = [
  'daniel',
  'reed (english (united kingdom))',
  'eddy (english (united kingdom))',
];

function spokenSentences(text: string) {
  const clean = text
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_#`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1800);
  if (!clean) return [];
  const parts = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
  return parts.map((part) => part.trim()).filter(Boolean);
}

function pickSpokenVoice(voices: SpeechSynthesisVoice[], lang: Locale) {
  if (lang === 'hi') {
    const hindi = voices.find((voice) => voice.lang.toLowerCase().startsWith('hi'));
    if (hindi) return { voice: hindi, lang: 'hi-IN', rate: 0.96, pitch: 1 };
  }
  if (lang === 'gu') {
    const gujarati = voices.find((voice) => voice.lang.toLowerCase().startsWith('gu'));
    if (gujarati) return { voice: gujarati, lang: 'gu-IN', rate: 0.96, pitch: 1 };
  }
  for (const name of JARVIS_VOICE_NAMES) {
    const match = voices.find((voice) => voice.name.toLowerCase() === name);
    if (match) return { voice: match, lang: 'en-GB', rate: 0.92, pitch: 0.8 };
  }
  const british = voices.find(
    (voice) =>
      voice.lang.toLowerCase().startsWith('en-gb') &&
      !/grandma|shelley|flo|sandy|rocko/i.test(voice.name),
  );
  if (british) return { voice: british, lang: 'en-GB', rate: 0.92, pitch: 0.8 };
  return { voice: undefined, lang: 'en-GB', rate: 0.92, pitch: 0.8 };
}

export function AiAssistantPanel({
  open,
  onClose,
  module,
  entityType,
  entityId,
  pathname = '/',
  inline = false,
}: {
  open: boolean;
  onClose: () => void;
  module?: string;
  entityType?: string;
  entityId?: string;
  pathname?: string;
  inline?: boolean;
}) {
  const [tab, setTab] = useState<'chat' | 'search' | 'docs' | 'guide'>('chat');
  const [locale, setLocale] = useState<Locale>('en');
  const [fullscreen, setFullscreen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [aiReady, setAiReady] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<SearchResponse | null>(null);
  const [docResult, setDocResult] = useState<DocResponse | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [lastUserPrompt, setLastUserPrompt] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const sendChatRef = useRef<(text?: string, e?: FormEvent, speak?: boolean) => Promise<void>>(
    async () => undefined,
  );
  const lastWasVoiceRef = useRef(false);
  const speakGen = useRef(0);
  const [speaking, setSpeaking] = useState(false);

  function closePanel() {
    stopSpeaking();
    onClose();
  }

  const suggestions = useMemo(() => suggestedQuestions(pathname, locale), [pathname, locale]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void api<{
      enabled: boolean;
      mode: string;
      note: string;
      orgEnabled?: boolean;
      llmConfigured?: boolean;
    }>('/ai/status')
      .then((s) => {
        if (cancelled) return;
        setAiReady(!!s.enabled);
        setStatusNote(s.note || s.mode);
      })
      .catch(() => {
        if (cancelled) return;
        setAiReady(false);
        setStatusNote('AI status unavailable — is the API running?');
      });

    async function loadHistory() {
      try {
        const stored =
          typeof window !== 'undefined' ? localStorage.getItem(HISTORY_KEY) : null;
        let id = stored || conversationId;
        if (!id) {
          const list = await api<{ items: Array<{ id: string; messageCount: number }> }>(
            '/ai/conversations',
          );
          id = list.items.find((c) => c.messageCount > 0)?.id;
        }
        if (!id) {
          if (!cancelled) {
            setMessages([{ id: 'welcome', role: 'assistant', content: WELCOME[locale] }]);
          }
          return;
        }
        const hist = await api<{
          id: string;
          messages: Array<{
            id: string;
            role: 'user' | 'assistant';
            content: string;
            citations?: Citation[];
            navigateTo?: { href: string; label: string } | null;
          }>;
          error?: string;
        }>(`/ai/conversations/${id}`);
        if (cancelled || hist.error) {
          if (!cancelled) {
            setMessages([{ id: 'welcome', role: 'assistant', content: WELCOME[locale] }]);
          }
          return;
        }
        setConversationId(hist.id);
        localStorage.setItem(HISTORY_KEY, hist.id);
        const restored: Message[] = (hist.messages || [])
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            citations: Array.isArray(m.citations) ? (m.citations as Citation[]) : undefined,
          }));
        if (restored.length === 0) {
          setMessages([{ id: 'welcome', role: 'assistant', content: WELCOME[locale] }]);
        } else {
          setMessages([
            { id: 'welcome-hist', role: 'assistant', content: WELCOME[locale] },
            ...restored,
          ]);
        }
      } catch {
        if (!cancelled) {
          setMessages([{ id: 'welcome', role: 'assistant', content: WELCOME[locale] }]);
        }
      }
    }

    void loadHistory();
    return () => {
      cancelled = true;
    };
    // Load once when panel opens (not on every locale toggle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    const loadVoices = () => synth?.getVoices();
    loadVoices();
    synth?.addEventListener('voiceschanged', loadVoices);
    return () => {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        /* ignore */
      }
      synth?.removeEventListener('voiceschanged', loadVoices);
      synth?.cancel();
    };
  }, []);

  function stopSpeaking() {
    speakGen.current += 1;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }

  function speakAloud(text: string, lang: Locale) {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (!synth) {
      setVoiceHint('This browser cannot speak replies. The answer is in the chat.');
      return;
    }
    const parts = spokenSentences(text);
    if (!parts.length) return;
    const chosen = pickSpokenVoice(synth.getVoices(), lang);
    const gen = speakGen.current + 1;
    speakGen.current = gen;
    synth.cancel();
    setSpeaking(true);
    setVoiceHint('Speaking…');
    const say = (index: number) => {
      if (gen !== speakGen.current) return;
      if (index >= parts.length) {
        setSpeaking(false);
        setVoiceHint('');
        return;
      }
      const utter = new SpeechSynthesisUtterance(parts[index]);
      utter.lang = chosen.lang;
      utter.rate = chosen.rate;
      utter.pitch = chosen.pitch;
      if (chosen.voice) utter.voice = chosen.voice;
      utter.onend = () => say(index + 1);
      utter.onerror = () => {
        if (gen !== speakGen.current) return;
        setSpeaking(false);
        setVoiceHint('');
      };
      synth.speak(utter);
    };
    say(0);
  }

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => speakAloud(WELCOME[locale], locale), 400);
    return () => window.clearTimeout(timer);
    // Greet once each time the assistant opens, or when the language changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, locale]);

  function newConversation() {
    setConversationId(undefined);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      /* ignore */
    }
    stopSpeaking();
    setMessages([{ id: `welcome-${Date.now()}`, role: 'assistant', content: WELCOME[locale] }]);
    window.setTimeout(() => speakAloud(WELCOME[locale], locale), 250);
    setError('');
    setLastUserPrompt('');
    setTab('chat');
  }

  async function sendChat(textIn?: string, e?: FormEvent, speak = false) {
    e?.preventDefault();
    const text = (textIn ?? input).trim();
    if (!text || busy) return;
    lastWasVoiceRef.current = speak;
    if (!speak) stopSpeaking();
    if (!textIn) setInput('');
    const autoLocale = detectLocaleFromText(text);
    const replyLocale = autoLocale || locale;
    if (autoLocale && autoLocale !== locale) setLocale(autoLocale);
    setLastUserPrompt(text);
    setError('');
    setVoiceHint('');
    setBusy(true);
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: 'user', content: text }]);
    try {
      const res = await api<ChatResponse>('/ai/chat', {
        method: 'POST',
        timeoutMs: 60000,
        body: JSON.stringify({
          message: text,
          conversationId,
          module,
          entityType,
          entityId,
          locale: replyLocale,
        }),
      });
      if (res.disabled) {
        setAiReady(false);
        setError(res.reply || 'AI is disabled in organization settings.');
      }
      if (res.conversationId) {
        setConversationId(res.conversationId);
        try {
          localStorage.setItem(HISTORY_KEY, res.conversationId);
        } catch {
          /* ignore */
        }
      }
      setMessages((m) => [
        ...m,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          citations: res.citations,
          error: res.disabled ? res.reply : res.error,
        },
      ]);

      if (speak && res.reply) speakAloud(res.reply, replyLocale);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Chat failed';
      setError(message);
      if (speak) speakAloud(message, replyLocale);
    } finally {
      setBusy(false);
    }
  }

  sendChatRef.current = sendChat;

  async function regenerate() {
    if (!lastUserPrompt || busy) return;
    setMessages((m) => {
      const next = [...m];
      if (next[next.length - 1]?.role === 'assistant') next.pop();
      if (next[next.length - 1]?.role === 'user') next.pop();
      return next;
    });
    await sendChat(lastUserPrompt, undefined, lastWasVoiceRef.current);
  }

  async function runSearch(e?: FormEvent) {
    e?.preventDefault();
    if (!searchQuery.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await api<SearchResponse>('/ai/search', {
        method: 'POST',
        timeoutMs: 60000,
        body: JSON.stringify({ query: searchQuery.trim() }),
      });
      setSearchResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setBusy(false);
    }
  }

  async function onUpload(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError('');
    setDocResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiUpload<DocResponse>('/ai/documents', fd);
      setDocResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  function copyText(text: string) {
    void navigator.clipboard.writeText(text);
  }

  function toggleVoice() {
    const SR =
      typeof window !== 'undefined'
        ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        : null;
    if (!SR) {
      setError('Voice input is not supported in this browser. Try Chrome, or type instead.');
      return;
    }
    if (listening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        /* ignore */
      }
      setListening(false);
      setVoiceHint('');
      return;
    }
    stopSpeaking();
    const rec = new SR();
    recognitionRef.current = rec;
    rec.lang = locale === 'hi' ? 'hi-IN' : locale === 'gu' ? 'gu-IN' : 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (ev: any) => {
      let interim = '';
      let finalText = '';
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const piece = String(ev.results[i]?.[0]?.transcript || '').trim();
        if (!piece) continue;
        if (ev.results[i].isFinal) finalText += `${piece} `;
        else interim += `${piece} `;
      }
      if (interim) setVoiceHint(`Listening… ${interim.trim()}`);
      const said = finalText.trim();
      if (said) {
        setInput(said);
        setVoiceHint(`Heard: “${said}” — looking up…`);
        setListening(false);
        void sendChatRef.current(said, undefined, true);
      }
    };
    rec.onerror = (ev: any) => {
      setListening(false);
      setVoiceHint('');
      const code = String(ev?.error || '');
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setError('Microphone permission denied. Allow mic for this site, then try again.');
      } else if (code !== 'aborted') {
        setError('Voice error — try again, or type your question.');
      }
    };
    rec.onend = () => {
      setListening(false);
    };
    try {
      rec.start();
      const synth = window.speechSynthesis;
      if (synth) {
        const warm = new SpeechSynthesisUtterance('\u200b');
        warm.volume = 0;
        synth.speak(warm);
      }
      setListening(true);
      setError('');
      setVoiceHint('Listening… say e.g. “list customers in Vadodara”');
    } catch {
      setError('Could not start microphone. Check browser permissions.');
      setListening(false);
      setVoiceHint('');
    }
  }

  if (!open) return null;

  const widthClass = fullscreen ? 'max-w-none w-full' : 'w-full max-w-md';

  const panelClass = inline
    ? 'flex min-h-[calc(100vh-7rem)] w-full flex-col rounded-xl border border-[var(--border)] bg-white shadow-sm'
    : `fixed inset-y-0 right-0 z-[59] flex ${widthClass} flex-col border-l border-[var(--border)] bg-white shadow-2xl`;

  return (
    <>
      {!inline ? (
        <button
          type="button"
          className="fixed inset-0 z-[58] bg-black/30 md:bg-black/20"
          aria-label="Close Sumesh AI Assistant backdrop"
          onClick={closePanel}
        />
      ) : null}
      <aside className={panelClass} role={inline ? 'region' : 'dialog'} aria-label="Sumesh AI Assistant">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--navy)] text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--ink)]">Sumesh India AI</p>
              <p className="truncate text-[11px] text-[var(--ink-muted)]">
                {statusNote || 'Loading…'}
                {module ? ` · ${module}` : ''}
                {entityId ? ` · record` : ''}
                {' · '}
                {locale === 'hi' ? 'हिंदी' : locale === 'gu' ? 'ગુજરાતી' : 'EN-IN'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="h-8 rounded-md border border-[var(--border)] bg-white px-1.5 text-[11px]"
              title="Assistant language"
              aria-label="Language"
            >
              <option value="en">EN-IN</option>
              <option value="hi">हिंदी</option>
              <option value="gu">ગુજરાતી</option>
            </select>
            <button
              type="button"
              onClick={newConversation}
              className="rounded-md p-2 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
              title="New conversation"
              aria-label="New conversation"
            >
              <Plus className="h-4 w-4" />
            </button>
            {!inline ? (
              <>
                <button
                  type="button"
                  onClick={() => setFullscreen((v) => !v)}
                  className="rounded-md p-2 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
                  title={fullscreen ? 'Exit full screen' : 'Full screen'}
                  aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}
                >
                  {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={closePanel}
                  className="rounded-md p-2 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-[var(--border)] px-3 py-2">
          {(
            [
              ['chat', 'Chat'],
              ['search', 'NL Search'],
              ['docs', 'Documents'],
              ['guide', 'Guide'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                tab === id
                  ? 'bg-[var(--navy)] text-white'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error ? (
          <p className="mx-3 mt-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        {!aiReady ? (
          <p className="mx-3 mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
            AI assist is not fully ready. Check API is running with{' '}
            <code className="rounded bg-white/70 px-1">AI_ENABLED=true</code> and API key, then enable
            features under{' '}
            <a href="/settings/ai" className="font-medium underline">
              Settings → AI
            </a>
            . Tool search may still work.
          </p>
        ) : null}

        {tab === 'chat' ? (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {messages.length <= 1 ? (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {suggestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={busy}
                      onClick={() => void sendChat(q)}
                      className="rounded-full border border-[var(--border)] bg-white px-2.5 py-1 text-left text-[11px] text-[var(--ink)] hover:border-[var(--navy)] hover:bg-[var(--navy-soft)]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              ) : null}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    m.role === 'user'
                      ? 'ml-6 border-[var(--navy)]/20 bg-[var(--navy-soft)]'
                      : 'mr-2 border-[var(--border)] bg-[var(--surface-muted)]'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-[var(--ink)]">{m.content}</p>
                  {m.citations?.length ? (
                    <ul className="mt-2 space-y-1 border-t border-[var(--border)] pt-2">
                      {m.citations.slice(0, 12).map((c) => (
                        <li key={`${c.type}-${c.id}`} className="text-xs">
                          <span className="text-[var(--ink-muted)]">
                            [{c.type}] {c.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {m.role === 'assistant' ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        onClick={() => copyText(m.content)}
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                      {lastUserPrompt ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                          onClick={() => void regenerate()}
                          disabled={busy}
                        >
                          <RefreshCw className="h-3 w-3" /> Regenerate
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
              {busy ? (
                <p className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking…
                </p>
              ) : null}
              <div ref={bottomRef} />
            </div>
            <form onSubmit={(e) => void sendChat(undefined, e)} className="border-t border-[var(--border)] p-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={toggleVoice}
                  disabled={busy}
                  className={`rounded-md border px-2.5 ${
                    listening
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
                  }`}
                  aria-label={listening ? 'Stop voice assist' : 'Start voice assist'}
                  title="Speak a question — the answer is spoken and shown in chat"
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <input
                  value={input}
                  onChange={(e) => {
                    const v = e.target.value;
                    setInput(v);
                    const detected = detectLocaleFromText(v);
                    if (detected && detected !== locale) setLocale(detected);
                  }}
                  placeholder="Ask anything about Sumesh ERP…"
                  className="h-10 flex-1 rounded-md border border-[var(--border)] px-3 text-sm outline-none focus:border-[var(--navy)] focus:ring-2 focus:ring-[var(--navy-soft)]"
                />
                <Button type="submit" disabled={busy || !input.trim()} aria-label="Send">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
              {voiceHint || speaking ? (
                <p className="mt-2 text-[11px] text-[var(--navy)]">
                  {voiceHint || 'Speaking the answer…'}
                  {speaking ? (
                    <button type="button" className="ml-2 underline" onClick={stopSpeaking}>
                      Stop
                    </button>
                  ) : null}
                </p>
              ) : (
                <p className="mt-2 text-[10px] text-[var(--ink-faint)]">
                  Use the mic and the answer is spoken in a calm British voice, and shown in chat. Type a question and the answer stays in chat.
                </p>
              )}
            </form>
          </>
        ) : null}

        {tab === 'search' ? (
          <div className="flex flex-1 flex-col overflow-hidden">
            <form onSubmit={(e) => void runSearch(e)} className="space-y-2 border-b border-[var(--border)] p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Show pending quotations…"
                  className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface-muted)] pl-9 pr-3 text-sm outline-none focus:border-[var(--navy)] focus:bg-white"
                />
              </div>
              <Button type="submit" disabled={busy || searchQuery.trim().length < 2} className="w-full">
                {busy ? 'Searching…' : 'Search authorized ERP records'}
              </Button>
            </form>
            <div className="flex-1 overflow-y-auto p-3">
              {searchResult ? (
                <div className="space-y-3">
                  <p className="text-sm text-[var(--ink)]">{searchResult.summary}</p>
                  <div className="space-y-2">
                    {(searchResult.citations || []).map((c) => (
                      <div
                        key={`${c.type}-${c.id}`}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2"
                      >
                        <p className="text-xs text-[var(--ink-muted)]">{c.type}</p>
                        <p className="text-sm font-medium">{c.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[var(--ink-muted)]">
                  Examples: pending quotations; available rental equipment next week; customers with outstanding payments;
                  low stock; POs pending approval. Results are permission-filtered. Use ⌘K for non-AI search anytime.
                </p>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'docs' ? (
          <div className="flex flex-1 flex-col overflow-hidden p-3">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-muted)] px-4 py-8 text-center hover:border-[var(--navy)]">
              <FileUp className="h-6 w-6 text-[var(--navy)]" />
              <span className="text-sm font-medium">Upload PDF, Excel, Word, image, or text</span>
              <span className="text-xs text-[var(--ink-muted)]">
                Max 12 MB · extraction is a draft — never auto-saved to ERP
              </span>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt,.csv,.md"
                onChange={(e) => void onUpload(e.target.files?.[0] || null)}
              />
            </label>
            {busy ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-[var(--ink-muted)]">
                <Loader2 className="h-4 w-4 animate-spin" /> Processing…
              </p>
            ) : null}
            {docResult ? (
              <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto rounded-lg border border-[var(--border)] p-3">
                <p className="text-sm font-semibold">{docResult.originalName}</p>
                <p className="text-xs text-[var(--ink-muted)]">Status: {docResult.status}</p>
                {docResult.note ? <p className="text-xs text-amber-800">{docResult.note}</p> : null}
                {docResult.error ? <p className="text-xs text-red-700">{docResult.error}</p> : null}
                <div className={`grid gap-3 ${fullscreen ? 'md:grid-cols-2' : ''}`}>
                  {docResult.extractedTextPreview ? (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase text-[var(--ink-muted)]">Document preview</p>
                      <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-md bg-[var(--surface-muted)] p-2 text-[11px]">
                        {docResult.extractedTextPreview}
                      </pre>
                    </div>
                  ) : null}
                  <div>
                    {docResult.summary ? (
                      <div className="mb-3">
                        <div className="mb-1 flex items-center justify-between">
                          <p className="text-xs font-medium uppercase text-[var(--ink-muted)]">Summary</p>
                          <button
                            type="button"
                            className="text-[11px] text-[var(--navy)]"
                            onClick={() => copyText(String(docResult.summary))}
                          >
                            Copy
                          </button>
                        </div>
                        <p className="whitespace-pre-wrap text-sm">{docResult.summary}</p>
                      </div>
                    ) : null}
                    {docResult.extractedJson ? (
                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <p className="text-xs font-medium uppercase text-[var(--ink-muted)]">
                            Extracted fields (review before apply)
                          </p>
                          <button
                            type="button"
                            className="text-[11px] text-[var(--navy)]"
                            onClick={() => copyText(JSON.stringify(docResult.extractedJson, null, 2))}
                          >
                            Copy JSON
                          </button>
                        </div>
                        <pre className="overflow-x-auto rounded-md bg-[var(--surface-muted)] p-2 text-[11px]">
                          {JSON.stringify(docResult.extractedJson, null, 2)}
                        </pre>
                        <p className="mt-2 text-[10px] text-[var(--ink-faint)]">
                          Paste reviewed values into the open form manually, or use AI Assist on the form. AI never posts
                          transactions.
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === 'guide' ? (
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            <p className="font-medium text-[var(--navy)]">Software guide</p>
            <p className="text-[var(--ink-muted)]">
              Ask how-to questions in Chat, or tap a suggestion below. Guides describe features that exist in this ERP.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                'How do I create a customer?',
                'How do I create a quotation?',
                'How do I generate a purchase order?',
                'How do I create a production order?',
                'How do I return rental equipment?',
                'How do I create a service job card?',
                'How do I generate an invoice?',
                'Why am I getting a validation error?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[11px] hover:border-[var(--navy)]"
                  onClick={() => {
                    setTab('chat');
                    void sendChat(q);
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--ink-muted)]">
              <p className="font-medium text-[var(--ink)]">Assistant settings</p>
              <ul className="mt-1 list-disc pl-4">
                <li>
                  AI Settings (admin):{' '}
                  <Link href="/settings/ai" className="text-[var(--navy)] underline" onClick={onClose}>
                    /settings/ai
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        ) : null}
      </aside>
    </>
  );
}
