import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import {
  isHowToQuestion,
  matchProductGuide,
  PRODUCT_GUIDES,
  type ProductGuide,
} from './product-guides.js';

export type AiCitation = {
  type: string;
  id: string;
  label: string;
  href?: string;
};

export type AiToolResult = {
  tool: string;
  summary: string;
  data?: unknown;
  citations?: AiCitation[];
  /** When set, the web assistant should navigate the main screen here */
  navigateTo?: { href: string; label: string };
};

@Injectable()
export class AiToolsService {
  constructor(private readonly prisma: PrismaService) {}

  can(user: AuthUser, permission: string) {
    if (user.roleCode === 'SUPER_ADMIN') return true;
    return user.permissions.includes(permission);
  }

  /** Intent routing for common ERP questions – always permission filtered. */
  async answerFromIntent(
    user: AuthUser,
    message: string,
    ctx?: { entityType?: string; entityId?: string },
  ): Promise<AiToolResult | null> {
    const q = message.toLowerCase();

    if (/(available|free).*(rental|equipment|machine)|machines? available|equipment available/.test(q)) {
      return this.availableEquipment(user);
    }
    if (/outstanding|overdue payment|receivable|unpaid invoice/.test(q)) {
      return this.outstandingInvoices(user);
    }
    if (/pending (sales )?order|today'?s pending|open sales order/.test(q)) {
      return this.pendingSalesOrders(user);
    }
    if (/delayed|production delay|late production|behind schedule/.test(q)) {
      return this.delayedProduction(user);
    }
    if (/follow[- ]?up|my pending follow/.test(q)) {
      return this.pendingFollowUps(user);
    }
    if (/service.*(this month|month)|summarize.*service/.test(q)) {
      return this.serviceMonthSummary(user);
    }
    if (/low stock|reorder|material shortage|shortage/.test(q)) {
      return this.lowStock(user);
    }
    if (/overdue return|rental overdue|not returned/.test(q)) {
      return this.overdueRentals(user);
    }
    if (/revenue|this month.*(sales|finance)|financial summary/.test(q)) {
      return this.monthFinanceSummary(user);
    }
    if (this.asksForClientsInACity(message) && !isHowToQuestion(message)) {
      return this.customersByCity(user, message);
    }
    if (
      !isHowToQuestion(message) &&
      /customers?\s+(in|of|from|at)\s+|customer list|all customers|list.*customers|customers?.*city|ke customers|ka customer|clients?\s+(in|of|from|at)\s+|all clients|client list|ग्राहक|કસ્ટમર/.test(
        q,
      )
    ) {
      return this.customersByCity(user, message);
    }

    const wantsCustomerInsight =
      /insight|overview|summary|analyse|analyze|tell me about|about (this |the )?(customer|company|client)|company insight|customer insight|this company|this customer|customer history|explain.*customer|summarize.*customer|open customer|show customer|customer detail|view customer|customer ki detail|company ki info|बताओ.*customer|કંપની/.test(
        q,
      );
    if (wantsCustomerInsight) {
      const onCustomerPage =
        ctx?.entityId &&
        /customer/i.test(ctx.entityType || '') &&
        /this (customer|company|client)|insight|overview|summary|about/.test(q);
      const name = onCustomerPage ? undefined : this.extractCustomerSearch(message);
      return this.customerInsights(user, {
        customerId: onCustomerPage ? ctx!.entityId : undefined,
        search: name || undefined,
        open: /open|show|detail|insight|overview|about|tell me/.test(q),
      });
    }

    if (/lead score|hot lead|priorit/.test(q)) {
      return this.leadScoring(user);
    }
    if (/open service|service ticket|service request|how many.*service/.test(q)) {
      return this.openServiceTickets(user);
    }
    if (/\bleads?\b|crm pipeline|new lead/.test(q) && !isHowToQuestion(message)) {
      return this.recentLeads(user);
    }

    const conceptual =
      /\b(why|what is|what's|whats|difference|farak|farq|explain|meaning|when should|kab|su che|shu che)\b/i.test(
        q,
      ) && !/\b(how (do i|to)|kaise|kevi rite|sikhvado|banaye|create a|steps)\b/i.test(q);

    // How-to / beginner: structured guides (skip pure “why/what is” conceptual questions)
    if (!conceptual && (isHowToQuestion(message) || matchProductGuide(message))) {
      const guide = await this.productGuide(user, message);
      if (guide) return guide;
    }

    // Personal ERP AI fallback: search live records for free-form data questions
    if (
      /\b(show|find|search|list|how many|which|lookup|look up|display|tell me|get me|pending|status of)\b/.test(
        q,
      ) &&
      /\b(customer|client|company|lead|quotation|quote|invoice|order|service|ticket|rental|equipment|machine|purchase|po|vendor|payment|outstanding)\b/.test(
        q,
      ) &&
      !isHowToQuestion(message)
    ) {
      const nl = await this.naturalLanguageSearch(user, message);
      const total = Object.values((nl.data as Record<string, unknown[]>) || {}).reduce(
        (s, a) => s + (Array.isArray(a) ? a.length : 0),
        0,
      );
      if (total > 0) return nl;
    }

    // Explicit teach-me / use-software → structured guide (not “what can you help with” chat)
    if (
      /beginner|sikhvado|sikhavo|teach me|how to use|software kevi|use karu|madad chahiye|help me use|mane sikh/.test(
        q,
      )
    ) {
      return this.productGuide(user, message);
    }

    // Free-form questions: no forced tool — chat LLM answers with ERP knowledge + optional NL search
    if (/\b(customer|client|company|lead|quotation|invoice|order|gst|payment|rental|service|vendor)\b/.test(q)) {
      const nl = await this.naturalLanguageSearch(user, message);
      const total = Object.values((nl.data as Record<string, unknown[]>) || {}).reduce(
        (s, a) => s + (Array.isArray(a) ? a.length : 0),
        0,
      );
      if (total > 0) return nl;
    }

    return null;
  }

