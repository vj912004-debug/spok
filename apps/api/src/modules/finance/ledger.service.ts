import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CHART, POSTING_TYPES, dec, money2, postingFor, reversePosting, type PostDoc, type Posting } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService, type DocWithLines } from '../../core/doc-engine.service.js';
import { BusinessError } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';

type Tx = Prisma.TransactionClient;
const dataOf = (d: { data: Prisma.JsonValue | null }) => ((d.data as Record<string, unknown> | null) ?? {});

/** Turn an engine document into the pure posting input. */
export function toPostDoc(doc: DocWithLines): PostDoc {
  const d = dataOf(doc);
  return {
    docType: doc.docType, kind: doc.kind, docNo: doc.docNo, customerId: doc.customerId, vendorId: doc.vendorId, machineId: doc.machineId,
    taxableTotal: doc.taxableTotal.toString(), cgstTotal: doc.cgstTotal.toString(), sgstTotal: doc.sgstTotal.toString(), igstTotal: doc.igstTotal.toString(),
    roundOff: doc.roundOff.toString(), grandTotal: doc.grandTotal.toString(), tdsAmount: doc.tdsAmount.toString(), reverseCharge: doc.reverseCharge,
    mode: (d.mode as string | undefined) ?? null,
    lines: doc.lines.map((l) => ({ taxable: l.taxable.toString(), cgst: l.cgst.toString(), sgst: l.sgst.toString(), igst: l.igst.toString(), machineId: l.machineId, description: l.description, data: (l.data as Record<string, unknown> | null) ?? null })),
  };
}

/**
 * Phase 7 ledger: every approved money document posts a balanced journal (JournalEntry + lines)
 * with party, cost centre and machine on each line; cancelling an approved one posts the reversal.
 * The control accounts are created on start-up from the chart in packages/domain.
 */
@Injectable()
export class LedgerService implements OnModuleInit {
  private readonly log = new Logger('Ledger');
  private ids = new Map<string, string>(); // systemKey or code → account id

  constructor(private readonly prisma: PrismaService, private readonly engine: DocEngineService, private readonly audit: AuditService) {}

  async onModuleInit() {
    await this.ensureChart().catch((e) => this.log.error(`Chart of accounts: ${(e as Error).message}`));
    this.engine.register([...POSTING_TYPES], {
      onSubmit: (tx, _ctx, doc) => this.preflight(tx, doc),
      onApproved: async (tx, ctx, doc) => { await this.post(tx, ctx, doc); },
      onCancelled: async (tx, ctx, doc, wasApproved) => { if (wasApproved) await this.reverse(tx, ctx, doc); },
    });
  }

  /**
   * Create the control accounts (idempotent; names of existing accounts are left as the user set them).
   * When an existing account already uses the chart code, the control account is created under a
   * separate code. The existing account keeps its own meaning and is not given the control key.
   */
  async ensureChart() {
    for (const a of CHART) {
      const keyed = await this.prisma.ledgerAccount.findUnique({ where: { systemKey: a.key }, select: { id: true } });
      if (keyed) continue;
      const taken = await this.prisma.ledgerAccount.findUnique({ where: { code: a.code }, select: { id: true, name: true } });
      let code = a.code;
      if (taken) {
        if (taken.name.trim().toLowerCase() === a.name.trim().toLowerCase()) {
          await this.prisma.ledgerAccount.update({ where: { id: taken.id }, data: { systemKey: a.key } });
          continue;
        }
        let n = 1;
        do {
          code = `${a.code}-${n++}`;
        } while (await this.prisma.ledgerAccount.findUnique({ where: { code }, select: { id: true } }));
        this.log.warn(`Ledger code ${a.code} belongs to "${taken.name}". Control account ${a.name} was created as ${code}.`);
      }
      await this.prisma.ledgerAccount.create({ data: { code, name: a.name, accountType: a.type, systemKey: a.key, description: a.group } });
    }
    this.ids.clear();
  }

  /** Control keys held by accounts whose stored name differs from the chart name for that key. */
  async chartConflicts() {
    const keyed = await this.prisma.ledgerAccount.findMany({
      where: { systemKey: { in: CHART.map((a) => a.key) } },
      select: { id: true, code: true, name: true, accountType: true, systemKey: true, _count: { select: { journalLines: true } } },
      orderBy: { code: 'asc' },
    });
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return keyed.flatMap((row) => {
      const expected = CHART.find((a) => a.key === row.systemKey)!;
      if (norm(row.name) === norm(expected.name) && row.accountType === expected.type) return [];
      if (row.accountType === expected.type && /capital/i.test(row.name) && /capital/i.test(expected.name)) return [];
      return [{
        code: row.code,
        name: row.name,
        accountType: row.accountType,
        systemKey: row.systemKey,
        expectedName: expected.name,
        expectedType: expected.type,
        journalLines: row._count.journalLines,
      }];
    });
  }

