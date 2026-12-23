import { DOC_TYPE_LIST, MASTERS } from '@sumesh/domain';

export type MenuItem = { label: string; href: string; perm?: string; key?: string; docType?: string };
export type MenuGroup = { key: string; label: string; icon: string; items: MenuItem[] };

const docs = (...codes: string[]): MenuItem[] =>
  codes.map((c) => {
    const d = DOC_TYPE_LIST.find((x) => x.code === c)!;
    return { label: d.label, href: d.route, perm: `${d.module}:view`, docType: c, key: c };
  });
const master = (k: string, label?: string): MenuItem => ({ label: label ?? MASTERS[k]!.plural, href: MASTERS[k]!.route, perm: `${MASTERS[k]!.module}:view`, key: k });

/** Left menu for Sumesh Petroleum ERP 360° AI. Existing screen routes stay reachable. */
export const MENU: MenuGroup[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'home', items: [
    { label: 'Executive dashboard', href: '/dashboard' },
    { label: 'Notifications', href: '/notifications' },
  ] },
  { key: 'workspace', label: 'My Workspace', icon: 'workspace', items: [
    { label: 'My workspace', href: '/workspace' },
    { label: 'Pending approvals', href: '/approvals' },
    { label: 'Saved server drafts', href: '/workspace/drafts' },
    { label: 'Offline synchronisation', href: '/sync' },
  ] },
  { key: 'crm', label: 'CRM', icon: 'handshake', items: [
    ...docs('LEAD', 'ENQ', 'TND'),
    { label: 'Lead board', href: '/crm/leads/board', perm: 'crm:view' },
    { label: 'Follow-ups due', href: '/crm/follow-ups', perm: 'crm:view' },
    { label: 'Import leads (IndiaMART)', href: '/crm/leads/import', perm: 'crm:create' },
    { label: 'Earlier lead records', href: '/history/leads', perm: 'crm:view' },
  ] },
  { key: 'sales', label: 'Sales', icon: 'sales', items: [
    ...docs('QTN', 'CPO', 'SO', 'PI'),
    { label: 'Earlier quotations', href: '/history/quotations', perm: 'sales:view' },
    { label: 'Earlier sales orders', href: '/history/sales-orders', perm: 'sales:view' },
    { label: 'Earlier proforma invoices', href: '/history/proforma', perm: 'sales:view' },
  ] },
  { key: 'purchase', label: 'Purchase', icon: 'cart', items: [
    ...docs('IND', 'RFQ', 'PO', 'PB', 'PDN'),
    master('vendors'),
    { label: 'Earlier purchase orders', href: '/history/purchase-orders', perm: 'purchase:view' },
  ] },
  { key: 'inventory', label: 'Inventory', icon: 'warehouse', items: [
    ...docs('GE', 'GRN', 'MIS', 'MRN', 'STR', 'STC', 'STA', 'SCP', 'GP', 'JWC'),
    { label: 'Stock balance & reorder', href: '/stores/stock', perm: 'stores:view' },
    { label: 'ITC-04 (job work)', href: '/stores/itc04', perm: 'stores:view' },
    master('items'),
    master('warehouses'),
  ] },
  { key: 'engineering', label: 'Engineering', icon: 'drafting', items: [
    ...docs('OBOM', 'ECN'),
  ] },
  { key: 'manufacturing', label: 'Manufacturing', icon: 'factory', items: [
    ...docs('JC', 'RWK'),
    master('machines', 'Machines and equipment'),
    { label: 'Find by serial / QR', href: '/machines/find', perm: 'machines:view' },
  ] },
  { key: 'quality', label: 'Quality', icon: 'quality', items: docs('IQC', 'FAT', 'TC', 'OTR', 'NCR', 'CAL') },
  { key: 'rental', label: 'Rental', icon: 'key', items: [
    ...docs('RQ', 'RA', 'SD', 'PDI', 'RDC', 'RUS', 'RRC', 'RIN', 'MNT'),
    { label: 'Fleet availability', href: '/rental/availability', perm: 'rental:view' },
    { label: 'Rent billing', href: '/rental/billing', perm: 'rental:view' },
    { label: 'Earlier rental agreements', href: '/history/rental-agreements', perm: 'rental:view' },
  ] },
  { key: 'services', label: 'Services', icon: 'wrench', items: [
    ...docs('ST', 'SQ', 'SVR', 'AMC'),
    { label: 'My jobs (engineer)', href: '/m/jobs', perm: 'service:view' },
    { label: 'AMC visits & renewals', href: '/service/amc-due', perm: 'service:view' },
    { label: 'Earlier service requests', href: '/history/service-requests', perm: 'service:view' },
  ] },
  { key: 'dispatch', label: 'Dispatch', icon: 'truck', items: docs('PL', 'DC', 'POD', 'ICR') },
  { key: 'accounts', label: 'Accounts', icon: 'wallet', items: [
    ...docs('TI', 'CN', 'DN', 'RCPT', 'PAY', 'JV', 'EXP'),
    { label: 'Chart of accounts & ledgers', href: '/finance/trial-balance', perm: 'finance:view' },
    { label: 'Balance sheet', href: '/finance/balance-sheet', perm: 'finance:view' },
    { label: 'Cash and bank movement', href: '/finance/cash-flow', perm: 'finance:view' },
    { label: 'Statement of account', href: '/finance/statement', perm: 'finance:view' },
    { label: 'Receivables / payables ageing', href: '/finance/ageing', perm: 'finance:view' },
    { label: 'Bank reconciliation', href: '/finance/bank-reconciliation', perm: 'finance:view' },
    { label: 'GST returns & TDS', href: '/statutory/gst', perm: 'statutory:view' },
    { label: 'Earlier invoices', href: '/history/invoices', perm: 'billing:view' },
  ] },
  { key: 'hr', label: 'HR', icon: 'users', items: [
    { label: 'Employee master', href: '/hr/employees', perm: 'hr:view' },
    { label: 'Attendance', href: '/hr/attendance', perm: 'hr:view' },
    { label: 'Leave', href: '/hr/leaves' },
  ] },
  { key: 'tasks', label: 'Tasks', icon: 'tasks', items: [
    { label: 'Task list', href: '/tasks' },
    { label: 'Employee & Worker Work', href: '/automation/tasks' },
  ] },
  { key: 'communications', label: 'Communications', icon: 'mail', items: [
    { label: 'Notifications', href: '/notifications' },
    { label: 'Communication channels', href: '/integrations' },
  ] },
  { key: 'reports', label: 'Reports', icon: 'reports', items: [
    { label: 'Trial balance & P&L', href: '/finance/trial-balance', perm: 'finance:view' },
    { label: 'Balance sheet', href: '/finance/balance-sheet', perm: 'finance:view' },
    { label: 'Cash and bank movement', href: '/finance/cash-flow', perm: 'finance:view' },
    { label: 'Receivables / payables ageing', href: '/finance/ageing', perm: 'finance:view' },
    { label: 'GST returns & TDS', href: '/statutory/gst', perm: 'statutory:view' },
    { label: 'Rental fleet costing', href: '/costing/fleet', perm: 'costing:view' },
    { label: 'Stock balance', href: '/stores/stock', perm: 'stores:view' },
  ] },
  { key: 'ai', label: 'AI Assistant', icon: 'ai', items: [
    { label: 'AI assistant', href: '/assistant', perm: 'ai:view' },
    { label: 'Company knowledge', href: '/knowledge' },
  ] },
  { key: 'office_automation', label: 'AI & Office Automation', icon: 'bot', items: [
    { label: 'AI Command Center', href: '/automation/command-center' },
    { label: 'Claude AI Assistant', href: '/assistant', perm: 'ai:view' },
    { label: 'Gmail & Email Management', href: '/automation/gmail' },
    { label: 'WhatsApp Business', href: '/automation/whatsapp' },
    { label: 'Smart Task Management', href: '/automation/tasks' },
    { label: 'Calendar & Reminders', href: '/automation/calendar' },
    { label: 'Tally ERP 9 Integration', href: '/automation/tally', perm: 'finance:view' },
    { label: 'AI Financial Assistant', href: '/automation/finance-ai', perm: 'finance:view' },
    { label: 'Shanti ERP Integration', href: '/automation/shanti', perm: 'purchase:view' },
    { label: 'AI Reports & Analytics', href: '/automation/reports' },
    { label: 'Office Knowledge Base', href: '/automation/knowledge' },
    { label: 'Office AI Chatbot', href: '/automation/chatbot' },
    { label: 'Workflow Automation', href: '/automation/workflows' },
    { label: 'AI Approval Center', href: '/automation/approvals' },
    { label: 'Integration Settings', href: '/automation/settings', perm: 'settings:view' },
    { label: 'AI Activity & Audit Logs', href: '/automation/logs', perm: 'audit:view' },
  ] },
  { key: 'integrations', label: 'Integrations', icon: 'integrations', items: [
    { label: 'Integration status', href: '/integrations' },
    { label: 'Data import & migration', href: '/settings/import', perm: 'settings:view' },
  ] },
  { key: 'administration', label: 'Administration', icon: 'admin', items: [
    { label: 'Users & company access', href: '/settings/users', perm: 'users:view' },
    { label: 'Companies & financial years', href: '/settings/companies', perm: 'settings:view' },
    { label: 'Module catalogue records', href: '/catalog', perm: 'settings:view' },
    { label: 'Audit trail', href: '/audit', perm: 'audit:view' },
    master('customers'),
  ] },
  { key: 'settings', label: 'Settings', icon: 'settings', items: [
    { label: 'Number series', href: '/settings/series', perm: 'settings:view' },
    { label: 'Business rules', href: '/settings/rules', perm: 'settings:view' },
    { label: 'Terms templates', href: '/settings/terms', perm: 'settings:view' },
    { label: 'AI settings', href: '/settings/ai', perm: 'roles:view' },
  ] },
];
