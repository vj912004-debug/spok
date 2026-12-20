import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/** Configurable business rules with their defaults. Stored in CompanySetting (key → value). */
export const SETTING_DEFAULTS = {
  'stock.allowNegative': 'false',
  /** WARN = submit goes to approval; BLOCK = submit refused */
  'credit.mode': 'WARN',
  /** 3-way match tolerance */
  'match.qtyTolerancePct': '0',
  'match.rateTolerancePct': '1',
  'match.amountTolerance': '100',
  /** days without reply before a quote follow-up task */
  'crm.quoteFollowUpDays': '3',
  'amc.renewalNoticeDays': '30',
  'oil.bdvMinKv': '60',
  'oil.ppmMax': '15',
  /** further oil acceptance limits (blank = shown, not judged); set them to the standard you test to */
  'oil.acidityMax': '0.2',
  'oil.iftMin': '22',
  'oil.tanDeltaMax': '',
  'service.posRule': 'SITE',
  /** FAT limits besides oil BDV / PPM */
  'fat.vacuumMaxMbar': '1',
  'fat.flowMinPct': '90',
  /** goods value above which an e-way bill is needed */
  'ewb.threshold': '50000',
  /** rent invoices raised by the daily job: false = drafts for accounts to check, true = submitted */
  'rent.autoSubmit': 'false',
  /** company holidays (YYYY-MM-DD, comma separated) skipped when counting leave days */
  'hr.holidays': '2026-01-26,2026-03-04,2026-08-15,2026-10-02,2026-11-08,2026-11-09',
  /** casual + sick leave days allowed per employee per financial year */
  'hr.leavePerYear': '18',
} as const;
export type SettingKey = keyof typeof SETTING_DEFAULTS;

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(key: SettingKey): Promise<string> {
    const row = await this.prisma.companySetting.findUnique({ where: { key } });
    return row?.value ?? SETTING_DEFAULTS[key];
  }
  async bool(key: SettingKey) {
    return (await this.get(key)).toLowerCase() === 'true';
  }
  async all() {
    const rows = await this.prisma.companySetting.findMany({ where: { key: { in: Object.keys(SETTING_DEFAULTS) } } });
    return Object.fromEntries(Object.entries(SETTING_DEFAULTS).map(([k, d]) => [k, rows.find((r) => r.key === k)?.value ?? d]));
  }
  async set(key: SettingKey, value: string) {
    return this.prisma.companySetting.upsert({ where: { key }, update: { value }, create: { key, value, label: key } });
  }
}
