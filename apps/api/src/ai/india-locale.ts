/** India-first locale helpers for Sumesh personal AI. */

export type AiLocale = 'en' | 'hi' | 'gu';

/** Detect reply language from employee text (script + Romanized Gujarati/Hindi + Hinglish). */
export function detectIndiaLocale(message: string, preferred?: string): AiLocale {
  const text = message || '';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';

  const q = text.toLowerCase();

  // Explicit language request (incl. common typos)
  if (
    /\b(gujarati|gujrati|gujararti|gujrarti|in gujarati|ગુજરાતી)\b/.test(q) ||
    /\b(gujarati|gujrati)\s*(ma|mein|me)\b/.test(q)
  ) {
    return 'gu';
  }
  if (/\b(hindi|in hindi|हिंदी|हिन्दी)\b/.test(q) || /\bhindi\s*(mein|me|ma)\b/.test(q)) {
    return 'hi';
  }

  // Romanized Gujarati cues (very common in Gujarat offices)
  if (
    /\b(mane|tame|tamne|maru|mari|tamaru|kem|cho|chhe|che|su|shu|kevi|kevireete|kevi rite|rite|riti|sikhvado|sikhavo|sikhavado|batavo|batao|karu|karvanu|karvu|joie|joito|aapjo|madad|software\s+kevi|use\s+karu)\b/.test(
      q,
    )
  ) {
    return 'gu';
  }

  // Romanized Hindi / Hinglish
  if (
    /\b(kaise|kese|kya|mujhe|batao|samjhao|chahiye|banaye|banana|dikhao|kitna|meri|mera|hamara|karo|madad|madat|hai|sikhao|sikhnao|seekho|bataiye)\b/.test(
      q,
    )
  ) {
    return 'hi';
  }

  if (preferred === 'hi' || preferred === 'gu' || preferred === 'en') return preferred;
  return 'en';
}

export function isIndiaHowTo(message: string): boolean {
  const q = message.toLowerCase();
  return /kaise|kese|kis tarah|batao|samjhao|seekhna|sikhao|sikhvado|sikhavo|sikhavado|banaye|banane|banana hai|karna hai|process kya|steps batao|kevi|kevi rite|kevireete|use karu|use karvanu|sikhav|teach me|learn|મદદ|કેવી રીતે|બતાવો|मदद|कैसे/.test(
    q,
  );
}

export function indiaLanguageInstruction(locale: AiLocale): string {
  if (locale === 'hi') {
    return 'Reply in clear Hindi (Devanagari script). Keep ERP menu/path names in English as in the app (e.g. Sales Orders, /sales-orders/new). Use ₹ only from tool data. Beginner-friendly.';
  }
  if (locale === 'gu') {
    return 'Reply in clear Gujarati (ગુજરાતી script — not only Romanized). Keep ERP menu/path names in English as in the app. Use ₹ only from tool data. Beginner-friendly. The user asked in Gujarati / Romanized Gujarati — always answer in Gujarati.';
  }
  return 'Reply in simple Indian English. Prefer ₹, GSTIN, Indian city/state names, and Sumesh Petroleum ERP menu names. Beginner-friendly.';
}
