import { DOC_TYPES } from '@sumesh/domain';

/** Permission module guarding a document type: the domain module key, e.g. "sales", "rental". */
export function permModule(docType: string): string {
  return DOC_TYPES[docType]?.module ?? 'documents';
}

export const canView = (perms: string[], roleCode: string, docType: string) =>
  roleCode === 'SUPER_ADMIN' || perms.includes(`${permModule(docType)}:view`);