  async productGuide(user: AuthUser, message: string): Promise<AiToolResult> {
    const matched = matchProductGuide(message);
    const helpOr: Array<{ title?: { contains: string; mode: 'insensitive' }; slug?: { contains: string; mode: 'insensitive' } }> =
      [{ title: { contains: message.slice(0, 60), mode: 'insensitive' } }];
    if (matched) {
      const hint = matched.title.split(' ').slice(-2).join(' ');
      helpOr.push({ title: { contains: hint, mode: 'insensitive' } });
      helpOr.push({ slug: { contains: matched.id.replace(/create-/, ''), mode: 'insensitive' } });
    }
    const helpHits = await this.prisma.helpArticle
      .findMany({
        where: { isActive: true, OR: helpOr },
        take: 5,
        orderBy: { title: 'asc' },
      })
      .catch(() => []);

    const guide: ProductGuide =
      matched ||
      PRODUCT_GUIDES.find((g) => g.id === 'ai-voice-help') ||
      PRODUCT_GUIDES[0];

    const permOk = !guide.permission || this.can(user, guide.permission);
    const steps = guide.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
    const tips = (guide.tips || []).map((t) => `• ${t}`).join('\n');
    const summary = [
      `Sumesh Petroleum ERP — ${guide.title}`,
      permOk
        ? 'You can open this screen with your login.'
        : `Note: your role may lack ${guide.permission}; ask an admin if the button is missing.`,
      '',
      steps,
      tips ? `\nTips:\n${tips}` : '',
      helpHits.length
        ? `\nRelated Help Centre article(s): ${helpHits.map((h) => h.title).join('; ')}`
        : '',
      '\nSteps stay in this chat. When you are ready, say “open sales order” / “open this screen” (or tap Open) — I will not jump away until you ask.',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      tool: 'product_guide',
      summary,
      data: {
        guideId: guide.id,
        title: guide.title,
        steps: guide.steps,
        tips: guide.tips || [],
        href: guide.href,
        helpArticles: helpHits.map((h) => ({
          id: h.id,
          slug: h.slug,
          title: h.title,
          href: `/help?slug=${encodeURIComponent(h.slug)}`,
        })),
      },
      citations: [
        { type: 'Guide', id: guide.id, label: guide.hrefLabel, href: guide.href },
        ...helpHits.map((h) => ({
          type: 'HelpArticle',
          id: h.id,
          label: h.title,
          href: `/help?slug=${encodeURIComponent(h.slug)}`,
        })),
      ],
      navigateTo: { href: guide.href, label: guide.hrefLabel },
    };
  }

