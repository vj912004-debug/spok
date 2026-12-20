import type { AuthUser } from '../decorators/current-user.decorator.js';

const COST_KEYS = [
  'standardCost',
  'purchaseCost',
  'unitCost',
  'materialCost',
  'labourCost',
  'overheadCost',
  'totalCost',
  'originalCost',
  'bookValue',
  'minSellingPrice',
];

function canSeeCosts(user: AuthUser) {
  if (user.roleCode === 'SUPER_ADMIN' || user.roleCode === 'DIRECTOR') return true;
  return (
    user.permissions.includes('finance:view') ||
    user.permissions.includes('purchase:view') ||
    user.permissions.includes('bom:view') ||
    user.roleCode === 'ACCOUNTS_MANAGER' ||
    user.roleCode === 'PURCHASE_MANAGER'
  );
}

/** Strip cost/margin fields from API payloads for non-authorised roles. */
export function maskCostFields<T>(user: AuthUser, data: T): T {
  if (canSeeCosts(user) || data == null) return data;
  if (Array.isArray(data)) return data.map((x) => maskCostFields(user, x)) as T;
  if (typeof data !== 'object') return data;
  const out: Record<string, unknown> = { ...(data as object) };
  for (const k of COST_KEYS) {
    if (k in out) delete out[k];
  }
  for (const [k, v] of Object.entries(out)) {
    if (v && typeof v === 'object') out[k] = maskCostFields(user, v);
  }
  return out as T;
}
