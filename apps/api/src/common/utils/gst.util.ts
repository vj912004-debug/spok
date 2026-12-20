export const num = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v));

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export function companyState(): string {
  return process.env.COMPANY_STATE || 'Gujarat';
}

/** Intra-state supply (CGST+SGST) when the place of supply equals the company state; otherwise IGST. */
export function isIntraState(placeOfSupply?: string | null): boolean {
  if (!placeOfSupply) return true;
  return placeOfSupply.trim().toLowerCase() === companyState().trim().toLowerCase();
}

export function calcGst(taxable: number, gstRate: number, intra: boolean) {
  const gstAmount = round2((taxable * gstRate) / 100);
  if (intra) {
    const cgst = round2(gstAmount / 2);
    return { cgst, sgst: round2(gstAmount - cgst), igst: 0, gstAmount };
  }
  return { cgst: 0, sgst: 0, igst: gstAmount, gstAmount };
}