  async openServiceTickets(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'service:view')) {
      return { tool: 'open_service_tickets', summary: 'You do not have permission to view service requests.' };
    }
    const openStatuses = [
      'OPEN',
      'TRIAGED',
      'ASSIGNED',
      'VISIT_SCHEDULED',
      'IN_PROGRESS',
      'AWAITING_PARTS',
    ] as const;
    const items = await this.prisma.serviceRequest.findMany({
      where: { status: { in: [...openStatuses] } },
      orderBy: { updatedAt: 'desc' },
      take: 20,
      select: { id: true, requestNo: true, status: true, description: true, priority: true },
    });
    return {
      tool: 'open_service_tickets',
      summary:
        items.length === 0
          ? 'No open service tickets right now.'
          : `${items.length} open service ticket(s). Top: ${items
              .slice(0, 5)
              .map((t) => `${t.requestNo} (${t.status})`)
              .join(', ')}.`,
      data: { count: items.length, items },
      citations: items.slice(0, 8).map((t) => ({
        type: 'ServiceRequest',
        id: t.id,
        label: `${t.requestNo} · ${t.status}`,
        href: `/service-requests/${t.id}`,
      })),
    };
  }

  async recentLeads(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'leads:view')) {
      return { tool: 'recent_leads', summary: 'You do not have permission to view leads.' };
    }
    const items = await this.prisma.lead.findMany({
      where: { status: { notIn: ['LOST'] } },
      orderBy: { updatedAt: 'desc' },
      take: 15,
      select: {
        id: true,
        leadCode: true,
        companyName: true,
        status: true,
        priority: true,
        followUpDate: true,
      },
    });
    return {
      tool: 'recent_leads',
      summary:
        items.length === 0
          ? 'No active leads found.'
          : `${items.length} active lead(s). Latest: ${items
              .slice(0, 5)
              .map((l) => `${l.leadCode} · ${l.companyName} (${l.status})`)
              .join('; ')}.`,
      data: { count: items.length, items },
      citations: items.slice(0, 8).map((l) => ({
        type: 'Lead',
        id: l.id,
        label: `${l.leadCode} · ${l.companyName}`,
        href: `/leads/${l.id}`,
      })),
    };
  }

  async availableEquipment(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'rental:view')) {
      return { tool: 'available_equipment', summary: 'You do not have permission to view rental equipment.' };
    }
    const items = await this.prisma.rentalEquipment.findMany({
      where: { status: 'AVAILABLE' },
      orderBy: { name: 'asc' },
      take: 25,
    });
    return {
      tool: 'available_equipment',
      summary:
        items.length === 0
          ? 'No rental equipment is currently marked Available.'
          : `${items.length} machine(s) available for rental.`,
      data: items.map((e) => ({
        code: e.equipmentCode,
        name: e.name,
        dailyRate: e.dailyRate,
        monthlyRate: e.monthlyRate,
        location: e.currentLocation,
      })),
      citations: items.map((e) => ({
        type: 'RentalEquipment',
        id: e.id,
        label: `${e.equipmentCode} · ${e.name}`,
        href: `/equipment`,
      })),
    };
  }

  async outstandingInvoices(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'finance:view')) {
      return { tool: 'outstanding_invoices', summary: 'You do not have permission to view finance data.' };
    }
    const invoices = await this.prisma.invoice.findMany({
      where: { status: { in: ['ISSUED', 'PARTIAL'] }, type: { not: 'PURCHASE' } },
      include: { customer: { select: { companyName: true } } },
      orderBy: { dueDate: 'asc' },
      take: 30,
    });
    const rows = invoices
      .map((i) => ({
        id: i.id,
        invoiceNo: i.invoiceNo,
        customer: i.customer?.companyName,
        total: Number(i.totalAmount),
        paid: Number(i.amountPaid),
        balance: Number(i.totalAmount) - Number(i.amountPaid),
        dueDate: i.dueDate,
      }))
      .filter((r) => r.balance > 0.01);
    const total = rows.reduce((s, r) => s + r.balance, 0);
    return {
      tool: 'outstanding_invoices',
      summary: `${rows.length} invoice(s) with outstanding balance totalling ₹${total.toLocaleString('en-IN')}.`,
      data: rows,
      citations: rows.map((r) => ({
        type: 'Invoice',
        id: r.id,
        label: r.invoiceNo,
        href: '/invoices',
      })),
    };
  }

  async pendingSalesOrders(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'sales_orders:view')) {
      return { tool: 'pending_orders', summary: 'You do not have permission to view sales orders.' };
    }
    const items = await this.prisma.salesOrder.findMany({
      where: { status: { in: ['DRAFT', 'CONFIRMED', 'IN_PRODUCTION', 'READY'] } },
      include: { customer: { select: { companyName: true } } },
      orderBy: { orderDate: 'desc' },
      take: 25,
    });
    return {
      tool: 'pending_orders',
      summary: `${items.length} open sales order(s).`,
      data: items.map((o) => ({
        orderNo: o.orderNo,
        customer: o.customer.companyName,
        status: o.status,
        total: o.totalAmount,
      })),
      citations: items.map((o) => ({
        type: 'SalesOrder',
        id: o.id,
        label: o.orderNo,
        href: '/sales-orders',
      })),
    };
  }

  async delayedProduction(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'production:view')) {
      return { tool: 'delayed_production', summary: 'You do not have permission to view production.' };
    }
    const now = new Date();
    const items = await this.prisma.productionOrder.findMany({
      where: {
        status: { in: ['PLANNED', 'IN_PROGRESS', 'QC', 'ON_HOLD'] },
        plannedEnd: { lt: now },
      },
      include: { product: { select: { name: true } } },
      take: 25,
    });
    return {
      tool: 'delayed_production',
      summary:
        items.length === 0
          ? 'No production orders are past their planned end date.'
          : `${items.length} production order(s) appear delayed (planned end in the past).`,
      data: items.map((p) => ({
        productionNo: p.productionNo,
        product: p.product.name,
        status: p.status,
        plannedEnd: p.plannedEnd,
      })),
      citations: items.map((p) => ({
        type: 'ProductionOrder',
        id: p.id,
        label: p.productionNo,
        href: '/production',
      })),
    };
  }

  async pendingFollowUps(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'leads:view')) {
      return { tool: 'followups', summary: 'You do not have permission to view CRM leads.' };
    }
    const closed: Array<'WON' | 'LOST'> = ['WON', 'LOST'];
    const where =
      user.roleCode === 'SUPER_ADMIN' || user.roleCode === 'SALES_MANAGER' || user.roleCode === 'DIRECTOR'
        ? {
            followUpDate: { lte: new Date(Date.now() + 86400000) },
            status: { notIn: closed },
          }
        : {
            assignedToId: user.id,
            followUpDate: { lte: new Date(Date.now() + 86400000) },
            status: { notIn: closed },
          };
    const leads = await this.prisma.lead.findMany({
      where,
      orderBy: { followUpDate: 'asc' },
      take: 25,
    });
    return {
      tool: 'followups',
      summary: `${leads.length} lead follow-up(s) due today or overdue.`,
      data: leads.map((l) => ({
        leadCode: l.leadCode,
        company: l.companyName,
        status: l.status,
        followUpDate: l.followUpDate,
        priority: l.priority,
      })),
      citations: leads.map((l) => ({
        type: 'Lead',
        id: l.id,
        label: l.leadCode,
        href: '/leads',
      })),
    };
  }

  async serviceMonthSummary(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'service:view')) {
      return { tool: 'service_summary', summary: 'You do not have permission to view services.' };
    }
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const [open, completed, amc] = await Promise.all([
      this.prisma.serviceRequest.count({
        where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] } },
      }),
      this.prisma.serviceRequest.count({
        where: { status: 'COMPLETED', updatedAt: { gte: start } },
      }),
      this.prisma.amcContract.count({ where: { isActive: true } }),
    ]);
    return {
      tool: 'service_summary',
      summary: `Services this month: ${completed} completed request(s). Currently ${open} open. Active AMC contracts: ${amc}.`,
      data: { open, completedThisMonth: completed, activeAmc: amc },
    };
  }

  async lowStock(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'inventory:view')) {
      return { tool: 'low_stock', summary: 'You do not have permission to view inventory.' };
    }
    const items = await this.prisma.$queryRaw<
      Array<{ id: string; sku: string; name: string; quantityOnHand: unknown; reorderLevel: unknown }>
    >`SELECT id, sku, name, "quantityOnHand", "reorderLevel"
      FROM "InventoryItem"
      WHERE "reorderLevel" > 0 AND "quantityOnHand" <= "reorderLevel"
      ORDER BY "quantityOnHand" ASC
      LIMIT 30`;
    return {
      tool: 'low_stock',
      summary:
        items.length === 0
          ? 'No items are at or below reorder level.'
          : `${items.length} stock item(s) at or below reorder level.`,
      data: items,
      citations: items.map((i) => ({
        type: 'InventoryItem',
        id: i.id,
        label: `${i.sku} · ${i.name}`,
        href: '/inventory',
      })),
    };
  }

  async overdueRentals(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'rental:view')) {
      return { tool: 'overdue_rentals', summary: 'You do not have permission to view rentals.' };
    }
    const items = await this.prisma.rentalBooking.findMany({
      where: {
        status: { in: ['DISPATCHED', 'ACTIVE', 'CONFIRMED'] },
        endDate: { lt: new Date() },
        actualReturnDate: null,
      },
      include: {
        customer: { select: { companyName: true } },
        equipment: { select: { name: true, equipmentCode: true } },
      },
      take: 25,
    });
    return {
      tool: 'overdue_rentals',
      summary:
        items.length === 0
          ? 'No rental returns appear overdue.'
          : `${items.length} rental booking(s) past expected return date.`,
      data: items.map((b) => ({
        bookingNo: b.bookingNo,
        customer: b.customer.companyName,
        equipment: b.equipment.name,
        endDate: b.endDate,
      })),
      citations: items.map((b) => ({
        type: 'RentalBooking',
        id: b.id,
        label: b.bookingNo,
        href: '/rentals',
      })),
    };
  }

  async monthFinanceSummary(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'finance:view') && !this.can(user, 'dashboard:view')) {
      return { tool: 'finance_summary', summary: 'You do not have permission to view financial summaries.' };
    }
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const [inv, exp] = await Promise.all([
      this.prisma.invoice.aggregate({
        _sum: { taxableAmount: true },
        where: {
          invoiceDate: { gte: start },
          status: { notIn: ['CANCELLED', 'DRAFT'] },
          type: { not: 'PURCHASE' },
        },
      }),
      this.prisma.expense.aggregate({
        _sum: { amount: true },
        where: { expenseDate: { gte: start } },
      }),
    ]);
    const revenue = Number(inv._sum.taxableAmount || 0);
    const expenses = Number(exp._sum.amount || 0);
    return {
      tool: 'finance_summary',
      summary: `This month: taxable revenue ₹${revenue.toLocaleString('en-IN')}, expenses ₹${expenses.toLocaleString('en-IN')}, net ₹${(revenue - expenses).toLocaleString('en-IN')}.`,
      data: { revenue, expenses, net: revenue - expenses },
    };
  }

  /** Words that sit next to “client” but are not a city. */
  private static readonly CITY_STOP = new Set([
    'all', 'the', 'my', 'our', 'new', 'active', 'every', 'each', 'some', 'any', 'this', 'that',
    'your', 'their', 'show', 'me', 'details', 'detail', 'list', 'please', 'full', 'client',
    'clients', 'customer', 'customers', 'company', 'companies', 'party', 'parties', 'record',
    'records', 'give', 'get', 'find', 'search',
  ]);

  private static readonly KNOWN_CITIES = [
    'surat', 'vadodara', 'baroda', 'ahmedabad', 'amdavad', 'rajkot', 'jamnagar', 'bhavnagar',
    'junagadh', 'gandhinagar', 'gandhidham', 'bhuj', 'anand', 'nadiad', 'bharuch', 'ankleshwar',
    'vapi', 'valsad', 'navsari', 'mehsana', 'palanpur', 'morbi', 'surendranagar', 'godhra',
    'dahod', 'pune', 'poona', 'mumbai', 'bombay', 'delhi', 'ahmednagar', 'nagpur', 'indore',
    'jaipur', 'kolkata', 'calcutta', 'chennai', 'madras', 'hyderabad', 'bangalore', 'bengaluru',
    'lucknow', 'kanpur', 'agra', 'varanasi', 'patna', 'ranchi', 'bhopal', 'udaipur', 'jodhpur',
  ];

  private static readonly CITY_ALIAS: Record<string, string> = {
    baroda: 'Vadodara',
    amdavad: 'Ahmedabad',
    poona: 'Pune',
    bombay: 'Mumbai',
    calcutta: 'Kolkata',
    madras: 'Chennai',
    bangalore: 'Bengaluru',
  };

  private asksForClientsInACity(message: string): boolean {
    if (!/\b(clients?|customers?|companies|parties|party)\b/i.test(message)) return false;
    return !!this.extractCity(message);
  }

  private citySearchTerms(city: string): string[] {
    const canonical = AiToolsService.CITY_ALIAS[city.toLowerCase()] || city;
    const terms = new Set([city, canonical]);
    for (const [alias, name] of Object.entries(AiToolsService.CITY_ALIAS)) {
      if (name.toLowerCase() === canonical.toLowerCase()) terms.add(alias);
    }
    return [...terms];
  }

  private tidyCity(raw: string): string | null {
    const cleaned = raw
      .replace(/[?.!,]+$/g, '')
      .replace(/\b(please|now|today|ke|ka|ki|na|ni|wala|wali|city|details?|records?)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned || AiToolsService.CITY_STOP.has(cleaned.toLowerCase())) return null;
    const last = cleaned.split(' ').filter(Boolean).pop() || cleaned;
    if (AiToolsService.CITY_STOP.has(last.toLowerCase()) || last.length < 3) return null;
    const alias = AiToolsService.CITY_ALIAS[last.toLowerCase()];
    return alias || last.charAt(0).toUpperCase() + last.slice(1);
  }

  private extractCity(message: string): string | null {
    const known = AiToolsService.KNOWN_CITIES.find((city) =>
      new RegExp(`\\b${city}\\b`, 'i').test(message),
    );
    if (known) return this.tidyCity(known);

    const m =
      message.match(
        /(?:customers?|clients?|companies|parties)\s+(?:details?\s+|records?\s+|list\s+)?(?:in|of|from|at)\s+([A-Za-z][A-Za-z\s.-]{1,40})/i,
      ) ||
      message.match(/\b([A-Za-z][A-Za-z.-]{2,30})\s+(?:clients?|customers?|companies|parties)\b/i) ||
      message.match(/city\s+(?:of\s+)?([A-Za-z][A-Za-z\s.-]{1,40})/i) ||
      message.match(/list\s+(?:of\s+)?(?:customers?\s+|clients?\s+)?(?:in|of|from)\s+([A-Za-z][A-Za-z\s.-]{1,40})/i) ||
      message.match(/([A-Za-z][A-Za-z\s.-]{2,40})\s+(?:ke|ka|na|ni|ma|mein|me)\s+(?:customers?|clients?)/i) ||
      message.match(/([A-Za-z][A-Za-z\s.-]{2,40})\s+(?:city|ke)\s+(?:customers?|clients?)/i);
    if (!m?.[1]) return null;
    return this.tidyCity(m[1]);
  }

  private extractCustomerSearch(message: string): string | null {
    const m =
      message.match(
        /(?:insights?|overview|summary|analyse|analyze|about)\s+(?:for\s+|of\s+|on\s+)?(?:the\s+)?(?:customer|company|client)?\s*(.+)$/i,
      ) ||
      message.match(/tell me about\s+(?:the\s+)?(?:customer|company|client)?\s*(.+)$/i) ||
      message.match(
        /(?:open|show|view)\s+(?:the\s+)?customer\s+(?:details?|profile|history|screen|insights?)?\s*(?:for|of|named|code)?\s*(.+)$/i,
      ) ||
      message.match(
        /customer\s+(?:details?|profile|history|screen|insights?)\s+(?:for|of|named|code)?\s*(.+)$/i,
      ) ||
      message.match(/customer\s+(?:named\s+|code\s+)?([A-Za-z0-9][A-Za-z0-9\s.&-]{1,60})$/i) ||
      message.match(
        /(?:details?|profile|insights?)\s+(?:for|of)\s+([A-Za-z0-9][A-Za-z0-9\s.&-]{1,60})$/i,
      ) ||
      message.match(
        /(?:company|client)\s+([A-Za-z0-9][A-Za-z0-9\s.&-]{1,60})$/i,
      );
    if (!m?.[1]) return null;
    return m[1]
      .replace(/[?.!,]+$/g, '')
      .replace(
        /\b(please|the|a|an|details?|profile|screen|customer|company|client|record|insights?|overview|summary)\b/gi,
        ' ',
      )
      .replace(/\s+/g, ' ')
      .trim();
  }

  async customersByCity(user: AuthUser, message: string): Promise<AiToolResult> {
    if (!this.can(user, 'customers:view')) {
      return { tool: 'customers_by_city', summary: 'You do not have permission to view customers.' };
    }
    const city = this.extractCity(message);
    if (!city || /^(this|that|my|the)$/i.test(city)) {
      return {
        tool: 'customers_by_city',
        summary:
          'Tell me the city and I will list only those clients. For example: “show me all Surat client details” or “customers in Vadodara”. I will not mix in other cities.',
      };
    }
    const terms = this.citySearchTerms(city);
    const cityOr = terms.flatMap((term) => [
      { billingCity: { contains: term, mode: 'insensitive' as const } },
      { shippingCity: { contains: term, mode: 'insensitive' as const } },
      { sites: { some: { city: { contains: term, mode: 'insensitive' as const } } } },
    ]);
    const rows = await this.prisma.customer.findMany({
      where: { isActive: true, OR: cityOr },
      orderBy: { companyName: 'asc' },
      take: 40,
      select: {
        id: true,
        customerCode: true,
        companyName: true,
        billingCity: true,
        billingState: true,
        billingAddress: true,
        phone: true,
        email: true,
        gstin: true,
      },
    });
    const leads = this.can(user, 'leads:view')
      ? await this.prisma.lead.findMany({
          where: {
            status: { not: 'LOST' },
            OR: terms.map((term) => ({ city: { contains: term, mode: 'insensitive' as const } })),
          },
          orderBy: { companyName: 'asc' },
          take: 15,
          select: { id: true, leadCode: true, companyName: true, city: true, status: true, mobile: true },
        })
      : [];
    const listHref = `/customers?search=${encodeURIComponent(city)}`;
    const detail = (r: (typeof rows)[number]) => {
      const bits = [
        r.customerCode,
        [r.billingAddress, r.billingCity, r.billingState].filter(Boolean).join(', '),
        r.phone ? `phone ${r.phone}` : '',
        r.email || '',
        r.gstin ? `GSTIN ${r.gstin}` : '',
      ].filter(Boolean);
      return `${r.companyName} — ${bits.join(' · ')}`;
    };
    const summary =
      rows.length === 0 && leads.length === 0
        ? `I checked the customer master and open leads for “${city}” only (billing city, shipping city, and site city). There are no clients and no open leads in ${city}. I am not showing Vadodara, Pune, or any other city, because you asked for ${city}.`
        : rows.length === 0
          ? `There are no customers in ${city}. I do have ${leads.length} open lead(s) whose city is ${city}, and they are not customers yet:\n\n${leads.map((l) => `${l.leadCode} · ${l.companyName} — ${l.city || city}, ${l.status}${l.mobile ? `, ${l.mobile}` : ''}`).join('\n')}`
          : `Here are the ${rows.length} active client(s) in ${city}. Every name below has ${city} on the billing city, shipping city, or a site. Nobody from another city is included.\n\n${rows.map(detail).join('\n')}${
              leads.length
                ? `\n\nAlso ${leads.length} open lead(s) in ${city}, not yet customers:\n${leads.map((l) => `${l.leadCode} · ${l.companyName}`).join('\n')}`
                : ''
            }`;
    return {
      tool: 'customers_by_city',
      summary,
      data: { city, count: rows.length, items: rows, leads },
      citations: [
        ...rows.map((r) => ({
          type: 'Customer',
          id: r.id,
          label: `${r.companyName} · ${r.billingCity || city}`,
          href: `/customers/${r.id}`,
        })),
        ...leads.map((l) => ({
          type: 'Lead',
          id: l.id,
          label: `${l.leadCode} · ${l.companyName} · ${l.city || city}`,
          href: `/leads/${l.id}`,
        })),
      ],
      navigateTo:
        rows.length === 1
          ? { href: `/customers/${rows[0].id}`, label: rows[0].companyName }
          : rows.length > 1
            ? { href: listHref, label: `Customers · ${city}` }
            : undefined,
    };
  }

  /** Full permission-aware customer/company insight pack from live ERP tables. */
  async customerInsights(
    user: AuthUser,
    opts?: { customerId?: string; search?: string; open?: boolean },
  ): Promise<AiToolResult> {
    if (!this.can(user, 'customers:view')) {
      return { tool: 'customer_insights', summary: 'You do not have permission to view customers.' };
    }

    const search = opts?.search?.trim();
    const customer = opts?.customerId
      ? await this.prisma.customer.findUnique({ where: { id: opts.customerId } })
      : await this.prisma.customer.findFirst({
          where: search
            ? {
                OR: [
                  { companyName: { contains: search, mode: 'insensitive' } },
                  { tradeName: { contains: search, mode: 'insensitive' } },
                  { customerCode: { contains: search, mode: 'insensitive' } },
                  { email: { contains: search, mode: 'insensitive' } },
                  { gstin: { contains: search, mode: 'insensitive' } },
                  { phone: { contains: search, mode: 'insensitive' } },
                ],
              }
            : { isActive: true },
          orderBy: { updatedAt: 'desc' },
        });

    if (!customer) {
      return {
        tool: 'customer_insights',
        summary: search
          ? `No customer matched “${search}”. Try the full company name or code (e.g. CUST-0001).`
          : 'No customers found.',
      };
    }

    const id = customer.id;
    const [
      contacts,
      leads,
      quotations,
      salesOrders,
      invoices,
      payments,
      rentals,
      services,
      openServiceCount,
      outstandingInvoices,
    ] = await Promise.all([
      this.prisma.customerContact.findMany({ where: { customerId: id }, take: 8 }),
      this.can(user, 'leads:view')
        ? this.prisma.lead.findMany({
            where: { customerId: id },
            orderBy: { updatedAt: 'desc' },
            take: 8,
            select: {
              id: true,
              leadCode: true,
              status: true,
              priority: true,
              expectedValue: true,
              companyName: true,
            },
          })
        : Promise.resolve([]),
      this.can(user, 'quotations:view') || this.can(user, 'leads:view')
        ? this.prisma.quotation.findMany({
            where: { customerId: id },
            orderBy: { updatedAt: 'desc' },
            take: 8,
            select: {
              id: true,
              quotationNo: true,
              status: true,
              totalAmount: true,
              validUntil: true,
            },
          })
        : Promise.resolve([]),
      this.can(user, 'sales_orders:view')
        ? this.prisma.salesOrder.findMany({
            where: { customerId: id },
            orderBy: { updatedAt: 'desc' },
            take: 8,
            select: { id: true, orderNo: true, status: true, totalAmount: true, orderDate: true },
          })
        : Promise.resolve([]),
      this.can(user, 'finance:view')
        ? this.prisma.invoice.findMany({
            where: { customerId: id },
            orderBy: { invoiceDate: 'desc' },
            take: 10,
            select: {
              id: true,
              invoiceNo: true,
              status: true,
              totalAmount: true,
              amountPaid: true,
              dueDate: true,
              invoiceDate: true,
            },
          })
        : Promise.resolve([]),
      this.can(user, 'finance:view')
        ? this.prisma.payment.findMany({
            where: { customerId: id },
            orderBy: { paidAt: 'desc' },
            take: 8,
            select: {
              id: true,
              paymentNo: true,
              amount: true,
              paidAt: true,
              method: true,
              reference: true,
            },
          })
        : Promise.resolve([]),
      this.can(user, 'rental:view')
        ? this.prisma.rentalBooking.findMany({
            where: { customerId: id },
            orderBy: { createdAt: 'desc' },
            take: 8,
            select: { id: true, bookingNo: true, status: true, startDate: true, endDate: true },
          })
        : Promise.resolve([]),
      this.can(user, 'service:view')
        ? this.prisma.serviceRequest.findMany({
            where: { customerId: id },
            orderBy: { createdAt: 'desc' },
            take: 8,
            select: { id: true, requestNo: true, status: true, priority: true, createdAt: true },
          })
        : Promise.resolve([]),
      this.can(user, 'service:view')
        ? this.prisma.serviceRequest.count({
            where: {
              customerId: id,
              status: {
                in: ['OPEN', 'TRIAGED', 'ASSIGNED', 'VISIT_SCHEDULED', 'IN_PROGRESS', 'AWAITING_PARTS'],
              },
            },
          })
        : Promise.resolve(0),
      this.can(user, 'finance:view')
        ? this.prisma.invoice.findMany({
            where: {
              customerId: id,
              status: { in: ['ISSUED', 'PARTIAL'] },
            },
            select: { totalAmount: true, amountPaid: true, dueDate: true, invoiceNo: true, id: true },
          })
        : Promise.resolve([]),
    ]);

    const outstandingTotal = outstandingInvoices.reduce((sum, inv) => {
      const due = Number(inv.totalAmount || 0) - Number(inv.amountPaid || 0);
      return sum + (due > 0 ? due : 0);
    }, 0);
    const overdueCount = outstandingInvoices.filter(
      (inv) => inv.dueDate && inv.dueDate < new Date() && Number(inv.totalAmount) > Number(inv.amountPaid),
    ).length;

    const href = `/customers/${id}`;
    const summary = [
      `${customer.companyName} (${customer.customerCode}) · ${customer.billingCity || '—'}, ${customer.billingState || '—'}`,
      customer.gstin ? `GSTIN ${customer.gstin}` : null,
      `Credit limit ₹${Number(customer.creditLimit || 0).toLocaleString('en-IN')} · terms ${customer.paymentTerms}`,
      customer.riskFlag && customer.riskFlag !== 'NONE' ? `Risk: ${customer.riskFlag}` : null,
      `${leads.length} lead(s), ${quotations.length} quotation(s), ${salesOrders.length} sales order(s)`,
      `${invoices.length} invoice(s) · outstanding ₹${outstandingTotal.toLocaleString('en-IN')}${overdueCount ? ` (${overdueCount} overdue)` : ''}`,
      `${openServiceCount} open service · ${rentals.length} recent rental(s)`,
      opts?.open ? 'Opening customer screen…' : 'Tap Open for the full profile.',
    ]
      .filter(Boolean)
      .join('. ');

    const citations: AiCitation[] = [
      { type: 'Customer', id, label: `${customer.companyName} · Profile`, href },
      ...leads.slice(0, 3).map((l) => ({
        type: 'Lead',
        id: l.id,
        label: `${l.leadCode} · ${l.status}`,
        href: `/leads/${l.id}`,
      })),
      ...quotations.slice(0, 3).map((q) => ({
        type: 'Quotation',
        id: q.id,
        label: `${q.quotationNo} · ${q.status}`,
        href: `/quotations/${q.id}`,
      })),
      ...salesOrders.slice(0, 3).map((s) => ({
        type: 'SalesOrder',
        id: s.id,
        label: `${s.orderNo} · ${s.status}`,
        href: `/sales-orders/${s.id}`,
      })),
      ...invoices.slice(0, 3).map((i) => ({
        type: 'Invoice',
        id: i.id,
        label: `${i.invoiceNo} · ${i.status}`,
        href: `/invoices/${i.id}`,
      })),
      ...services.slice(0, 2).map((s) => ({
        type: 'ServiceRequest',
        id: s.id,
        label: `${s.requestNo} · ${s.status}`,
        href: `/service-requests/${s.id}`,
      })),
    ];

    return {
      tool: 'customer_insights',
      summary,
      data: {
        customer: {
          id,
          code: customer.customerCode,
          name: customer.companyName,
          tradeName: customer.tradeName,
          city: customer.billingCity,
          state: customer.billingState,
          industry: customer.industry,
          category: customer.category,
          gstin: customer.gstin,
          email: customer.email,
          phone: customer.phone,
          creditLimit: customer.creditLimit,
          creditDays: customer.creditDays,
          paymentTerms: customer.paymentTerms,
          riskFlag: customer.riskFlag,
          riskNotes: customer.riskNotes,
          isActive: customer.isActive,
        },
        contacts,
        counts: {
          leads: leads.length,
          quotations: quotations.length,
          salesOrders: salesOrders.length,
          invoices: invoices.length,
          payments: payments.length,
          rentals: rentals.length,
          services: services.length,
          openServices: openServiceCount,
          outstandingTotal,
          overdueCount,
        },
        leads,
        quotations,
        salesOrders,
        invoices,
        payments,
        rentals,
        services,
        outstandingInvoices,
      },
      citations,
      navigateTo: { href, label: customer.companyName },
    };
  }

  async customerHistory(
    user: AuthUser,
    search?: string,
    opts?: { open?: boolean },
  ): Promise<AiToolResult> {
    return this.customerInsights(user, { search, open: opts?.open });
  }

  async leadScoring(user: AuthUser): Promise<AiToolResult> {
    if (!this.can(user, 'leads:view')) {
      return { tool: 'lead_scoring', summary: 'You do not have permission to view leads.' };
    }
    const leads = await this.prisma.lead.findMany({
      where: { status: { notIn: ['WON', 'LOST'] } },
      orderBy: { updatedAt: 'desc' },
      take: 40,
    });
    const scored = leads
      .map((l) => {
        let score = 40;
        if (l.priority === 'URGENT') score += 30;
        if (l.priority === 'HIGH') score += 20;
        if (l.priority === 'MEDIUM') score += 10;
        if (['QUOTATION_SENT', 'NEGOTIATION'].includes(l.status)) score += 15;
        if (l.expectedValue && Number(l.expectedValue) > 500000) score += 10;
        if (l.followUpDate && l.followUpDate < new Date()) score += 5;
        score = Math.min(99, score);
        const suggestedPriority =
          score >= 80 ? 'URGENT' : score >= 65 ? 'HIGH' : score >= 50 ? 'MEDIUM' : 'LOW';
        return {
          id: l.id,
          leadCode: l.leadCode,
          company: l.companyName,
          status: l.status,
          priority: l.priority,
          suggestedScore: score,
          suggestedPriority,
          rationale:
            score >= 75
              ? 'High priority / late-stage opportunity — prioritize follow-up.'
              : score >= 55
                ? 'Moderate interest — keep nurturing.'
                : 'Early or low-signal lead.',
        };
      })
      .sort((a, b) => b.suggestedScore - a.suggestedScore)
      .slice(0, 15);
    return {
      tool: 'lead_scoring',
      summary: `AI scoring suggestions for ${scored.length} open lead(s). These are advisory only — not automatic status changes.`,
      data: scored,
      citations: scored.map((s) => ({
        type: 'Lead',
        id: s.id,
        label: `${s.leadCode} (${s.suggestedScore})`,
        href: `/leads/${s.id}`,
      })),
    };
  }

  async naturalLanguageSearch(user: AuthUser, query: string): Promise<AiToolResult> {
    const q = query.toLowerCase();
    const citations: AiCitation[] = [];
    const buckets: Record<string, unknown[]> = {};
    const freeText =
      query
        .replace(
          /\b(show|find|search|list|get|give|display|tell|me|about|my|the|a|an|please|all|any|what|which|where|status|of|for|in)\b/gi,
          ' ',
        )
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80) || '';
    const wantsAll = /everything|all records|across|lookup|look up|search/.test(q);

    if (this.can(user, 'leads:view') && (wantsAll || /\bleads?\b|crm|pipeline|enquiry|inquiry/.test(q))) {
      const rows = await this.prisma.lead.findMany({
        where: {
          status: { notIn: ['LOST'] },
          ...(freeText
            ? {
                OR: [
                  { companyName: { contains: freeText, mode: 'insensitive' } },
                  { leadCode: { contains: freeText, mode: 'insensitive' } },
                  { contactPerson: { contains: freeText, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        take: 20,
        orderBy: { updatedAt: 'desc' },
      });
      buckets.leads = rows;
      citations.push(
        ...rows.map((r) => ({
          type: 'Lead',
          id: r.id,
          label: `${r.leadCode} · ${r.companyName}`,
          href: `/leads/${r.id}`,
        })),
      );
    }

    if (
      this.can(user, 'customers:view') &&
      (wantsAll || /customer|gujarat|client|city|company/.test(q))
    ) {
      const city = this.extractCity(query);
      const where: Record<string, unknown> = { isActive: true };
      if (/gujarat/.test(q) && !city) where.billingState = { contains: 'Gujarat', mode: 'insensitive' };
      if (city) {
        const terms = this.citySearchTerms(city);
        where.OR = terms.flatMap((term) => [
          { billingCity: { contains: term, mode: 'insensitive' as const } },
          { shippingCity: { contains: term, mode: 'insensitive' as const } },
          { sites: { some: { city: { contains: term, mode: 'insensitive' as const } } } },
        ]);
      } else {
        const name = freeText
          .split(/\s+/)
          .filter((w) => w.length > 2 && !AiToolsService.CITY_STOP.has(w.toLowerCase()))
          .join(' ')
          .trim();
        if (name) {
          where.OR = [
            { companyName: { contains: name, mode: 'insensitive' } },
            { customerCode: { contains: name, mode: 'insensitive' } },
            { email: { contains: name, mode: 'insensitive' } },
            { billingCity: { contains: name, mode: 'insensitive' } },
          ];
        } else if (!/\ball\b/.test(q)) {
          where.id = '__no_unfiltered_customer_dump__';
        }
      }
      const rows = await this.prisma.customer.findMany({
        where,
        take: 20,
        orderBy: { companyName: 'asc' },
      });
      buckets.customers = rows;
      citations.push(
        ...rows.map((r) => ({
          type: 'Customer',
          id: r.id,
          label: `${r.companyName}${r.billingCity ? ` · ${r.billingCity}` : ''}`,
          href: `/customers/${r.id}`,
        })),
      );
    }

    if (
      this.can(user, 'quotations:view') &&
      (wantsAll || /quotation|quote/.test(q))
    ) {
      const rows = await this.prisma.quotation.findMany({
        where: freeText
          ? {
              OR: [
                { quotationNo: { contains: freeText, mode: 'insensitive' } },
                { customer: { companyName: { contains: freeText, mode: 'insensitive' } } },
              ],
            }
          : /pending|draft|open/.test(q)
            ? { status: { in: ['DRAFT', 'SENT'] } }
            : undefined,
        include: { customer: { select: { companyName: true } } },
        take: 15,
        orderBy: { updatedAt: 'desc' },
      });
      buckets.quotations = rows;
      citations.push(
        ...rows.map((r) => ({
          type: 'Quotation',
          id: r.id,
          label: `${r.quotationNo} · ${r.customer?.companyName || r.status}`,
          href: `/quotations/${r.id}`,
        })),
      );
    }

    if (this.can(user, 'sales_orders:view') && (wantsAll || /sales order|\bso\b|order/.test(q))) {
      const rows = await this.prisma.salesOrder.findMany({
        where: /pending|open|today/.test(q)
          ? { status: { in: ['DRAFT', 'CONFIRMED', 'IN_PRODUCTION', 'READY'] } }
          : freeText
            ? {
                OR: [
                  { orderNo: { contains: freeText, mode: 'insensitive' } },
                  { customer: { companyName: { contains: freeText, mode: 'insensitive' } } },
                ],
              }
            : undefined,
        include: { customer: { select: { companyName: true } } },
        take: 15,
        orderBy: { updatedAt: 'desc' },
      });
      buckets.salesOrders = rows;
      citations.push(
        ...rows.map((r) => ({
          type: 'SalesOrder',
          id: r.id,
          label: `${r.orderNo} · ${r.customer?.companyName || r.status}`,
          href: `/sales-orders/${r.id}`,
        })),
      );
    }

    if (this.can(user, 'rental:view') && (wantsAll || /machine|equipment|rental|available/.test(q))) {
      const status = /available/.test(q) ? 'AVAILABLE' : undefined;
      const rows = await this.prisma.rentalEquipment.findMany({
        where: status ? { status } : undefined,
        take: 20,
      });
      buckets.equipment = rows;
      citations.push(
        ...rows.map((r) => ({
          type: 'RentalEquipment',
          id: r.id,
          label: r.name,
          href: '/equipment',
        })),
      );
    }

    if (this.can(user, 'purchase:view') && (wantsAll || /purchase|po |vendor|pending approval/.test(q))) {
      const rows = await this.prisma.purchaseOrder.findMany({
        where: /pending|approval/.test(q) ? { status: { in: ['DRAFT', 'SENT'] } } : undefined,
        include: { vendor: true },
        take: 20,
      });
      buckets.purchaseOrders = rows;
      citations.push(
        ...rows.map((r) => ({
          type: 'PurchaseOrder',
          id: r.id,
          label: r.poNo,
          href: '/purchase',
        })),
      );
    }

    if (this.can(user, 'service:view') && (wantsAll || /service|job|ticket/.test(q))) {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const rows = await this.prisma.serviceRequest.findMany({
        where: /completed|this month/.test(q)
          ? { status: 'COMPLETED', updatedAt: { gte: start } }
          : /open|pending/.test(q)
            ? {
                status: {
                  in: ['OPEN', 'TRIAGED', 'ASSIGNED', 'VISIT_SCHEDULED', 'IN_PROGRESS', 'AWAITING_PARTS'],
                },
              }
            : undefined,
        include: { customer: true },
        take: 20,
      });
      buckets.serviceRequests = rows;
      citations.push(
        ...rows.map((r) => ({
          type: 'ServiceRequest',
          id: r.id,
          label: `${r.requestNo} · ${r.customer?.companyName || r.status}`,
          href: `/service-requests/${r.id}`,
        })),
      );
    }

    if (this.can(user, 'finance:view') && (wantsAll || /overdue|outstanding|payment|invoice/.test(q))) {
      const tool = await this.outstandingInvoices(user);
      buckets.outstanding = (tool.data as unknown[]) || [];
      citations.push(...(tool.citations || []));
    }

    const cityNamed = this.extractCity(query);
    const total = Object.values(buckets).reduce((s, a) => s + a.length, 0);
    const navigateTo =
      citations.length === 1 && citations[0].href
        ? { href: citations[0].href, label: citations[0].label }
        : undefined;
    return {
      tool: 'nl_search',
      summary:
        total === 0
          ? cityNamed
            ? `I looked only in ${cityNamed}. Nothing in your ERP is filed under that city for this question, so I am not filling the answer with records from other cities. Ask for a company name, another city, or “all clients” if you want the full list.`
            : 'I could not match that to a live record. Tell me a city, a company name, an order number, or what you want to do, and I will answer from the data you are allowed to see. I will not invent stock, GST, or money.'
          : cityNamed
            ? `These ${total} record(s) match ${cityNamed}. I left out every other city.`
            : `I found ${total} live record(s) for that question. The names below are from your ERP, and you can open any of them.`,
      data: buckets,
      citations: citations.slice(0, 40),
      navigateTo,
    };
  }
}