  private async accountId(db: Tx | PrismaService, p: Posting): Promise<string> {
    const k = p.key ? `k:${p.key}` : `c:${p.code}`;
    const hit = this.ids.get(k);
    if (hit) return hit;
    const a = await db.ledgerAccount.findFirst({ where: p.key ? { systemKey: p.key } : { code: p.code, isActive: true }, select: { id: true } });
    if (!a) throw new BusinessError(p.key ? `Ledger account ${p.key} is missing; restart the API to recreate the chart.` : `No active ledger account with code ${p.code}.`);
    this.ids.set(k, a.id);
    return a.id;
  }

  private build(doc: DocWithLines): Posting[] {
    try { return postingFor(toPostDoc(doc)); } catch (e) { throw new BusinessError((e as Error).message); }
  }

  /** Catch posting problems (unbalanced JV, unknown ledger code) before the document is approved. */
  private async preflight(tx: Tx, doc: DocWithLines) {
    const lines = this.build(doc);
    for (const l of lines) await this.accountId(tx, l);
  }

  async post(tx: Tx, ctx: Ctx, doc: DocWithLines) {
    const done = await tx.journalEntry.findFirst({ where: { docId: doc.id, reversalOfId: null, status: 'POSTED' }, select: { id: true } });
    if (done) return done.id;
    const lines = this.build(doc);
    if (!lines.length) return null;
    return this.write(tx, ctx, doc, lines, doc.docNo, null, doc.docDate);
  }

  async reverse(tx: Tx, ctx: Ctx, doc: DocWithLines) {
    const orig = await tx.journalEntry.findFirst({ where: { docId: doc.id, reversalOfId: null, status: 'POSTED' }, include: { lines: { include: { account: true } } } });
    if (!orig) return null;
    const lines: Posting[] = reversePosting(orig.lines.map((l) => ({ code: l.account.code, debit: l.debit.toString(), credit: l.credit.toString(), description: l.description ?? undefined, partyType: l.partyType as Posting['partyType'], partyId: l.partyId, costCentre: l.costCentre as Posting['costCentre'], machineId: l.machineId })));
    await tx.journalEntry.update({ where: { id: orig.id }, data: { status: 'REVERSED' } });
    return this.write(tx, ctx, doc, lines, `${orig.voucherNo}/REV`, orig.id, new Date(), 'REVERSED');
  }

  private async write(tx: Tx, ctx: Ctx, doc: DocWithLines, lines: Posting[], voucherNo: string, reversalOfId: string | null, date: Date, status: 'POSTED' | 'REVERSED' = 'POSTED') {
    const rows = [];
    for (const l of lines) rows.push({ accountId: await this.accountId(tx, l), description: l.description ?? null, debit: l.debit, credit: l.credit, partyType: l.partyType ?? null, partyId: l.partyId ?? null, costCentre: l.costCentre ?? null, machineId: l.machineId ?? null });
    const total = (k: 'debit' | 'credit') => money2(lines.reduce((s, l) => s.add(dec(l[k])), dec(0)));
    const je = await tx.journalEntry.create({
      data: {
        voucherNo, voucherDate: date, status, companyId: doc.companyId, docId: doc.id, docType: doc.docType, docNo: doc.docNo, reversalOfId,
        narration: reversalOfId ? `Reversal: ${doc.docNo} cancelled (${doc.cancelReason ?? ''})` : `${doc.docType} ${doc.docNo}${doc.partyName ? ` — ${doc.partyName}` : ''}`,
        totalDebit: total('debit'), totalCredit: total('credit'), lines: { create: rows },
      },
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'finance', action: reversalOfId ? 'LEDGER_REVERSE' : 'LEDGER_POST', entityType: 'JournalEntry', entityId: je.id, after: { voucherNo, docNo: doc.docNo, debit: total('debit') } });
    return je.id;
  }

  /** Post approved documents that have no journal yet (data from before Phase 7, or imported). */
  async repost(ctx: Ctx) {
    const docs = await this.prisma.doc.findMany({ where: { companyId: ctx.companyId, docType: { in: [...POSTING_TYPES] }, status: { in: ['APPROVED', 'CLOSED'] } }, select: { id: true }, orderBy: [{ docDate: 'asc' }, { createdAt: 'asc' }] });
    const posted = new Set((await this.prisma.journalEntry.findMany({ where: { companyId: ctx.companyId, docId: { in: docs.map((d) => d.id) } }, select: { docId: true } })).map((j) => j.docId));
    let made = 0; const errors: string[] = [];
    for (const { id } of docs) {
      if (posted.has(id)) continue;
      try {
        await this.prisma.$transaction(async (tx) => { const doc = await this.engine.load(tx, ctx, id); if (await this.post(tx, ctx, doc)) made++; });
      } catch (e) { errors.push((e as Error).message); }
    }
    return { checked: docs.length, posted: made, errors: errors.slice(0, 20) };
  }
}
