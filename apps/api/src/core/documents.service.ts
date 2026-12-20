import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DOC_TYPES, docHref } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { BusinessError } from './business-error.js';

type Tx = Prisma.TransactionClient | PrismaService;

export type DocRef = { type: string; id: string; no?: string | null };
export type ChainNode = { type: string; label: string; id: string; no: string | null; status: string | null; href: string; current: boolean };

/**
 * Document links (parent → child) and the chain strip. Every "Convert to…"
 * writes one link in the same transaction as the new document.
 */
@Injectable()
export class DocumentsService {
  constructor(private readonly prisma: PrismaService) {}

  async link(tx: Tx, parent: DocRef, child: DocRef, opts: { companyId?: string | null; userId?: string | null } = {}) {
    for (const t of [parent.type, child.type]) {
      if (!DOC_TYPES[t]) throw new BusinessError(`Unknown document type ${t}.`);
    }
    return tx.documentLink.upsert({
      where: {
        parentType_parentId_childType_childId: {
          parentType: parent.type, parentId: parent.id, childType: child.type, childId: child.id,
        },
      },
      update: {},
      create: {
        companyId: opts.companyId ?? null,
        parentType: parent.type, parentId: parent.id, parentNo: parent.no ?? null,
        childType: child.type, childId: child.id, childNo: child.no ?? null,
        createdById: opts.userId ?? null,
      },
    });
  }

  /** All documents connected to this one, up and down the chain, in chain order. */
  async chain(type: string, id: string): Promise<{ nodes: ChainNode[]; edges: { from: string; to: string }[] }> {
    const key = (t: string, i: string) => `${t}:${i}`;
    const seen = new Map<string, { type: string; id: string; no: string | null }>();
    const edges: { from: string; to: string }[] = [];
    seen.set(key(type, id), { type, id, no: null });
    let frontier = [{ type, id }];
    for (let depth = 0; depth < 12 && frontier.length; depth++) {
      const links = await this.prisma.documentLink.findMany({
        where: {
          OR: frontier.flatMap((f) => [
            { parentType: f.type, parentId: f.id },
            { childType: f.type, childId: f.id },
          ]),
        },
        take: 500,
      });
      const next: { type: string; id: string }[] = [];
      for (const l of links) {
        const p = key(l.parentType, l.parentId);
        const c = key(l.childType, l.childId);
        if (!edges.some((e) => e.from === p && e.to === c)) edges.push({ from: p, to: c });
        for (const [k, t, i, no] of [[p, l.parentType, l.parentId, l.parentNo], [c, l.childType, l.childId, l.childNo]] as const) {
          if (!seen.has(k)) {
            seen.set(k, { type: t, id: i, no });
            next.push({ type: t, id: i });
          } else if (no && !seen.get(k)!.no) seen.get(k)!.no = no;
        }
      }
      frontier = next;
    }
    const live = await this.lookup([...seen.values()]);
    // order: parents before children (topological by edges), then by registry order
    const order = Object.keys(DOC_TYPES);
    const depthOf = new Map<string, number>();
    const visit = (k: string, guard = 0): number => {
      if (depthOf.has(k)) return depthOf.get(k)!;
      if (guard > 30) return 0;
      const parents = edges.filter((e) => e.to === k).map((e) => e.from);
      const d = parents.length ? Math.max(...parents.map((p) => visit(p, guard + 1))) + 1 : 0;
      depthOf.set(k, d);
      return d;
    };
    const nodes = [...seen.entries()]
      .map(([k, n]) => {
        const info = live.get(k);
        return {
          type: n.type,
          label: DOC_TYPES[n.type]?.label ?? n.type,
          id: n.id,
          no: info?.no ?? n.no,
          status: info?.status ?? null,
          href: docHref(n.type, n.id),
          current: n.type === type && n.id === id,
          _d: visit(k),
        };
      })
      .sort((a, b) => a._d - b._d || order.indexOf(a.type) - order.indexOf(b.type))
      .map(({ _d, ...n }) => n);
    return { nodes, edges };
  }

  /** Number and status of the documents, in one query. */
  private async lookup(refs: { type: string; id: string }[]) {
    const out = new Map<string, { no: string | null; status: string | null }>();
    const rows = await this.prisma.doc.findMany({
      where: { id: { in: refs.map((r) => r.id) } },
      select: { id: true, docType: true, docNo: true, revision: true, status: true, stage: true },
    });
    for (const r of rows) {
      out.set(`${r.docType}:${r.id}`, { no: r.revision ? `${r.docNo}-R${r.revision}` : r.docNo, status: r.stage ?? r.status });
    }
    return out;
  }
}
