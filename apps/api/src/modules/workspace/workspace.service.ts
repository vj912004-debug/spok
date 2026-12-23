import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DOC_TYPES, balanceSheet, cashMovement, docHref, todayIst, type AccountType } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService } from '../../core/doc-engine.service.js';
import { DocPdfService } from '../../core/doc-pdf.service.js';
import { LedgerService } from '../finance/ledger.service.js';
import { BusinessError } from '../../core/business-error.js';
import { assertPerm, hasPerm, type Ctx } from '../../core/company-context.js';
import type { AuthUser } from '../../common/decorators/current-user.decorator.js';

const OFFLINE_TYPES = new Set(['SVR', 'ST', 'IQC', 'QTN', 'SQ', 'OTR']);
const CUSTOMER_VISIBLE = ['QTN', 'SO', 'PI', 'TI', 'CN', 'DN', 'RCPT', 'RA', 'RQ', 'ST', 'SQ', 'SVR', 'AMC', 'DC'];
const VENDOR_VISIBLE = ['RFQ', 'PO', 'GRN', 'PB', 'PAY', 'PDN'];
const PORTAL_STATUS = ['SUBMITTED', 'APPROVED', 'CLOSED'];

const money = (v: Prisma.Decimal | number | string | null | undefined) => (v == null ? '0.00' : new Prisma.Decimal(v).toFixed(2));

