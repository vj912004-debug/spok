import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { MASTERS, cleanMaster, type MasterDef, GST_STATES } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { ExcelService } from '../core/excel.service.js';
import { assertPerm, type Ctx } from '../core/company-context.js';
import { BusinessError, duplicate, notFound } from '../core/business-error.js';
import { allocateDocumentNo } from '../common/utils/number-series.js';
import { MachineTimelineService } from '../core/machine-timeline.service.js';

type Delegate = {
  findMany: (a: unknown) => Promise<Record<string, unknown>[]>;
  findFirst: (a: unknown) => Promise<Record<string, unknown> | null>;
  count: (a: unknown) => Promise<number>;
  create: (a: unknown) => Promise<Record<string, unknown>>;
  update: (a: unknown) => Promise<Record<string, unknown>>;
};

export type MasterListQuery = { q?: string; page?: number; pageSize?: number; sort?: string; dir?: 'asc' | 'desc'; active?: string; filter?: Record<string, string> };

/** Generic CRUD for master data, driven by MASTERS in @sumesh/domain. Masters are shared by both companies. */
@Injectable()
export class MastersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly excel: ExcelService,
    private readonly timeline: MachineTimelineService,
  ) {}

  def(entity: string): MasterDef {
    const d = MASTERS[entity];
    if (!d) throw notFound(`Master "${entity}"`);
    return d;
  }

  private delegate(entity: string): Delegate {
    const map: Record<string, unknown> = {
      customers: this.prisma.customer, vendors: this.prisma.vendor, items: this.prisma.product,
      machines: this.prisma.machine, warehouses: this.prisma.warehouse,
    };
    return map[entity] as Delegate;
  }

  private include(entity: string) {
    switch (entity) {
      case 'customers': return { sites: { orderBy: { isPrimary: 'desc' as const } }, contacts: { orderBy: { isPrimary: 'desc' as const } } };
      case 'items': return { category: true };
      case 'machines': return { product: { select: { id: true, name: true, productCode: true } }, currentCustomer: { select: { id: true, companyName: true } }, warehouse: { select: { id: true, name: true, kind: true } } };
      default: return undefined;
    }
  }

  private hasActive(entity: string) { return entity !== 'machines'; }

  async list(ctx: Ctx, entity: string, q: MasterListQuery) {
    const def = this.def(entity);
    assertPerm(ctx, `${def.module}:view`);
    const where: Record<string, unknown> = {};
    if (q.q?.trim()) where.OR = def.search.map((f) => ({ [f]: { contains: q.q!.trim(), mode: 'insensitive' } }));
    if (this.hasActive(entity) && q.active !== 'all') where.isActive = q.active !== 'false';
    if (entity === 'machines' && q.active !== 'all') where.status = { not: 'RETIRED' };
    for (const [k, v] of Object.entries(q.filter ?? {})) {
      if (v && def.fields.some((f) => f.key === k && ['select', 'customer', 'warehouse', 'product', 'category', 'user', 'state'].includes(f.kind))) where[k] = v;
    }
    const sortable = new Set([...def.fields.map((f) => f.key), 'createdAt', 'updatedAt']);
    const sort = q.sort && sortable.has(q.sort) ? q.sort : def.nameField;
    const page = Math.max(1, Number(q.page) || 1);
    const pageSize = Math.min(200, Math.max(1, Number(q.pageSize) || 50));
    const d = this.delegate(entity);
    const [items, total] = await Promise.all([
      d.findMany({ where, orderBy: { [sort]: q.dir === 'desc' ? 'desc' : 'asc' }, skip: (page - 1) * pageSize, take: pageSize, include: entity === 'machines' ? { currentCustomer: { select: { companyName: true } } } : undefined }),
      d.count({ where }),
    ]);
    return { items, meta: { total, page, pageSize, pageCount: Math.ceil(total / pageSize) } };
  }

  async get(ctx: Ctx, entity: string, id: string) {
    const def = this.def(entity);
    assertPerm(ctx, `${def.module}:view`);
    const row = await this.delegate(entity).findFirst({ where: { id }, include: this.include(entity) });
    if (!row) throw notFound(def.label);
    return row;
  }

  /** Possible duplicates for a new customer/vendor: same GSTIN, phone, or a very similar name. */
  async duplicates(entity: string, data: Record<string, unknown>, exceptId?: string) {
    if (!['customers', 'vendors'].includes(entity)) return [];
    const or: Record<string, unknown>[] = [];
    if (data.gstin) or.push({ gstin: data.gstin });
    if (data.phone) or.push({ phone: data.phone });
    const name = String(data.companyName ?? '').replace(/\b(pvt|private|ltd|limited|llp|co|company|the|m\/s)\b\.?/gi, '').replace(/[^a-z0-9 ]/gi, ' ').trim();
    if (name.length >= 4) or.push({ companyName: { contains: name.split(/\s+/).slice(0, 2).join(' '), mode: 'insensitive' } });
    if (!or.length) return [];
    const rows = await this.delegate(entity).findMany({ where: { OR: or, ...(exceptId ? { id: { not: exceptId } } : {}) }, take: 5 });
    return rows.map((r) => ({ id: r.id, code: r[this.def(entity).codeField], name: r.companyName, gstin: r.gstin, phone: r.phone, sameGstin: !!data.gstin && r.gstin === data.gstin }));
  }

  private derive(entity: string, data: Record<string, unknown>) {
    // GSTIN → state + PAN
    if (typeof data.gstin === 'string' && data.gstin) {
      const sc = data.gstin.slice(0, 2);
      const stateName = sc ? GST_STATES[sc] : undefined;
      if (entity === 'customers') {
        if (!data.pan) data.pan = data.gstin.slice(2, 12);
        if (!data.billingState && stateName) data.billingState = stateName;
      }
      if (entity === 'vendors' && !data.state && stateName) data.state = stateName;
    }
  }

  private async refsCheck(entity: string, data: Record<string, unknown>) {
    const errs: Record<string, string> = {};
    const check = async (key: string, model: 'customer' | 'product' | 'warehouse' | 'productCategory' | 'user') => {
      const v = data[key];
      if (typeof v !== 'string' || !v) return;
      const found = await (this.prisma[model] as unknown as Delegate).findFirst({ where: { id: v }, select: { id: true } } as never);
      if (!found) errs[key] = 'Not found — pick from the list.';
    };
    const def = this.def(entity);
    for (const f of def.fields) {
      if (f.kind === 'customer') await check(f.key, 'customer');
      if (f.kind === 'product') await check(f.key, 'product');
      if (f.kind === 'warehouse') await check(f.key, 'warehouse');
      if (f.kind === 'category') await check(f.key, 'productCategory');
      if (f.kind === 'user') await check(f.key, 'user');
    }
    if (Object.keys(errs).length) throw new BusinessError('Some linked records were not found.', errs);
  }

  async create(ctx: Ctx, entity: string, body: Record<string, unknown>, opts: { allowDuplicate?: boolean } = {}) {
    const def = this.def(entity);
    assertPerm(ctx, `${def.module}:create`);
    const { data, errors } = cleanMaster(def, body);
    if (Object.keys(errors).length) throw new BusinessError('Please correct the highlighted fields.', errors);
    this.derive(entity, data);
    await this.refsCheck(entity, data);
    await this.uniqueChecks(entity, data);
    if (!opts.allowDuplicate) {
      const dups = await this.duplicates(entity, data);
      if (dups.some((d) => d.sameGstin)) throw duplicate(`A ${def.label.toLowerCase()} with this GSTIN already exists: ${dups.find((d) => d.sameGstin)!.name}.`, { gstin: 'Already used' });
    }
    if (entity === 'machines' && !data.status) data.status = data.ownershipType === 'SOLD' ? 'SOLD_INSTALLED' : 'AVAILABLE';
    if (entity === 'warehouses' && data.isActive === undefined) data.isActive = true;
    const row = await this.prisma.$transaction(async (tx) => {
      const code = await allocateDocumentNo(tx, def.series);
      const created = await ((tx as unknown as Record<string, Delegate>)[this.modelName(entity)]!).create({ data: { ...data, [def.codeField]: code } });
      if (entity === 'machines') {
        await this.timeline.record(tx, String(created.id), { eventType: 'REGISTERED', title: `Machine ${String(created.serialNumber)} registered`, actorId: ctx.user.id });
      }
      return created;
    });
    await this.audit.log({ actorId: ctx.user.id, module: def.module, action: 'CREATE', entityType: def.label, entityId: String(row.id), after: row as Prisma.InputJsonValue });
    return row;
  }

  private modelName(entity: string) {
    return ({ customers: 'customer', vendors: 'vendor', items: 'product', machines: 'machine', warehouses: 'warehouse' } as Record<string, string>)[entity]!;
  }

  private async uniqueChecks(entity: string, data: Record<string, unknown>, exceptId?: string) {
    if (entity === 'machines' && data.serialNumber) {
      const f = await this.prisma.machine.findFirst({ where: { serialNumber: { equals: String(data.serialNumber), mode: 'insensitive' }, ...(exceptId ? { id: { not: exceptId } } : {}) } });
      if (f) throw duplicate(`Serial no. ${String(data.serialNumber)} is already registered (${f.equipmentCode}).`, { serialNumber: 'Already registered' });
    }
  }

  async update(ctx: Ctx, entity: string, id: string, body: Record<string, unknown>) {
    const def = this.def(entity);
    assertPerm(ctx, `${def.module}:edit`);
    const before = await this.delegate(entity).findFirst({ where: { id } });
    if (!before) throw notFound(def.label);
    const { data, errors } = cleanMaster(def, body, true);
    if (Object.keys(errors).length) throw new BusinessError('Please correct the highlighted fields.', errors);
    this.derive(entity, data);
    await this.refsCheck(entity, data);
    await this.uniqueChecks(entity, data, id);
    if (data.gstin && data.gstin !== before.gstin) {
      const dups = await this.duplicates(entity, data, id);
      if (dups.some((d) => d.sameGstin)) throw duplicate('Another record already has this GSTIN.', { gstin: 'Already used' });
    }
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await ((tx as unknown as Record<string, Delegate>)[this.modelName(entity)]!).update({ where: { id }, data });
      if (entity === 'machines' && data.status && data.status !== before.status) {
        await this.timeline.record(tx, id, { eventType: 'STATUS', title: `Status ${String(before.status)} → ${String(data.status)}`, actorId: ctx.user.id });
      }
      return updated;
    });
    const changed = Object.fromEntries(Object.keys(data).filter((k) => String(before[k] ?? '') !== String(row[k] ?? '')).map((k) => [k, { from: before[k] ?? null, to: row[k] ?? null }]));
    await this.audit.log({ actorId: ctx.user.id, module: def.module, action: 'UPDATE', entityType: def.label, entityId: id, after: changed as Prisma.InputJsonValue });
    return row;
  }

  /** Masters are never deleted: they are deactivated (machines are retired). */
  async setActive(ctx: Ctx, entity: string, id: string, active: boolean) {
    const def = this.def(entity);
    assertPerm(ctx, `${def.module}:edit`);
    const row = entity === 'machines'
      ? await this.update(ctx, entity, id, { status: active ? 'AVAILABLE' : 'RETIRED' })
      : await this.delegate(entity).update({ where: { id }, data: { isActive: active } });
    await this.audit.log({ actorId: ctx.user.id, module: def.module, action: active ? 'ACTIVATE' : 'DEACTIVATE', entityType: def.label, entityId: id });
    return row;
  }

  async exportXlsx(ctx: Ctx, entity: string, q: MasterListQuery) {
    const def = this.def(entity);
    assertPerm(ctx, `${def.module}:export`);
    const all: Record<string, unknown>[] = [];
    for (let page = 1; page <= 50; page++) {
      const r = await this.list(ctx, entity, { ...q, page, pageSize: 200 });
      all.push(...r.items);
      if (page >= r.meta.pageCount) break;
    }
    const cols = def.fields.map((f) => ({
      header: f.label, key: f.key,
      value: (r: Record<string, unknown>) => {
        const v = r[f.key];
        if (v instanceof Date) return v.toISOString().slice(0, 10).split('-').reverse().join('-');
        if (typeof v === 'boolean') return v ? 'Yes' : 'No';
        return v as unknown;
      },
    }));
    await this.audit.log({ actorId: ctx.user.id, module: def.module, action: 'EXPORT', entityType: def.label });
    return { buffer: await this.excel.workbook(def.plural, cols, all), fileName: `${def.plural.replace(/\W+/g, '-')}.xlsx` };
  }

  /** Excel template with the column headers the importer reads. */
  async template(entity: string) {
    const def = this.def(entity);
    const cols = def.fields.filter((f) => !f.readOnly).map((f) => ({ header: f.label + (f.required ? ' *' : ''), key: f.key, value: () => '' }));
    return { buffer: await this.excel.workbook(def.plural, cols, []), fileName: `${def.plural.replace(/\W+/g, '-')}-template.xlsx` };
  }

  /**
   * Import rows from Excel. Headers match field labels (a trailing * is ignored) or keys.
   * With dryRun nothing is written: every row comes back with its errors.
   * Select fields also accept the option label. Reference fields accept a code or name.
   */
  async importXlsx(ctx: Ctx, entity: string, buffer: Buffer, dryRun: boolean) {
    const def = this.def(entity);
    assertPerm(ctx, `${def.module}:create`);
    const rows = await this.excel.readRows(buffer);
    const byHeader = new Map<string, (typeof def.fields)[number]>();
    for (const f of def.fields) { byHeader.set(f.label.toLowerCase(), f); byHeader.set(f.key.toLowerCase(), f); }
    const results: { row: number; ok: boolean; errors?: Record<string, string>; id?: string; code?: unknown; message?: string }[] = [];
    let created = 0;
    for (let i = 0; i < rows.length; i++) {
      const raw = rows[i]!;
      const input: Record<string, unknown> = {};
      for (const [h, v] of Object.entries(raw)) {
        const f = byHeader.get(h.replace(/\*$/, '').trim().toLowerCase());
        if (!f || f.readOnly) continue;
        let val: unknown = v;
        if (f.kind === 'select') val = f.options?.find((o) => o.value === v || o.label.toLowerCase() === v.toLowerCase())?.value ?? v;
        if (['customer', 'product', 'warehouse', 'category'].includes(f.kind) && v) val = await this.resolveRef(f.kind, v);
        input[f.key] = val;
      }
      const { data, errors } = cleanMaster(def, input);
      if (Object.keys(errors).length) { results.push({ row: i + 2, ok: false, errors }); continue; }
      if (dryRun) {
        const dups = await this.duplicates(entity, data);
        results.push({ row: i + 2, ok: !dups.some((d) => d.sameGstin), message: dups.length ? `Possible duplicate of ${dups.map((d) => d.name).join(', ')}` : undefined });
        continue;
      }
      try {
        const r = await this.create(ctx, entity, input);
        created++;
        results.push({ row: i + 2, ok: true, id: String(r.id), code: r[def.codeField] });
      } catch (e) {
        const err = e as { response?: { message?: string; fieldErrors?: Record<string, string> }; message?: string };
        results.push({ row: i + 2, ok: false, message: err.response?.message ?? err.message, errors: err.response?.fieldErrors });
      }
    }
    await this.audit.log({ actorId: ctx.user.id, module: def.module, action: dryRun ? 'IMPORT_CHECK' : 'IMPORT', entityType: def.label, after: { rows: rows.length, created } });
    return { total: rows.length, created, failed: results.filter((r) => !r.ok).length, results };
  }

  private async resolveRef(kind: string, v: string): Promise<string> {
    const t = v.trim();
    if (kind === 'customer') return (await this.prisma.customer.findFirst({ where: { OR: [{ id: t }, { customerCode: t }, { companyName: { equals: t, mode: 'insensitive' } }] } }))?.id ?? t;
    if (kind === 'product') return (await this.prisma.product.findFirst({ where: { OR: [{ id: t }, { productCode: t }, { name: { equals: t, mode: 'insensitive' } }] } }))?.id ?? t;
    if (kind === 'warehouse') return (await this.prisma.warehouse.findFirst({ where: { OR: [{ id: t }, { code: t }, { name: { equals: t, mode: 'insensitive' } }] } }))?.id ?? t;
    if (kind === 'category') return (await this.prisma.productCategory.findFirst({ where: { OR: [{ id: t }, { code: t }, { name: { equals: t, mode: 'insensitive' } }] } }))?.id ?? t;
    return t;
  }
}
