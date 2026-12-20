/** Detect leaked model planning / chain-of-thought — not employee-facing. */
export function looksLikeModelPlanning(text: string): boolean {
  const t = (text || '').trim();
  if (!t) return true;
  if (
    /identify core task|thinking process|chain of thought|analyze user input|tool result above|write the final|respond to the employee|here's a thinking|here is a thinking|<think>|<\/think>|i'll make|i will make|the rules say|label drafts|json doesn't|follow the structure from the product_guide|adapt to gujarati|keep erp menu/i.test(
      t,
    )
  ) {
    return true;
  }
  // Numbered "planning" headings with meta bullets
  if (/\d+\.\s*\*\*identify/i.test(t) || /\*\*identify core task\*\*/i.test(t)) return true;
  if ((t.match(/^\s*[-*]\s+/gm) || []).length >= 4 && /beginner-friendly|product_guide|tool data/i.test(t)) {
    return true;
  }
  return false;
}

export function stripPlanningNoise(text: string): string {
  let t = (text || '').trim();
  t = t
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/here's a thinking process:[\s\S]*?(?=\n\n[A-Zઅઆअआ]|$)/gi, '')
    .replace(/^.*no (structured )?erp tool data matched.*$/gim, '')
    .replace(/^.*varies by erp system.*$/gim, '')
    .trim();

  // Drop leading meta sections like "2. **Identify Core Task:**" blocks
  const parts = t.split(/\n{2,}/);
  const kept = parts.filter((p) => !looksLikeModelPlanning(p));
  t = (kept.length ? kept : parts).join('\n\n').trim();
  return t;
}
