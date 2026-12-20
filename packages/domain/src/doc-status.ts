import { DomainError } from './errors';
/**
 * Common document status machine: Draft → Submitted → Approved → Closed, or Cancelled.
 * - submit: Draft → Submitted when an approval rule applies, otherwise straight to Approved.
 * - Posted (approved) documents are cancelled with a reason, never deleted.
 * Conversion states (partly / fully converted) are tracked separately so a
 * document can be both Approved and partly converted.
 */
export const DOC_STATUSES = ['DRAFT', 'SUBMITTED', 'APPROVED', 'CLOSED', 'CANCELLED'] as const;
export type DocStatus = (typeof DOC_STATUSES)[number];

export const STATUS_LABEL: Record<DocStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  CLOSED: 'Closed',
  CANCELLED: 'Cancelled',
};

export type DocAction = 'submit' | 'approve' | 'reject' | 'close' | 'reopen' | 'cancel';

const TRANSITIONS: Record<DocAction, { from: DocStatus[]; to: DocStatus | 'AUTO' }> = {
  submit: { from: ['DRAFT'], to: 'AUTO' },
  approve: { from: ['SUBMITTED'], to: 'APPROVED' },
  reject: { from: ['SUBMITTED'], to: 'DRAFT' },
  close: { from: ['APPROVED'], to: 'CLOSED' },
  reopen: { from: ['CLOSED'], to: 'APPROVED' },
  cancel: { from: ['DRAFT', 'SUBMITTED', 'APPROVED'], to: 'CANCELLED' },
};

export function canDo(status: string, action: DocAction): boolean {
  return TRANSITIONS[action].from.includes(status as DocStatus);
}

/** Next status, or throws a plain-language error. `needsApproval` decides what submit does. */
export function nextStatus(status: string, action: DocAction, needsApproval = false): DocStatus {
  if (!canDo(status, action)) {
    const label = STATUS_LABEL[status as DocStatus]?.toLowerCase() ?? status;
    throw new DomainError(`A document that is ${label} cannot be ${PAST[action]}.`);
  }
  const to = TRANSITIONS[action].to;
  return to === 'AUTO' ? (needsApproval ? 'SUBMITTED' : 'APPROVED') : to;
}

const PAST: Record<DocAction, string> = {
  submit: 'submitted', approve: 'approved', reject: 'rejected', close: 'closed', reopen: 'reopened', cancel: 'cancelled',
};

export const availableActions = (status: string): DocAction[] =>
  (Object.keys(TRANSITIONS) as DocAction[]).filter((a) => canDo(status, a));

export const isEditable = (status: string) => status === 'DRAFT';

/** Cancelling a posted document needs a reason, and its stock and ledger entries are reversed. */
export function cancelNeedsReversal(status: string) {
  return status === 'APPROVED';
}

export function validateCancelReason(reason: string | null | undefined): string | null {
  if (!reason || reason.trim().length < 5) return 'Give a reason for cancelling (at least 5 characters).';
  return null;
}
