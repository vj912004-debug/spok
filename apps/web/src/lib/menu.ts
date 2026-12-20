import { DOC_TYPE_LIST, MASTERS } from '@sumesh/domain';

export type MenuItem = { label: string; href: string; perm?: string; key?: string; docType?: string };
export type MenuGroup = { key: string; label: string; icon: string; items: MenuItem[] };

const docs = (...codes: string[]): MenuItem[] =>
  codes.map((c) => {
    const d = DOC_TYPE_LIST.find((x) => x.code === c)!;
    return { label: d.label, href: d.route, perm: `${d.module}:view`, docType: c, key: c };
  });
const master = (k: string): MenuItem => ({ label: MASTERS[k]!.plural, href: MASTERS[k]!.route, perm: `${MASTERS[k]!.module}:view`, key: k });

/** Left menu, ST-ERP style: module → screens. */
export const MENU: MenuGroup[] = [
  { key: 'home', label: 'Home', icon: 'home', items: [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'My approvals', href: '/approvals' },
    { label: 'Notifications', href: '/notifications' },
    { label: 'AI assistant', href: '/assistant', perm: 'ai:view' },
  ] },
  { key: 'masters', label: 'Masters', icon: 'database', items: [master('customers'), master('vendors'), master('items'), master('warehouses'), { label: 'Terms templates', href: '/settings/terms', perm: 'settings:view' }] },
  { key: 'machines', label: 'Machines', icon: 'cog', items: [master('machines'), { label: 'Find by serial / QR', href: '/machines/find', perm: 'machines:view' }] },
  { key: 'sales', label: 'CRM & Sales', icon: 'handshake', items: [
    { label: 'Follow-ups due', href: '/crm/follow-ups', perm: 'crm:view' },
    { label: 'Lead board', href: '/crm/leads/board', perm: 'crm:view' },
    ...docs('LEAD', 'ENQ', 'QTN', 'CPO', 'SO', 'PI', 'RCPT'),
    { label: 'Import leads (IndiaMART)', href: '/crm/leads/import', perm: 'crm:create' },
  ] },
  { key: 'engineering', label: 'Engineering & MRP', icon: 'drafting', items: docs('OBOM', 'ECN', 'IND') },
  { key: 'purchase', label: 'Purchase', icon: 'cart', items: [...docs('RFQ', 'PO'), ...docs('PB', 'PDN')] },
  { key: 'stores', label: 'Stores', icon: 'warehouse', items: [...docs('GE', 'GRN', 'MIS', 'MRN', 'STR', 'GP', 'JWC'), { label: 'Stock balance & reorder', href: '/stores/stock', perm: 'stores:view' }, { label: 'ITC-04 (job work)', href: '/stores/itc04', perm: 'stores:view' }] },
  { key: 'production', label: 'Production & QC', icon: 'factory', items: docs('JC', 'RWK', 'IQC', 'FAT', 'TC') },
  { key: 'dispatch', label: 'Dispatch & Billing', icon: 'truck', items: docs('PL', 'DC', 'ICR', 'TI', 'CN', 'DN') },
  { key: 'rental', label: 'Rental', icon: 'key', items: [...docs('RQ', 'RA', 'SD', 'RDC', 'RRC', 'RIN'), { label: 'Fleet availability', href: '/rental/availability', perm: 'rental:view' }, { label: 'Rent billing', href: '/rental/billing', perm: 'rental:view' }] },
  { key: 'service', label: 'Service', icon: 'wrench', items: [...docs('ST', 'SQ', 'SVR', 'OTR', 'AMC'), { label: 'My jobs (engineer)', href: '/m/jobs', perm: 'service:view' }, { label: 'AMC visits & renewals', href: '/service/amc-due', perm: 'service:view' }] },
  { key: 'finance', label: 'Finance', icon: 'wallet', items: [...docs('PAY', 'JV', 'EXP'),
    { label: 'Trial balance & P&L', href: '/finance/trial-balance', perm: 'finance:view' },
    { label: 'Statement of account', href: '/finance/statement', perm: 'finance:view' },
    { label: 'Receivables / payables ageing', href: '/finance/ageing', perm: 'finance:view' },
    { label: 'GST returns & TDS', href: '/statutory/gst', perm: 'statutory:view' },
    { label: 'Rental fleet costing', href: '/costing/fleet', perm: 'costing:view' }] },
  { key: 'hr', label: 'HR', icon: 'users', items: [
    { label: 'Attendance', href: '/hr/attendance', perm: 'hr:view' },
    { label: 'Leave', href: '/hr/leaves' }] },
  { key: 'settings', label: 'Settings', icon: 'settings', items: [
    { label: 'Companies & years', href: '/settings/companies', perm: 'settings:view' },
    { label: 'Number series', href: '/settings/series', perm: 'settings:view' },
    { label: 'Business rules', href: '/settings/rules', perm: 'settings:view' },
    { label: 'Users & company access', href: '/settings/users', perm: 'users:view' },
    { label: 'AI settings', href: '/settings/ai', perm: 'roles:view' },
    { label: 'Data import', href: '/settings/import', perm: 'settings:view' },
  ] },
];
