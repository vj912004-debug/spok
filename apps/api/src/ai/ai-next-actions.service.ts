import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';

export type NextActionItem = {
  id: string;
  title: string;
  reason: string;
  href: string;
  impact: string;
  source: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  confidenceLabel: string;
  entityType?: string;
  entityId?: string;
  simulated: false;
};

/** Live ERP next-best-actions — rules over Nest/Prisma data only (no invented money). */
@Injectable()
export class AiNextActionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthUser): Promise<{
    generatedAt: string;
    count: number;
    actions: NextActionItem[];
    note: string;
  }> {
    const actions: NextActionItem[] = [];
    const now = new Date();
    const in3d = new Date(now.getTime() + 3 * 86400000);

    const [
      approvals,
      overdueLeads,
      openQuotes,
      lowStock,
      openTickets,
      overdueInvoices,
      lateMos,
    ] = await Promise.all([
      this.prisma.approvalDecision.count({ where: { decision: 'PENDING' } }),
      this.prisma.lead.count({
        where: {
          status: { notIn: ['WON', 'LOST'] },
          followUpDate: { lt: now },
        },
      }),
      this.prisma.quotation.findMany({
        where: {
          status: { in: ['SENT', 'DRAFT'] },
          validUntil: { lte: in3d },
        },
        take: 8,
        orderBy: { validUntil: 'asc' },
        select: { id: true, quotationNo: true, validUntil: true, totalAmount: true },
      }),
      this.prisma.inventoryItem.findMany({
        where: { reorderLevel: { gt: 0 } },
        take: 50,
        select: {
          id: true,
          sku: true,
          name: true,
          quantityOnHand: true,
          reorderLevel: true,
        },
      }),
      this.prisma.serviceRequest.count({
        where: {
          status: {
            in: ['OPEN', 'TRIAGED', 'ASSIGNED', 'VISIT_SCHEDULED', 'IN_PROGRESS', 'AWAITING_PARTS'],
          },
        },
      }),
      this.prisma.invoice.findMany({
        where: {
          type: { not: 'PURCHASE' },
          status: { in: ['ISSUED', 'PARTIAL'] },
          dueDate: { lt: now },
        },
        take: 12,
        orderBy: { dueDate: 'asc' },
        select: {
          id: true,
          invoiceNo: true,
          dueDate: true,
          totalAmount: true,
          amountPaid: true,
        },
      }),
      this.prisma.productionOrder.count({
        where: {
          status: { in: ['PLANNED', 'IN_PROGRESS', 'QC'] },
          plannedEnd: { lt: now },
        },
      }),
    ]);

    if (approvals > 0) {
      actions.push({
        id: 'approvals-pending',
        title: `${approvals} approval(s) waiting`,
        reason: 'Pending approvals block commercial release, quotations, and purchase orders.',
        href: '/approvals',
        impact: 'Unblocks workflows',
        source: 'ApprovalDecision PENDING',
        severity: approvals > 5 ? 'critical' : 'high',
        confidence: 0.95,
        confidenceLabel: 'live-count',
        simulated: false,
      });
    }

    if (overdueLeads > 0) {
      actions.push({
        id: 'crm-followups',
        title: `${overdueLeads} overdue CRM follow-up(s)`,
        reason: 'Leads past followUpDate risk going cold.',
        href: '/pipeline',
        impact: 'Protects conversion',
        source: 'Lead.followUpDate',
        severity: overdueLeads > 10 ? 'high' : 'medium',
        confidence: 0.92,
        confidenceLabel: 'live-query',
        simulated: false,
      });
    }

    for (const q of openQuotes) {
      actions.push({
        id: `quote-${q.id}`,
        title: `Quotation ${q.quotationNo} validity ending`,
        reason: q.validUntil
          ? `validUntil ${q.validUntil.toISOString().slice(0, 10)}`
          : 'Validity window ending',
        href: `/quotations/${q.id}`,
        impact: 'Avoid expired commercial offers',
        source: 'Quotation.validUntil',
        severity: 'medium',
        confidence: 0.9,
        confidenceLabel: 'live-record',
        entityType: 'Quotation',
        entityId: q.id,
        simulated: false,
      });
    }

    const below = lowStock.filter(
      (i) => Number(i.quantityOnHand) <= Number(i.reorderLevel),
    );
    if (below.length) {
      actions.push({
        id: 'stock-reorder',
        title: `${below.length} SKU(s) at/below reorder`,
        reason: `Examples: ${below
          .slice(0, 3)
          .map((i) => i.sku || i.name)
          .join(', ')}`,
        href: '/inventory',
        impact: 'Prevents production/service stockouts',
        source: 'InventoryItem qty vs reorderLevel',
        severity: below.length > 5 ? 'high' : 'medium',
        confidence: 0.94,
        confidenceLabel: 'live-stock',
        simulated: false,
      });
    }

    if (openTickets > 0) {
      actions.push({
        id: 'service-open',
        title: `${openTickets} open service ticket(s)`,
        reason: 'Assign engineers or convert to job cards.',
        href: '/service-requests',
        impact: 'SLA compliance',
        source: 'ServiceRequest open statuses',
        severity: openTickets > 8 ? 'high' : 'medium',
        confidence: 0.9,
        confidenceLabel: 'live-count',
        simulated: false,
      });
    }

    for (const inv of overdueInvoices.slice(0, 5)) {
      const outstanding = Number(inv.totalAmount) - Number(inv.amountPaid || 0);
      actions.push({
        id: `ar-${inv.id}`,
        title: `Overdue invoice ${inv.invoiceNo}`,
        reason: `Due ${inv.dueDate?.toISOString().slice(0, 10) || '—'}; outstanding ₹${outstanding.toLocaleString('en-IN')} (posted invoice amounts — not AI-invented).`,
        href: `/invoices/${inv.id}`,
        impact: 'Cash collection',
        source: 'Invoice.dueDate + totalAmount/amountPaid',
        severity: 'high',
        confidence: 0.93,
        confidenceLabel: 'live-finance',
        entityType: 'Invoice',
        entityId: inv.id,
        simulated: false,
      });
    }

    if (lateMos > 0) {
      actions.push({
        id: 'mo-late',
        title: `${lateMos} production order(s) past planned end`,
        reason: 'In-progress/QC MOs with plannedEnd in the past.',
        href: '/production',
        impact: 'Delivery commitment risk',
        source: 'ProductionOrder.plannedEnd',
        severity: 'high',
        confidence: 0.88,
        confidenceLabel: 'live-mfg',
        simulated: false,
      });
    }

    const severityRank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
    actions.sort(
      (a, b) =>
        severityRank[a.severity] - severityRank[b.severity] || b.confidence - a.confidence,
    );

    return {
      generatedAt: now.toISOString(),
      count: actions.length,
      actions: actions.slice(0, 25),
      note: `Generated for ${user.email} from live Nest data. AI never invents GST/stock/money; verify before acting.`,
    };
  }

  /** Deterministic Demand & Cash Flow 30/60/90-day projections (Features 186, 187). */
  async forecasts() {
    const now = new Date();
    const d30 = new Date(now.getTime() + 30 * 86_400_000);
    const d60 = new Date(now.getTime() + 60 * 86_400_000);
    const d90 = new Date(now.getTime() + 90 * 86_400_000);
    const past90 = new Date(now.getTime() - 90 * 86_400_000);

    const [openInvoices, openBills, recentSoLines] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { type: { not: 'PURCHASE' }, status: { in: ['ISSUED', 'PARTIAL'] } },
        select: { dueDate: true, totalAmount: true, amountPaid: true },
      }),
      this.prisma.supplierBill.findMany({
        where: { status: { in: ['PENDING_APPROVAL', 'APPROVED'] } },
        select: { billDate: true, totalAmount: true },
      }),
      this.prisma.salesOrderLine.findMany({
        where: { salesOrder: { orderDate: { gte: past90 } } },
        select: { description: true, quantity: true },
        take: 200,
      }),
    ]);

    const bucket = (horizon: Date) => {
      let inflow = 0;
      for (const inv of openInvoices) {
        if (!inv.dueDate || inv.dueDate <= horizon) {
          inflow += Math.max(0, Number(inv.totalAmount) - Number(inv.amountPaid));
        }
      }
      const outflow = openBills
        .filter((b) => !b.billDate || b.billDate <= horizon)
        .reduce((s, b) => s + Number(b.totalAmount || 0), 0);
      return {
        expectedInflow: Math.round(inflow * 100) / 100,
        expectedOutflow: Math.round(outflow * 100) / 100,
        netCash: Math.round((inflow - outflow) * 100) / 100,
      };
    };

    const demandMap = new Map<string, number>();
    for (const l of recentSoLines) {
      const k = l.description.trim();
      demandMap.set(k, (demandMap.get(k) || 0) + Number(l.quantity || 0));
    }
    const demandForecast = [...demandMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([item, qty90d]) => ({
        item,
        last90dQty: Math.round(qty90d * 100) / 100,
        projectedNext30dQty: Math.round((qty90d / 3) * 100) / 100,
      }));

    return {
      mode: 'deterministic_projection',
      note: 'Calculated from live open AR/AP invoices and trailing 90-day sales order quantities — not guaranteed cashflow.',
      cashFlow: {
        days30: bucket(d30),
        days60: bucket(d60),
        days90: bucket(d90),
      },
      demandForecast,
    };
  }
}
