import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { money2 } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';

type Tx = Prisma.TransactionClient | PrismaService;

/** Event kinds on a machine's lifetime timeline. */
export const MACHINE_EVENTS = [
  'REGISTERED', 'BUILT', 'FAT', 'SOLD', 'DISPATCHED', 'INSTALLED', 'SERVICE', 'OIL_TEST',
  'RENTED_OUT', 'RETURNED', 'MAINTENANCE', 'TRANSFER', 'SOLD_USED', 'STATUS', 'NOTE',
] as const;
export type MachineEventType = (typeof MACHINE_EVENTS)[number];

export type MachineEventInput = {
  eventType: MachineEventType;
  title: string;
  detail?: string | null;
  docType?: string | null;
  docId?: string | null;
  docNo?: string | null;
  actorId?: string | null;
  occurredAt?: Date;
  amountKind?: 'REVENUE' | 'COST' | null;
  amount?: string | null;
  metadata?: Prisma.InputJsonValue;
};

/** Every module writes to the machine timeline through this one service. */
@Injectable()
export class MachineTimelineService {
  constructor(private readonly prisma: PrismaService) {}

  record(tx: Tx, machineId: string, e: MachineEventInput) {
    return tx.machineEvent.create({
      data: {
        equipmentId: machineId,
        eventType: e.eventType,
        title: e.title,
        detail: e.detail ?? null,
        entityType: e.docType ?? null,
        entityId: e.docId ?? null,
        docNo: e.docNo ?? null,
        actorId: e.actorId ?? null,
        occurredAt: e.occurredAt ?? new Date(),
        amountKind: e.amountKind ?? null,
        amount: e.amount != null ? money2(e.amount) : null,
        metadata: e.metadata,
      },
    });
  }
}