@Injectable()
export class WorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly engine: DocEngineService,
    private readonly pdf: DocPdfService,
    private readonly ledger: LedgerService,
  ) {}

  // ── Tasks ─────────────────────────────────────────────────────────────
  private canSeeAllTasks(ctx: Ctx) {
    return ctx.user.roleCode === 'SUPER_ADMIN' || hasPerm(ctx, 'users:view') || /MANAGER|DIRECTOR|OWNER|ADMIN/.test(ctx.user.roleCode);
  }

  async tasks(ctx: Ctx, q: { scope?: string; status?: string }) {
    const all = q.scope === 'all' && this.canSeeAllTasks(ctx);
    const where: Prisma.UserTaskWhereInput = {
      ...(all ? {} : { OR: [{ assigneeId: ctx.user.id }, { createdById: ctx.user.id }] }),
      ...(q.status ? { status: q.status as Prisma.EnumUserTaskStatusFilter['equals'] } : {}),
    };
    const rows = await this.prisma.userTask.findMany({
      where,
      orderBy: [{ status: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
      take: 300,
      include: {
        assignee: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
    const now = Date.now();
    return {
      canSeeAll: this.canSeeAllTasks(ctx),
      items: rows.map((t) => ({
        ...t,
        overdue: !!t.dueAt && t.dueAt.getTime() < now && !['COMPLETED', 'CANCELLED'].includes(t.status),
      })),
    };
  }

  async assignees(ctx: Ctx) {
    const users = await this.prisma.user.findMany({
      where: { status: 'ACTIVE', customerId: null, vendorId: null },
      select: { id: true, firstName: true, lastName: true, email: true },
      orderBy: { firstName: 'asc' },
    });
    return users.map((u) => ({ id: u.id, name: `${u.firstName} ${u.lastName}`.trim() || u.email, email: u.email }));
  }

  async createTask(ctx: Ctx, body: { title?: string; description?: string; assigneeId?: string; priority?: string; dueAt?: string; href?: string; module?: string }) {
    const title = (body.title ?? '').trim();
    if (!title) throw new BusinessError('Enter a task title.');
    const assigneeId = body.assigneeId || ctx.user.id;
    const assignee = await this.prisma.user.findFirst({ where: { id: assigneeId, status: 'ACTIVE', customerId: null, vendorId: null } });
    if (!assignee) throw new BusinessError('Choose an active employee.');
    if (assigneeId !== ctx.user.id && !this.canSeeAllTasks(ctx)) {
      throw new ForbiddenException('Only a manager can assign a task to another employee.');
    }
    const priority = ['LOW', 'NORMAL', 'HIGH', 'URGENT'].includes(body.priority ?? '') ? body.priority! : 'NORMAL';
    const dueAt = body.dueAt ? new Date(body.dueAt) : null;
    if (dueAt && Number.isNaN(dueAt.getTime())) throw new BusinessError('The deadline is not a valid date.');
    const href = body.href && body.href.startsWith('/') && !body.href.startsWith('//') ? body.href : null;
    const task = await this.prisma.userTask.create({
      data: {
        title: title.slice(0, 200),
        description: body.description?.slice(0, 4000) || null,
        assigneeId,
        createdById: ctx.user.id,
        priority,
        dueAt,
        href,
        module: body.module?.slice(0, 60) || 'tasks',
      },
    });
    if (assigneeId !== ctx.user.id) {
      await this.prisma.notification.create({
        data: {
          userId: assigneeId,
          title: 'New task assigned',
          body: title.slice(0, 200),
          channel: 'IN_APP',
          module: 'tasks',
          entityType: 'UserTask',
          entityId: task.id,
          category: 'TASKS',
          href: '/tasks',
        },
      }).catch(() => undefined);
    }
    await this.audit.log({ actorId: ctx.user.id, module: 'tasks', action: 'CREATE', entityType: 'UserTask', entityId: task.id, after: { title, assigneeId, priority } });
    return task;
  }

  async updateTask(ctx: Ctx, id: string, body: { status?: string; evidence?: string }) {
    const task = await this.prisma.userTask.findUnique({ where: { id } });
    if (!task) throw new BusinessError('Task not found.');
    const allowed = task.assigneeId === ctx.user.id || task.createdById === ctx.user.id || this.canSeeAllTasks(ctx);
    if (!allowed) throw new ForbiddenException('You cannot change this task.');
    const status = body.status ?? task.status;
    if (!['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(status)) throw new BusinessError('Unknown task status.');
    if (status === 'CANCELLED' && task.createdById !== ctx.user.id && !this.canSeeAllTasks(ctx)) {
      throw new ForbiddenException('Only the person who created the task, or a manager, can cancel it.');
    }
    const evidence = body.evidence?.trim();
    const description = evidence
      ? `${task.description ?? ''}${task.description ? '\n\n' : ''}Completion note (${new Date().toISOString().slice(0, 10)}): ${evidence.slice(0, 1000)}`
      : task.description;
    const updated = await this.prisma.userTask.update({
      where: { id },
      data: {
        status: status as 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED',
        completedAt: status === 'COMPLETED' ? new Date() : null,
        description,
      },
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'tasks', action: 'UPDATE', entityType: 'UserTask', entityId: id, before: { status: task.status }, after: { status } });
    return updated;
  }

  // ── Drafts ────────────────────────────────────────────────────────────
  async getDraft(userId: string, module: string, formKey: string) {
    const row = await this.prisma.formDraft.findUnique({ where: { userId_module_formKey: { userId, module, formKey } } });
    return row ? { payload: row.payload, updatedAt: row.updatedAt } : null;
  }

  async saveDraft(userId: string, body: { module?: string; formKey?: string; payload?: unknown; entityId?: string }) {
    if (!body.module || !body.formKey) throw new BusinessError('Draft needs a module and form key.');
    const payload = (body.payload ?? {}) as Prisma.InputJsonValue;
    return this.prisma.formDraft.upsert({
      where: { userId_module_formKey: { userId, module: body.module, formKey: body.formKey } },
      update: { payload, entityId: body.entityId ?? null },
      create: { userId, module: body.module.slice(0, 80), formKey: body.formKey.slice(0, 120), payload, entityId: body.entityId ?? null },
    });
  }

  async clearDraft(userId: string, module: string, formKey: string) {
    await this.prisma.formDraft.deleteMany({ where: { userId, module, formKey } });
    return { cleared: true };
  }

  async listDrafts(userId: string) {
    return this.prisma.formDraft.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' }, select: { id: true, module: true, formKey: true, entityId: true, updatedAt: true, payload: true } });
  }

  // ── Offline sync: drafts only ─────────────────────────────────────────
  async syncDraft(ctx: Ctx, body: { operationId?: string; docType?: string; input?: { docDate?: string; customerId?: string | null; vendorId?: string | null; fields?: Record<string, unknown>; lines?: unknown[] } }) {
    const operationId = (body.operationId ?? '').trim();
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(operationId)) throw new BusinessError('Offline operation needs a unique operation ID.');
    const type = body.docType ?? '';
    if (!OFFLINE_TYPES.has(type)) throw new BusinessError('Only service reports, service requests, inspections and quotation drafts can be saved from the offline queue.');
    const existing = await this.prisma.syncOperation.findUnique({ where: { operationId } });
    if (existing) {
      if (existing.userId !== ctx.user.id) throw new ForbiddenException('This operation belongs to another user.');
      if (existing.status === 'SYNCED' || existing.status === 'NEEDS_INPUT') {
        return { duplicate: true, status: existing.status, docId: existing.docId, docType: existing.docType, href: existing.docId ? docHref(existing.docType, existing.docId) : existing.status === 'NEEDS_INPUT' ? '/workspace/drafts' : null, message: existing.message };
      }
      if (existing.docType !== type) throw new BusinessError('This operation ID was already used for another document type.');
    }
    try {
      const input = body.input ?? {};
      const doc = await this.engine.create(ctx, type, {
        docDate: input.docDate,
        customerId: input.customerId,
        vendorId: input.vendorId,
        fields: { ...(input.fields ?? {}), offlineOperationId: operationId },
        lines: (input.lines ?? []) as never,
      });
      await this.prisma.syncOperation.upsert({
        where: { operationId },
        update: { docId: doc.id, status: 'SYNCED', message: null },
        create: { operationId, userId: ctx.user.id, docType: type, docId: doc.id, status: 'SYNCED' },
      });
      return { duplicate: false, status: 'SYNCED', docId: doc.id, docNo: doc.docNo, docType: type, documentStatus: doc.status, href: docHref(type, doc.id) };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed';
      const response = typeof (err as { getResponse?: () => unknown }).getResponse === 'function' ? (err as { getResponse: () => unknown }).getResponse() : null;
      const fieldErrors = response && typeof response === 'object' ? (response as { fieldErrors?: Record<string, string> }).fieldErrors : undefined;
      const httpStatus = typeof (err as { getStatus?: () => number }).getStatus === 'function' ? (err as { getStatus: () => number }).getStatus() : 0;
      if ((err instanceof BusinessError || httpStatus === 400 || err?.constructor?.name === 'DomainError') && !(err instanceof ForbiddenException)) {
        const missing = fieldErrors ? Object.values(fieldErrors).join(' ') : message;
        const formKey = `offline:${operationId}`;
        const input = body.input ?? {};
        await this.prisma.formDraft.upsert({
          where: { userId_module_formKey: { userId: ctx.user.id, module: `offline-${type}`, formKey } },
          update: { payload: { docType: type, input, missing } as Prisma.InputJsonValue },
          create: { userId: ctx.user.id, module: `offline-${type}`, formKey, payload: { docType: type, input, missing } as Prisma.InputJsonValue },
        });
        await this.prisma.syncOperation.upsert({
          where: { operationId },
          update: { status: 'NEEDS_INPUT', message: missing.slice(0, 500) },
          create: { operationId, userId: ctx.user.id, docType: type, status: 'NEEDS_INPUT', message: missing.slice(0, 500) },
        });
        return { duplicate: false, status: 'NEEDS_INPUT', docId: null, docType: type, href: '/workspace/drafts', message: `Kept as a saved draft because required details are missing: ${missing}` };
      }
      await this.prisma.syncOperation.upsert({
        where: { operationId },
        update: { status: 'FAILED', message: message.slice(0, 500) },
        create: { operationId, userId: ctx.user.id, docType: type, status: 'FAILED', message: message.slice(0, 500) },
      }).catch(() => undefined);
      throw err;
    }
  }

  async syncStatus(ctx: Ctx) {
    const rows = await this.prisma.syncOperation.findMany({ where: { userId: ctx.user.id }, orderBy: { createdAt: 'desc' }, take: 100 });
    return {
      lastSyncedAt: rows.find((r) => r.status === 'SYNCED')?.createdAt ?? null,
      synced: rows.filter((r) => r.status === 'SYNCED').length,
      failed: rows.filter((r) => r.status === 'FAILED').length,
      items: rows,
      allowedTypes: [...OFFLINE_TYPES],
    };
  }

  // ── Knowledge ─────────────────────────────────────────────────────────
  async knowledge(ctx: Ctx, q: string) {
    const term = q.trim();
    const articles = await this.prisma.helpArticle.findMany({
      where: {
        isActive: true,
        ...(term ? { OR: [{ title: { contains: term, mode: 'insensitive' } }, { body: { contains: term, mode: 'insensitive' } }, { module: { contains: term, mode: 'insensitive' } }] } : {}),
      },
      orderBy: { title: 'asc' },
      take: 50,
    });
    const visible = articles.filter((a) => {
      const roles = Array.isArray(a.roles) ? (a.roles as string[]) : [];
      return !roles.length || roles.includes(ctx.user.roleCode) || ctx.user.roleCode === 'SUPER_ADMIN';
    });
    const files = hasPerm(ctx, 'documents:view')
      ? await this.prisma.document.findMany({
          where: {
            category: { in: ['SOP', 'POLICY', 'MANUAL', 'KNOWLEDGE', 'CATALOG'] },
            ...(term ? { OR: [{ title: { contains: term, mode: 'insensitive' } }, { originalName: { contains: term, mode: 'insensitive' } }] } : {}),
          },
          orderBy: { updatedAt: 'desc' },
          take: 50,
          select: { id: true, title: true, originalName: true, category: true, module: true, version: true, updatedAt: true },
        })
      : [];
    return {
      articles: visible.map((a) => ({ id: a.id, slug: a.slug, title: a.title, module: a.module, body: a.body, source: `Help article: ${a.title}`, updatedAt: a.updatedAt })),
      files,
    };
  }

  // ── Module catalogue records ──────────────────────────────────────────
  async catalog(ctx: Ctx, slug?: string) {
    assertPerm(ctx, 'settings:view');
    const groups = await this.prisma.moduleRecord.groupBy({ by: ['moduleCode', 'moduleSlug'], _count: true, orderBy: { moduleCode: 'asc' } });
    const records = await this.prisma.moduleRecord.findMany({
      where: slug ? { moduleSlug: slug } : {},
      orderBy: [{ moduleCode: 'asc' }, { createdAt: 'desc' }],
      take: 500,
    });
    return { groups: groups.map((g) => ({ moduleCode: g.moduleCode, moduleSlug: g.moduleSlug, count: g._count })), records };
  }

  // ── Records from the earlier application tables ───────────────────────
  async legacy(ctx: Ctx, table: string) {
    const company = { OR: [{ companyId: ctx.companyId }, { companyId: null }] };
    const take = 300;
    switch (table) {
      case 'quotations':
        assertPerm(ctx, 'sales:view');
        return (await this.prisma.quotation.findMany({ where: company, orderBy: { createdAt: 'desc' }, take, include: { customer: { select: { companyName: true } } } }))
          .map((r) => ({ id: r.id, number: r.quotationNo, date: r.createdAt, party: r.customer?.companyName, status: r.status, amount: money(r.totalAmount) }));
      case 'sales-orders':
        assertPerm(ctx, 'sales:view');
        return (await this.prisma.salesOrder.findMany({ where: company, orderBy: { orderDate: 'desc' }, take, include: { customer: { select: { companyName: true } } } }))
          .map((r) => ({ id: r.id, number: r.orderNo, date: r.orderDate, party: r.customer?.companyName, status: r.status, amount: money(r.totalAmount) }));
      case 'proforma':
        assertPerm(ctx, 'sales:view');
        return (await this.prisma.proformaInvoice.findMany({ where: company, orderBy: { createdAt: 'desc' }, take, include: { customer: { select: { companyName: true } } } }))
          .map((r) => ({ id: r.id, number: r.piNo, date: r.piDate, party: r.customer?.companyName, status: r.status, amount: money(r.totalAmount), note: 'Proforma invoice: commercial payment request, no revenue posting.' }));
      case 'invoices':
        assertPerm(ctx, 'billing:view');
        return (await this.prisma.invoice.findMany({ where: company, orderBy: { invoiceDate: 'desc' }, take, include: { customer: { select: { companyName: true } } } }))
          .map((r) => ({ id: r.id, number: r.invoiceNo, date: r.invoiceDate, party: r.customer?.companyName, status: r.status, amount: money(r.totalAmount), paid: money(r.amountPaid), kind: r.type }));
      case 'purchase-orders':
        assertPerm(ctx, 'purchase:view');
        return (await this.prisma.purchaseOrder.findMany({ where: company, orderBy: { orderDate: 'desc' }, take, include: { vendor: { select: { companyName: true } } } }))
          .map((r) => ({ id: r.id, number: r.poNo, date: r.orderDate, party: r.vendor?.companyName, status: r.status, amount: money(r.totalAmount) }));
      case 'leads':
        assertPerm(ctx, 'crm:view');
        return (await this.prisma.lead.findMany({ where: company, orderBy: { createdAt: 'desc' }, take }))
          .map((r) => ({ id: r.id, number: r.leadCode, date: r.createdAt, party: r.companyName, status: r.status, amount: money(r.expectedValue) }));
      case 'service-requests':
        assertPerm(ctx, 'service:view');
        return (await this.prisma.serviceRequest.findMany({ where: company, orderBy: { createdAt: 'desc' }, take, include: { customer: { select: { companyName: true } } } }))
          .map((r) => ({ id: r.id, number: r.requestNo, date: r.createdAt, party: r.customer?.companyName, status: r.status, amount: '' }));
      case 'rental-agreements':
        assertPerm(ctx, 'rental:view');
        return (await this.prisma.rentalAgreement.findMany({ where: company, orderBy: { createdAt: 'desc' }, take, include: { booking: { include: { customer: { select: { companyName: true } } } } } }))
          .map((r) => ({ id: r.id, number: r.agreementNo, date: r.createdAt, party: r.booking.customer?.companyName, status: r.booking.status, amount: '' }));
      default:
        throw new BusinessError('Unknown legacy record list.');
    }
  }

  // ── Customer autofill ─────────────────────────────────────────────────
  async partyContext(ctx: Ctx, customerId: string) {
    assertPerm(ctx, 'customers:view');
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        contacts: { orderBy: { isPrimary: 'desc' }, take: 5 },
        sites: { orderBy: { isPrimary: 'desc' }, take: 10 },
      },
    });
    if (!customer) throw new BusinessError('Customer not found.');
    const [quotations, orders, previous] = await Promise.all([
      this.prisma.doc.findMany({
        where: { companyId: ctx.companyId, customerId, docType: { in: ['QTN', 'SQ', 'RQ'] }, status: { not: 'CANCELLED' } },
        orderBy: { docDate: 'desc' },
        take: 5,
        select: { id: true, docType: true, docNo: true, docDate: true, status: true, grandTotal: true },
      }),
      this.prisma.doc.findMany({
        where: { companyId: ctx.companyId, customerId, docType: 'SO', status: { not: 'CANCELLED' } },
        orderBy: { docDate: 'desc' },
        take: 3,
        select: { id: true, docType: true, docNo: true, docDate: true, status: true, grandTotal: true },
      }),
      this.prisma.quotation.findMany({
        where: { customerId },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: { id: true, quotationNo: true, createdAt: true, status: true, totalAmount: true },
      }),
    ]);
    return {
      customer: {
        id: customer.id,
        code: customer.customerCode,
        name: customer.companyName,
        gstin: customer.gstin,
        billingAddress: [customer.billingAddress, customer.billingCity, customer.billingState, customer.billingPincode].filter(Boolean).join(', '),
        shippingAddress: [customer.shippingAddress, customer.shippingCity, customer.shippingState, customer.shippingPincode].filter(Boolean).join(', '),
        email: customer.email,
        phone: customer.phone,
        paymentTerms: customer.paymentTerms,
        creditDays: customer.creditDays,
        creditLimit: money(customer.creditLimit),
      },
      contacts: customer.contacts,
      sites: customer.sites,
      recentQuotations: quotations.map((q) => ({ ...q, href: docHref(q.docType, q.id), grandTotal: money(q.grandTotal), label: DOC_TYPES[q.docType]?.label })),
      recentOrders: orders.map((q) => ({ ...q, href: docHref(q.docType, q.id), grandTotal: money(q.grandTotal) })),
      earlierQuotations: previous.map((q) => ({ ...q, totalAmount: money(q.totalAmount) })),
    };
  }

  // ── Standard charges and previous transaction reuse ───────────────────
  async chargeTemplates(ctx: Ctx) {
    if (!hasPerm(ctx, 'sales:view') && !hasPerm(ctx, 'service:view') && !hasPerm(ctx, 'rental:view')) {
      throw new ForbiddenException('You do not have permission to view charge templates.');
    }
    const today = new Date();
    const lists = await this.prisma.priceList.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ validFrom: null }, { validFrom: { lte: today } }] },
          { OR: [{ validTo: null }, { validTo: { gte: today } }] },
        ],
      },
      include: { items: { orderBy: { createdAt: 'asc' } } },
      orderBy: { name: 'asc' },
    });
    const productIds = [...new Set(lists.flatMap((l) => l.items.map((i) => i.productId).filter((x): x is string => !!x)))];
    const products = productIds.length
      ? await this.prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true, productCode: true, hsnCode: true, uom: true, gstRate: true, isActive: true } })
      : [];
    const byId = new Map(products.map((p) => [p.id, p]));
    return lists.map((l) => ({
      id: l.id,
      code: l.code,
      name: l.name,
      validFrom: l.validFrom,
      validTo: l.validTo,
      lines: l.items.map((i) => {
        const p = i.productId ? byId.get(i.productId) : undefined;
        return {
          itemId: p && p.isActive ? p.id : null,
          itemLabel: p?.name ?? null,
          description: i.description || p?.name || i.sku || 'Charge',
          hsn: p?.hsnCode ?? '',
          uom: p?.uom ?? 'NOS',
          qty: '1',
          rate: money(i.unitPrice),
          taxRatePct: p?.gstRate != null ? String(p.gstRate) : '18',
          source: `Price list ${l.code}`,
        };
      }),
    }));
  }

  async previousQuotationLines(ctx: Ctx, customerId: string, quotationId: string, docType: string) {
    const target = DOC_TYPES[docType];
    if (!target) throw new BusinessError('Unknown document type.');
    assertPerm(ctx, `${target.module}:create`);
    const source = await this.prisma.doc.findFirst({
      where: { id: quotationId, companyId: ctx.companyId, customerId, docType: { in: ['QTN', 'SQ', 'RQ'] }, status: { not: 'CANCELLED' } },
      include: { lines: { orderBy: { lineNo: 'asc' }, include: { item: { select: { name: true, isActive: true } }, machine: { select: { serialNumber: true } } } } },
    });
    if (!source) throw new BusinessError('That quotation is not available for this customer.');
    await this.audit.log({ actorId: ctx.user.id, module: target.module, action: 'REUSE_PREVIOUS', entityType: `Doc:${source.docType}`, entityId: source.id, after: { into: docType } });
    return {
      source: { id: source.id, docNo: source.docNo, docDate: source.docDate, status: source.status, label: DOC_TYPES[source.docType]?.label },
      warning: source.validUntil && source.validUntil < new Date() ? 'The source quotation validity has expired. Check the rates before saving.' : null,
      lines: source.lines.map((l) => ({
        itemId: l.item && l.item.isActive ? l.itemId : null,
        itemLabel: l.item?.name ?? null,
        description: l.description,
        hsn: l.hsn ?? '',
        uom: l.uom ?? 'NOS',
        qty: l.qty.toString(),
        rate: l.rate.toString(),
        discountPct: l.discountPct.toString(),
        taxRatePct: l.taxRatePct.toString(),
        machineId: l.machineId,
        machineLabel: l.machine?.serialNumber ?? null,
      })),
    };
  }

  // ── Financial statements from posted ledger lines ─────────────────────
  private reportDate(value: string | undefined, fallback: string) {
    if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new BusinessError('Date must be YYYY-MM-DD.');
    return value || fallback;
  }

  private async cashAccountIds() {
    const accounts = await this.prisma.ledgerAccount.findMany({
      where: { accountType: 'ASSET', OR: [{ systemKey: { in: ['BANK', 'CASH'] } }, { name: { contains: 'cash', mode: 'insensitive' } }, { name: { contains: 'bank', mode: 'insensitive' } }] },
      select: { id: true, code: true, name: true },
    });
    return accounts;
  }

  async balanceSheet(ctx: Ctx, asOfQ?: string) {
    assertPerm(ctx, 'finance:view');
    const asOf = this.reportDate(asOfQ, todayIst());
    const sums = await this.prisma.journalLine.groupBy({
      by: ['accountId'],
      where: { journal: { companyId: ctx.companyId, status: { in: ['POSTED', 'REVERSED'] }, voucherDate: { lte: new Date(`${asOf}T23:59:59.999Z`) } } },
      _sum: { debit: true, credit: true },
    });
    const accounts = await this.prisma.ledgerAccount.findMany({ where: { id: { in: sums.map((s) => s.accountId) } } });
    const sheet = balanceSheet(sums.map((s) => {
      const a = accounts.find((x) => x.id === s.accountId)!;
      return { code: a.code, name: a.name, type: a.accountType as AccountType, debit: s._sum.debit?.toString() ?? 0, credit: s._sum.credit?.toString() ?? 0 };
    }));
    const stock = await this.prisma.stockBalance.aggregate({ where: { companyId: ctx.companyId }, _sum: { value: true } });
    const chartConflicts = await this.ledger.chartConflicts();
    return {
      asOf,
      ...sheet,
      chartConflicts,
      stockValue: stock?._sum.value != null ? money(stock._sum.value) : null,
      notes: [
        'Figures come from ledger postings dated up to the selected date, including cancelled postings together with their reversals.',
        'Income less expenses up to this date is shown as the accumulated result under equity. No year-end closing entry has transferred it to capital.',
        'Purchases are expensed when billed. Closing stock is not posted to an inventory account, and depreciation of fixed assets is not posted.',
      ],
    };
  }

  async cashFlow(ctx: Ctx, fromQ?: string, toQ?: string) {
    assertPerm(ctx, 'finance:view');
    const fyStart = ctx.fy ? ctx.fy.startDate.toISOString().slice(0, 10) : `${todayIst().slice(0, 4)}-04-01`;
    const from = this.reportDate(fromQ, fyStart);
    const to = this.reportDate(toQ, todayIst());
    const accounts = await this.cashAccountIds();
    const ids = accounts.map((a) => a.id);
    const posted = { companyId: ctx.companyId, status: { in: ['POSTED', 'REVERSED'] as ('POSTED' | 'REVERSED')[] } };
    const opening = ids.length ? await this.prisma.journalLine.aggregate({
      where: { accountId: { in: ids }, journal: { ...posted, voucherDate: { lt: new Date(`${from}T00:00:00Z`) } } },
      _sum: { debit: true, credit: true },
    }) : null;
    const lines = ids.length ? await this.prisma.journalLine.findMany({
      where: { accountId: { in: ids }, journal: { ...posted, voucherDate: { gte: new Date(`${from}T00:00:00Z`), lte: new Date(`${to}T23:59:59.999Z`) } } },
      select: { debit: true, credit: true, journal: { select: { docType: true, voucherNo: true } } },
    }) : [];
    const movement = cashMovement(lines.map((l) => ({ source: l.journal.docType ?? 'JV', debit: l.debit.toString(), credit: l.credit.toString() })));
    const open = new Prisma.Decimal(opening?._sum.debit ?? 0).sub(opening?._sum.credit ?? 0);
    return {
      from, to,
      accounts: accounts.map((a) => ({ code: a.code, name: a.name })),
      opening: open.toFixed(2),
      closing: open.add(movement.net).toFixed(2),
      ...movement,
      note: 'Movement of cash and bank ledger accounts, grouped by source document. This is a cash movement summary from posted entries; it is not a classified statutory cash-flow statement.',
      chartConflicts: (await this.ledger.chartConflicts()).filter((c) => c.systemKey === 'BANK' || c.systemKey === 'CASH'),
    };
  }

  async employees(ctx: Ctx) {
    assertPerm(ctx, 'hr:view');
    const rows = await this.prisma.employee.findMany({
      orderBy: [{ isActive: 'desc' }, { employeeCode: 'asc' }],
      select: {
        id: true, employeeCode: true, firstName: true, lastName: true, email: true, phone: true, designation: true, employmentType: true,
        joinDate: true, reportingManager: true, branch: true, skills: true, isActive: true,
        department: { select: { name: true } },
      },
    });
    return rows.map((e) => ({ ...e, name: `${e.firstName} ${e.lastName}`.trim(), department: e.department?.name ?? null }));
  }

  // ── Bank reconciliation ───────────────────────────────────────────────
  async bankLines(ctx: Ctx, status?: string) {
    assertPerm(ctx, 'finance:view');
    const lines = await this.prisma.bankStatementLine.findMany({
      where: { companyId: ctx.companyId, ...(status ? { status } : {}) },
      orderBy: { txnDate: 'desc' },
      take: 500,
    });
    const candidates = await this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, docType: { in: ['RCPT', 'PAY'] }, status: { in: ['APPROVED', 'CLOSED'] } },
      select: { id: true, docType: true, docNo: true, docDate: true, grandTotal: true, partyName: true, refNo: true },
      orderBy: { docDate: 'desc' },
      take: 1000,
    });
    const used = new Set(lines.filter((l) => l.status === 'MATCHED' && l.matchedDocId).map((l) => l.matchedDocId));
    return lines.map((line) => {
      const wantType = line.direction === 'CREDIT' ? 'RCPT' : 'PAY';
      const suggestions = line.status === 'MATCHED' ? [] : candidates
        .filter((d) => d.docType === wantType && !used.has(d.id) && new Prisma.Decimal(d.grandTotal).equals(line.amount))
        .map((d) => ({
          id: d.id,
          docType: d.docType,
          docNo: d.docNo,
          date: d.docDate,
          party: d.partyName,
          amount: money(d.grandTotal),
          reference: d.refNo,
          daysApart: Math.abs(Math.round((d.docDate.getTime() - line.txnDate.getTime()) / 86400000)),
          referenceMatch: !!line.reference && !!d.refNo && d.refNo.toLowerCase() === line.reference.toLowerCase(),
        }))
        .filter((s) => s.daysApart <= 10 || s.referenceMatch)
        .sort((a, b) => Number(b.referenceMatch) - Number(a.referenceMatch) || a.daysApart - b.daysApart)
        .slice(0, 5);
      const matched = line.matchedDocId ? candidates.find((d) => d.id === line.matchedDocId) : null;
      return { ...line, amount: money(line.amount), suggestions, matchedDocNo: matched?.docNo ?? null };
    });
  }

  async importBankLines(ctx: Ctx, body: { bankAccountCode?: string; rows?: { date?: string; description?: string; reference?: string; amount?: string | number; direction?: string }[] }) {
    assertPerm(ctx, 'finance:create');
    const account = (body.bankAccountCode ?? '').trim();
    if (!account) throw new BusinessError('Choose the bank account.');
    const rows = body.rows ?? [];
    if (!rows.length) throw new BusinessError('The statement has no lines.');
    if (rows.length > 2000) throw new BusinessError('Import at most 2,000 lines at a time.');
    const errors: string[] = [];
    const data: Prisma.BankStatementLineCreateManyInput[] = [];
    rows.forEach((r, i) => {
      const date = new Date(String(r.date ?? ''));
      const amount = Number(r.amount);
      const direction = String(r.direction ?? '').toUpperCase();
      if (Number.isNaN(date.getTime())) errors.push(`Line ${i + 1}: invalid date.`);
      if (!Number.isFinite(amount) || amount <= 0) errors.push(`Line ${i + 1}: amount must be greater than zero.`);
      if (!['CREDIT', 'DEBIT'].includes(direction)) errors.push(`Line ${i + 1}: direction must be CREDIT or DEBIT.`);
      if (!(r.description ?? '').trim()) errors.push(`Line ${i + 1}: description is required.`);
      data.push({
        companyId: ctx.companyId,
        bankAccountCode: account,
        txnDate: date,
        description: String(r.description ?? '').trim().slice(0, 300),
        reference: String(r.reference ?? '').trim().slice(0, 100),
        amount: new Prisma.Decimal(Number.isFinite(amount) ? amount : 0).toDecimalPlaces(2),
        direction,
        importedById: ctx.user.id,
      });
    });
    if (errors.length) throw new BusinessError(`Nothing was imported. ${errors.slice(0, 10).join(' ')}`);
    const result = await this.prisma.bankStatementLine.createMany({ data, skipDuplicates: true });
    await this.audit.log({ actorId: ctx.user.id, module: 'finance', action: 'BANK_IMPORT', entityType: 'BankStatementLine', after: { account, received: rows.length, imported: result.count } });
    return { received: rows.length, imported: result.count, skippedDuplicates: rows.length - result.count };
  }

  async confirmBankMatch(ctx: Ctx, id: string, docId: string) {
    assertPerm(ctx, 'finance:approve');
    const line = await this.prisma.bankStatementLine.findFirst({ where: { id, companyId: ctx.companyId } });
    if (!line) throw new BusinessError('Statement line not found.');
    if (line.status === 'MATCHED') throw new BusinessError('This statement line is already matched.');
    const doc = await this.prisma.doc.findFirst({ where: { id: docId, companyId: ctx.companyId, docType: { in: ['RCPT', 'PAY'] }, status: { in: ['APPROVED', 'CLOSED'] } } });
    if (!doc) throw new BusinessError('Choose an approved receipt or payment.');
    if ((line.direction === 'CREDIT') !== (doc.docType === 'RCPT')) throw new BusinessError('Credits match receipts and debits match payments.');
    if (!new Prisma.Decimal(doc.grandTotal).equals(line.amount)) throw new BusinessError('The amounts differ. Record an approved adjustment before matching.');
    const taken = await this.prisma.bankStatementLine.findFirst({ where: { companyId: ctx.companyId, matchedDocId: docId, status: 'MATCHED' } });
    if (taken) throw new BusinessError(`${doc.docNo} is already matched to another statement line.`);
    const updated = await this.prisma.bankStatementLine.update({
      where: { id },
      data: { status: 'MATCHED', matchedDocId: doc.id, confirmedById: ctx.user.id, confirmedAt: new Date() },
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'finance', action: 'BANK_MATCH', entityType: 'BankStatementLine', entityId: id, after: { docNo: doc.docNo } });
    return updated;
  }

  async unmatchBankLine(ctx: Ctx, id: string) {
    assertPerm(ctx, 'finance:approve');
    const line = await this.prisma.bankStatementLine.findFirst({ where: { id, companyId: ctx.companyId } });
    if (!line) throw new BusinessError('Statement line not found.');
    const updated = await this.prisma.bankStatementLine.update({ where: { id }, data: { status: 'UNMATCHED', matchedDocId: null, confirmedById: null, confirmedAt: null } });
    await this.audit.log({ actorId: ctx.user.id, module: 'finance', action: 'BANK_UNMATCH', entityType: 'BankStatementLine', entityId: id, before: { matchedDocId: line.matchedDocId } });
    return updated;
  }

  // ── Portals ───────────────────────────────────────────────────────────
  private async portalUser(user: AuthUser) {
    const row = await this.prisma.user.findUnique({ where: { id: user.id }, select: { customerId: true, vendorId: true, firstName: true, lastName: true, email: true } });
    if (!row || (!row.customerId && !row.vendorId)) throw new ForbiddenException('This login is not linked to a customer or vendor portal.');
    return row;
  }

  async portalSummary(user: AuthUser) {
    const me = await this.portalUser(user);
    if (me.customerId) {
      const customer = await this.prisma.customer.findUnique({ where: { id: me.customerId }, select: { companyName: true, customerCode: true, gstin: true } });
      const docs = await this.prisma.doc.findMany({
        where: { customerId: me.customerId, docType: { in: CUSTOMER_VISIBLE }, status: { in: PORTAL_STATUS }, OR: [{ kind: null }, { kind: { not: 'LEGACY' } }] },
        orderBy: { docDate: 'desc' },
        select: { id: true, docType: true, docNo: true, docDate: true, status: true, stage: true, grandTotal: true, balanceDue: true, companyId: true },
      });
      const legacyInvoices = await this.prisma.invoice.findMany({
        where: { customerId: me.customerId },
        orderBy: { invoiceDate: 'desc' },
        select: { id: true, invoiceNo: true, invoiceDate: true, status: true, totalAmount: true, amountPaid: true, type: true },
      });
      const legacyQuotes = await this.prisma.quotation.findMany({
        where: { customerId: me.customerId, status: { in: ['SENT', 'APPROVED', 'CONVERTED'] } },
        orderBy: { createdAt: 'desc' },
        select: { id: true, quotationNo: true, createdAt: true, status: true, totalAmount: true },
      });
      return {
        kind: 'CUSTOMER',
        party: customer,
        user: { name: `${me.firstName} ${me.lastName}`.trim(), email: me.email },
        documents: docs.map((d) => ({ ...d, label: DOC_TYPES[d.docType]?.label ?? d.docType, grandTotal: money(d.grandTotal), balanceDue: money(d.balanceDue) })),
        legacyInvoices: legacyInvoices.map((i) => ({ ...i, totalAmount: money(i.totalAmount), amountPaid: money(i.amountPaid) })),
        legacyQuotations: legacyQuotes.map((q) => ({ ...q, totalAmount: money(q.totalAmount) })),
      };
    }
    const vendor = await this.prisma.vendor.findUnique({ where: { id: me.vendorId! }, select: { companyName: true, vendorCode: true, gstin: true } });
    const docs = await this.prisma.doc.findMany({
      where: { vendorId: me.vendorId!, docType: { in: VENDOR_VISIBLE }, status: { in: PORTAL_STATUS } },
      orderBy: { docDate: 'desc' },
      select: { id: true, docType: true, docNo: true, docDate: true, status: true, stage: true, grandTotal: true, balanceDue: true, dueDate: true },
    });
    return {
      kind: 'VENDOR',
      party: vendor,
      user: { name: `${me.firstName} ${me.lastName}`.trim(), email: me.email },
      documents: docs.map((d) => ({ ...d, label: DOC_TYPES[d.docType]?.label ?? d.docType, grandTotal: money(d.grandTotal), balanceDue: money(d.balanceDue) })),
    };
  }

  private async portalDoc(user: AuthUser, id: string) {
    const me = await this.portalUser(user);
    const doc = await this.prisma.doc.findFirst({
      where: {
        id,
        status: { in: PORTAL_STATUS },
        ...(me.customerId ? { customerId: me.customerId, docType: { in: CUSTOMER_VISIBLE } } : { vendorId: me.vendorId!, docType: { in: VENDOR_VISIBLE } }),
      },
      include: { company: true, lines: { orderBy: { lineNo: 'asc' } } },
    });
    if (!doc) throw new ForbiddenException('That document is not available in your portal.');
    return { me, doc };
  }

  async portalPdf(user: AuthUser, id: string) {
    const { doc } = await this.portalDoc(user, id);
    const fy = await this.prisma.financialYear.findFirst({ where: { companyId: doc.companyId, isCurrent: true } });
    return this.pdf.render({ user, company: doc.company, companyId: doc.companyId, fy }, doc.docType, doc.id);
  }

  async portalRequest(user: AuthUser, body: { type?: string; subject?: string; details?: string }) {
    const me = await this.portalUser(user);
    const details = (body.details ?? '').trim();
    if (me.vendorId && !me.customerId) {
      if (details.length < 5) throw new BusinessError('Describe the request.');
      const vendor = await this.prisma.vendor.findUnique({ where: { id: me.vendorId }, select: { companyName: true, vendorCode: true } });
      const kinds: Record<string, string> = {
        RFQ_RESPONSE: 'RFQ response',
        DELIVERY: 'Delivery confirmation',
        INVOICE: 'Invoice submission',
        CONTACT: 'Contact or document update',
      };
      const kind = kinds[body.type ?? ''] ?? 'Vendor update';
      const reviewer = await this.prisma.user.findFirst({
        where: { status: 'ACTIVE', customerId: null, vendorId: null, role: { code: 'SUPER_ADMIN' } },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      if (!reviewer) throw new BusinessError('No reviewer is available. Contact Sumesh Petroleum directly.');
      const title = `Vendor portal: ${kind} from ${vendor?.companyName ?? 'vendor'}`.slice(0, 200);
      const task = await this.prisma.userTask.create({
        data: {
          title,
          description: `${body.subject ? `${body.subject.trim()}\n\n` : ''}${details}`.slice(0, 4000),
          assigneeId: reviewer.id,
          createdById: user.id,
          priority: 'NORMAL',
          module: 'vendor-portal',
          href: '/tasks',
        },
      });
      await this.prisma.notification.create({
        data: { userId: reviewer.id, title: 'Vendor portal request', body: title, channel: 'IN_APP', module: 'vendor-portal', entityType: 'UserTask', entityId: task.id, category: 'TASKS', href: '/tasks' },
      }).catch(() => undefined);
      await this.audit.log({ actorId: user.id, module: 'portal', action: 'VENDOR_REQUEST', entityType: 'UserTask', entityId: task.id, after: { kind, vendorId: me.vendorId } });
      return { id: task.id, docNo: vendor?.vendorCode ?? '', status: 'PENDING', type: kind, message: 'Your request was sent to the Sumesh team for review. It does not change any purchase order, receipt or payment.' };
    }
    if (!me.customerId) throw new ForbiddenException('This login is not linked to a customer or vendor portal.');
    if (details.length < 5) throw new BusinessError('Describe the request.');
    const type = body.type === 'QUOTATION' || body.type === 'RENTAL' ? 'ENQ' : 'ST';
    const company = await this.prisma.company.findFirst({ where: { isActive: true }, orderBy: { isDefault: 'desc' } });
    if (!company) throw new BusinessError('Company is not configured.');
    const fy = await this.prisma.financialYear.findFirst({ where: { companyId: company.id, isCurrent: true } });
    const ctx: Ctx = { user, company, companyId: company.id, fy };
    const fields = type === 'ST'
      ? { source: 'PORTAL', kind: 'BREAKDOWN', complaint: `${body.subject ? `${body.subject.trim()}: ` : ''}${details}`.slice(0, 2000) }
      : { kind: body.type === 'RENTAL' ? 'RENTAL' : 'NEW', requirement: `${body.subject ? `${body.subject.trim()}: ` : ''}${details}`.slice(0, 2000), subject: (body.subject ?? (body.type === 'RENTAL' ? 'Rental inquiry from customer portal' : 'Quotation request from customer portal')).slice(0, 200), notes: details.slice(0, 2000) };
    const doc = await this.engine.create(ctx, type, { customerId: me.customerId, fields }, { skipPermission: true });
    await this.audit.log({ actorId: user.id, module: 'portal', action: 'REQUEST', entityType: 'Doc', entityId: doc.id, after: { docNo: doc.docNo, type } });
    return { id: doc.id, docNo: doc.docNo, status: doc.status, type, message: 'Your request was saved as a draft for the Sumesh team to review.' };
  }
}
