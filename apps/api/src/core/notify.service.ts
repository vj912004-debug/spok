import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

type Tx = Prisma.TransactionClient | PrismaService;

export type NotifyInput = {
  title: string;
  body: string;
  href?: string;
  module?: string;
  entityType?: string;
  entityId?: string;
  category?: string;
  priority?: 'LOW' | 'NORMAL' | 'HIGH';
};

/** In-app notifications (the bell). E-mail / WhatsApp fan-out is added by the messaging module. */
@Injectable()
export class NotifyService {
  constructor(private readonly prisma: PrismaService) {}

  async toUsers(tx: Tx, userIds: string[], n: NotifyInput) {
    const ids = [...new Set(userIds.filter(Boolean))];
    if (!ids.length) return 0;
    await tx.notification.createMany({
      data: ids.map((userId) => ({
        userId, channel: 'IN_APP' as const, title: n.title, body: n.body, href: n.href ?? null,
        module: n.module ?? null, entityType: n.entityType ?? null, entityId: n.entityId ?? null,
        category: n.category ?? 'GENERAL', priority: n.priority ?? 'NORMAL', status: 'SENT' as const, sentAt: new Date(),
      })),
    });
    return ids.length;
  }

  /** Everyone active holding one of these roles (and with access to the company, when given). */
  async toRoles(tx: Tx, roleCodes: string[], n: NotifyInput, companyId?: string) {
    const users = await tx.user.findMany({
      where: {
        status: 'ACTIVE', customerId: null, role: { code: { in: roleCodes } },
        ...(companyId ? { OR: [{ companies: { some: { companyId } } }, { role: { code: 'SUPER_ADMIN' } }] } : {}),
      },
      select: { id: true },
    });
    return this.toUsers(tx, users.map((u) => u.id), n);
  }
}
