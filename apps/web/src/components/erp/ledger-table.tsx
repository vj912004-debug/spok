'use client';

import Link from 'next/link';
import { docHref } from '@sumesh/domain';
import { Empty, dmy, inr } from './kit';
import { RTable, td, tdr } from './report';

export type Ledger = {
  account?: { code: string; name: string }; from: string; to: string; opening: string; openingSide: string; closing: string; closingSide: string;
  entries: { id: string; date: string; voucherNo: string; narration: string | null; docType: string | null; docId: string | null; docNo: string | null; debit: string; credit: string; balance: string; side: string }[];
};

export function LedgerTable({ l }: { l: Ledger }) {
  return (
    <RTable head={['Date', 'Voucher', 'Particulars', 'Debit', 'Credit', 'Balance']} right={[3, 4, 5]}
      foot={<tr><td className={td} colSpan={5}>Closing balance</td><td className={tdr}>{inr(l.closing)} {l.closingSide}</td></tr>}>
      <tr className="border-t border-[var(--border)] text-[var(--ink-muted)]"><td className={td}>{dmy(l.from)}</td><td className={td} colSpan={4}>Opening balance</td><td className={tdr}>{inr(l.opening.replace('-', ''))} {l.openingSide}</td></tr>
      {!l.entries.length ? <tr><td colSpan={6}><Empty>No entries in this period.</Empty></td></tr> : null}
      {l.entries.map((e) => (
        <tr key={e.id} className="border-t border-[var(--border)]">
          <td className={td}>{dmy(e.date)}</td>
          <td className={td}>{e.docType && e.docId ? <Link className="text-[var(--accent)] underline" href={docHref(e.docType, e.docId)}>{e.voucherNo}</Link> : e.voucherNo}</td>
          <td className={`${td} text-xs`}>{e.narration}</td>
          <td className={tdr}>{Number(e.debit) ? inr(e.debit) : ''}</td><td className={tdr}>{Number(e.credit) ? inr(e.credit) : ''}</td><td className={tdr}>{inr(e.balance)} {e.side}</td>
        </tr>
      ))}
    </RTable>
  );
}

