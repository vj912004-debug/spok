/**
 * Master data screens (customers, vendors, items, machines, warehouses, terms).
 * One definition drives the web form, the list columns, Excel import/export
 * and server-side validation.
 */
import { validateGstin } from './gstin';

export type MasterFieldKind =
  | 'text' | 'textarea' | 'int' | 'money' | 'qty' | 'pct' | 'bool' | 'date' | 'select'
  | 'gstin' | 'pan' | 'pincode' | 'state' | 'phone' | 'email' | 'customer' | 'product' | 'warehouse' | 'category' | 'user';

export type MasterField = {
  key: string;
  label: string;
  kind: MasterFieldKind;
  required?: boolean;
  max?: number;
  options?: { value: string; label: string }[];
  /** shown as a list column */
  list?: boolean;
  /** form section */
  group?: string;
  /** read-only (system generated) */
  readOnly?: boolean;
  help?: string;
};

export type MasterDef = {
  key: string;
  label: string;
  plural: string;
  /** permission module */
  module: string;
  /** field holding the human code, generated if empty */
  codeField: string;
  nameField: string;
  /** NumberSeries document type for the code */
  series: string;
  route: string;
  fields: MasterField[];
  /** fields free-text search looks in */
  search: string[];
};

const o = (...v: (string | [string, string])[]) =>
  v.map((x) => (Array.isArray(x) ? { value: x[0], label: x[1] } : { value: x, label: x.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()) }));

export const PAYMENT_TERMS = o('IMMEDIATE', ['NET_7', '7 days'], ['NET_15', '15 days'], ['NET_30', '30 days'], ['NET_45', '45 days'], ['NET_60', '60 days'], ['ADVANCE_50', '50% advance'], 'CUSTOM');
export const CUSTOMER_CATEGORIES = o(['OEM', 'OEM'], ['END_USER', 'End user'], 'DEALER', 'GOVERNMENT', ['EPC', 'EPC contractor'], 'OTHER');
export const CUSTOMER_TYPES = o('UTILITY', 'INDUSTRIAL', 'TRANSFORMER_OEM', 'CONTRACTOR', 'GOVERNMENT', 'OTHER');
export const MACHINE_STATUSES = o('AVAILABLE', 'RESERVED', 'RENTED', 'DISPATCHED', ['AT_CUSTOMER_SITE', 'At customer site'], 'UNDER_MAINTENANCE', 'UNDER_SERVICE', 'RETURNED', 'DAMAGED', ['SOLD_INSTALLED', 'Sold / installed'], 'RETIRED');
export const MACHINE_OWNERSHIP = o(['SOLD', 'Sold to customer'], ['RENTAL_FLEET', 'Company rental fleet'], ['STOCK', 'Finished stock'], ['CUSTOMER_OWNED', 'Customer owned (third-party make)']);
export const WAREHOUSE_KINDS = o(['MAIN', 'Main store'], ['RAW', 'Raw material'], ['WIP', 'Work in progress'], ['FG', 'Finished goods'], ['RENTAL_YARD', 'Rental yard'], ['REJECTION', 'Rejection'], ['JOBWORK', 'At job-worker'], ['VAN', 'Engineer van'], ['SCRAP', 'Scrap']);
export const ITEM_TYPES = o(['RAW', 'Raw material'], ['COMPONENT', 'Bought-out component'], ['SUB_ASSEMBLY', 'Sub-assembly'], ['FINISHED', 'Finished machine'], ['SPARE', 'Spare part'], ['CONSUMABLE', 'Consumable'], ['SERVICE', 'Service (no stock)'], ['RENT', 'Rent charge (no stock)']);
export const UOMS = o('NOS', 'SET', 'KG', 'LTR', 'MTR', 'SQM', 'HRS', 'DAYS', 'MONTH', 'LOT', 'JOB');

export const MASTERS: Record<string, MasterDef> = {
  customers: {
    key: 'customers', label: 'Customer', plural: 'Customers', module: 'customers', codeField: 'customerCode', nameField: 'companyName',
    series: 'CUSTOMER', route: '/masters/customers', search: ['customerCode', 'companyName', 'tradeName', 'gstin', 'phone', 'email', 'billingCity'],
    fields: [
      { key: 'customerCode', label: 'Code', kind: 'text', list: true, readOnly: true, group: 'General' },
      { key: 'companyName', label: 'Name', kind: 'text', required: true, max: 200, list: true, group: 'General' },
      { key: 'tradeName', label: 'Trade name', kind: 'text', max: 200, group: 'General' },
      { key: 'customerType', label: 'Type', kind: 'select', options: CUSTOMER_TYPES, group: 'General' },
      { key: 'category', label: 'Category', kind: 'select', options: CUSTOMER_CATEGORIES, list: true, group: 'General' },
      { key: 'industry', label: 'Industry', kind: 'text', max: 100, group: 'General' },
      { key: 'gstin', label: 'GSTIN', kind: 'gstin', list: true, group: 'Tax', help: 'State and PAN are filled from the GSTIN.' },
      { key: 'pan', label: 'PAN', kind: 'pan', group: 'Tax' },
      { key: 'billingAddress', label: 'Billing address', kind: 'textarea', max: 500, group: 'Billing address' },
      { key: 'billingCity', label: 'City', kind: 'text', max: 80, list: true, group: 'Billing address' },
      { key: 'billingState', label: 'State', kind: 'state', group: 'Billing address' },
      { key: 'billingPincode', label: 'PIN code', kind: 'pincode', group: 'Billing address' },
      { key: 'shippingAddress', label: 'Shipping address', kind: 'textarea', max: 500, group: 'Shipping address' },
      { key: 'shippingCity', label: 'City', kind: 'text', max: 80, group: 'Shipping address' },
      { key: 'shippingState', label: 'State', kind: 'state', group: 'Shipping address' },
      { key: 'shippingPincode', label: 'PIN code', kind: 'pincode', group: 'Shipping address' },
      { key: 'phone', label: 'Phone', kind: 'phone', list: true, group: 'Contact' },
      { key: 'email', label: 'Email', kind: 'email', group: 'Contact' },
      { key: 'website', label: 'Website', kind: 'text', max: 200, group: 'Contact' },
      { key: 'paymentTerms', label: 'Payment terms', kind: 'select', options: PAYMENT_TERMS, group: 'Credit' },
      { key: 'creditDays', label: 'Credit days', kind: 'int', group: 'Credit' },
      { key: 'creditLimit', label: 'Credit limit (₹)', kind: 'money', list: true, group: 'Credit', help: '0 = no limit' },
      { key: 'accountManagerId', label: 'Account manager', kind: 'user', group: 'Credit' },
      { key: 'notes', label: 'Notes', kind: 'textarea', max: 2000, group: 'Other' },
      { key: 'isActive', label: 'Active', kind: 'bool', group: 'Other' },
    ],
  },
  vendors: {
    key: 'vendors', label: 'Vendor', plural: 'Vendors', module: 'vendors', codeField: 'vendorCode', nameField: 'companyName',
    series: 'VENDOR', route: '/masters/vendors', search: ['vendorCode', 'companyName', 'gstin', 'phone', 'city', 'materialsSupplied'],
    fields: [
      { key: 'vendorCode', label: 'Code', kind: 'text', list: true, readOnly: true, group: 'General' },
      { key: 'companyName', label: 'Name', kind: 'text', required: true, max: 200, list: true, group: 'General' },
      { key: 'gstin', label: 'GSTIN', kind: 'gstin', list: true, group: 'General' },
      { key: 'materialsSupplied', label: 'Supplies', kind: 'text', max: 300, list: true, group: 'General', help: 'Used for best-vendor suggestions' },
      { key: 'contactPerson', label: 'Contact person', kind: 'text', max: 120, group: 'Contact' },
      { key: 'phone', label: 'Phone', kind: 'phone', list: true, group: 'Contact' },
      { key: 'mobile', label: 'Mobile', kind: 'phone', group: 'Contact' },
      { key: 'email', label: 'Email', kind: 'email', group: 'Contact' },
      { key: 'address', label: 'Address', kind: 'textarea', max: 500, group: 'Address' },
      { key: 'city', label: 'City', kind: 'text', max: 80, list: true, group: 'Address' },
      { key: 'state', label: 'State', kind: 'state', group: 'Address' },
      { key: 'pincode', label: 'PIN code', kind: 'pincode', group: 'Address' },
      { key: 'paymentTerms', label: 'Payment terms', kind: 'select', options: PAYMENT_TERMS, group: 'Bank & terms' },
      { key: 'bankName', label: 'Bank', kind: 'text', max: 120, group: 'Bank & terms' },
      { key: 'bankAccountNo', label: 'Account no.', kind: 'text', max: 40, group: 'Bank & terms' },
      { key: 'bankIfsc', label: 'IFSC', kind: 'text', max: 11, group: 'Bank & terms' },
      { key: 'notes', label: 'Notes', kind: 'textarea', max: 2000, group: 'Other' },
      { key: 'isActive', label: 'Active', kind: 'bool', group: 'Other' },
    ],
  },
  items: {
    key: 'items', label: 'Item', plural: 'Items', module: 'products', codeField: 'productCode', nameField: 'name',
    series: 'PRODUCT', route: '/masters/items', search: ['productCode', 'name', 'sku', 'hsnCode', 'modelNumber', 'drawingNumber'],
    fields: [
      { key: 'productCode', label: 'Code', kind: 'text', list: true, readOnly: true, group: 'General' },
      { key: 'name', label: 'Name', kind: 'text', required: true, max: 200, list: true, group: 'General' },
      { key: 'productType', label: 'Item type', kind: 'select', options: ITEM_TYPES, list: true, required: true, group: 'General' },
      { key: 'categoryId', label: 'Category', kind: 'category', group: 'General' },
      { key: 'uom', label: 'UOM', kind: 'select', options: UOMS, required: true, list: true, group: 'General' },
      { key: 'description', label: 'Description', kind: 'textarea', max: 2000, group: 'General' },
      { key: 'hsnCode', label: 'HSN / SAC', kind: 'text', max: 8, list: true, group: 'Tax', help: '4–8 digits' },
      { key: 'gstRate', label: 'GST %', kind: 'pct', group: 'Tax' },
      { key: 'modelNumber', label: 'Model', kind: 'text', max: 80, group: 'Engineering' },
      { key: 'capacity', label: 'Capacity', kind: 'text', max: 40, group: 'Engineering' },
      { key: 'capacityUnit', label: 'Capacity unit', kind: 'text', max: 20, group: 'Engineering' },
      { key: 'drawingNumber', label: 'Drawing no.', kind: 'text', max: 60, group: 'Engineering' },
      { key: 'drawingRevision', label: 'Drawing rev.', kind: 'text', max: 10, group: 'Engineering' },
      { key: 'warrantyMonths', label: 'Warranty (months)', kind: 'int', group: 'Engineering' },
      { key: 'trackSerial', label: 'Serial tracked', kind: 'bool', group: 'Engineering' },
      { key: 'qcRequired', label: 'Incoming QC required', kind: 'bool', group: 'Engineering' },
      { key: 'standardCost', label: 'Standard cost', kind: 'money', group: 'Pricing' },
      { key: 'purchaseCost', label: 'Last purchase cost', kind: 'money', group: 'Pricing' },
      { key: 'sellingPrice', label: 'Selling price', kind: 'money', list: true, group: 'Pricing' },
      { key: 'minSellingPrice', label: 'Minimum selling price', kind: 'money', group: 'Pricing' },
      { key: 'defaultWarehouseId', label: 'Default store', kind: 'warehouse', group: 'Stock' },
      { key: 'reorderLevel', label: 'Reorder level', kind: 'qty', group: 'Stock' },
      { key: 'reorderQty', label: 'Reorder qty', kind: 'qty', group: 'Stock' },
      { key: 'minStock', label: 'Minimum stock', kind: 'qty', group: 'Stock' },
      { key: 'leadTimeDays', label: 'Lead time (days)', kind: 'int', group: 'Stock' },
      { key: 'isActive', label: 'Active', kind: 'bool', group: 'Other' },
    ],
  },
  machines: {
    key: 'machines', label: 'Machine', plural: 'Machines', module: 'machines', codeField: 'equipmentCode', nameField: 'name',
    series: 'EQUIPMENT', route: '/machines', search: ['equipmentCode', 'serialNumber', 'name', 'model', 'currentSiteName', 'currentLocation'],
    fields: [
      { key: 'equipmentCode', label: 'Code', kind: 'text', readOnly: true, group: 'Identity' },
      { key: 'serialNumber', label: 'Serial no.', kind: 'text', required: true, max: 60, list: true, group: 'Identity', help: 'Unique; printed on the name plate' },
      { key: 'name', label: 'Description', kind: 'text', required: true, max: 200, list: true, group: 'Identity' },
      { key: 'productId', label: 'Model (item)', kind: 'product', group: 'Identity' },
      { key: 'model', label: 'Model name', kind: 'text', max: 80, list: true, group: 'Identity' },
      { key: 'category', label: 'Machine type', kind: 'text', max: 80, group: 'Identity', help: 'e.g. Transformer oil filtration, Vacuum dryer' },
      { key: 'capacityLph', label: 'Capacity (LPH)', kind: 'int', list: true, group: 'Identity' },
      { key: 'yearOfMfg', label: 'Year of manufacture', kind: 'int', group: 'Identity' },
      { key: 'manufacturer', label: 'Make', kind: 'text', max: 80, group: 'Identity' },
      { key: 'ownershipType', label: 'Ownership', kind: 'select', options: MACHINE_OWNERSHIP, list: true, required: true, group: 'Status' },
      { key: 'status', label: 'Status', kind: 'select', options: MACHINE_STATUSES, list: true, group: 'Status' },
      { key: 'currentCustomerId', label: 'Customer', kind: 'customer', group: 'Status' },
      { key: 'currentSiteName', label: 'Site', kind: 'text', max: 200, list: true, group: 'Status' },
      { key: 'warehouseId', label: 'Store / yard', kind: 'warehouse', group: 'Status' },
      { key: 'installedAt', label: 'Installed on', kind: 'date', group: 'Warranty' },
      { key: 'warrantyStart', label: 'Warranty from', kind: 'date', group: 'Warranty' },
      { key: 'warrantyEnd', label: 'Warranty to', kind: 'date', list: true, group: 'Warranty' },
      { key: 'warrantyMonths', label: 'Warranty (months)', kind: 'int', group: 'Warranty' },
      { key: 'hourMeter', label: 'Hour meter', kind: 'qty', group: 'Rental' },
      { key: 'monthlyRate', label: 'Monthly rent (₹)', kind: 'money', group: 'Rental' },
      { key: 'dailyRate', label: 'Daily rent (₹)', kind: 'money', group: 'Rental' },
      { key: 'securityDeposit', label: 'Security deposit (₹)', kind: 'money', group: 'Rental' },
      { key: 'originalCost', label: 'Cost (₹)', kind: 'money', group: 'Rental' },
      { key: 'notes', label: 'Notes', kind: 'textarea', max: 2000, group: 'Other' },
    ],
  },
  warehouses: {
    key: 'warehouses', label: 'Store', plural: 'Stores & yards', module: 'inventory', codeField: 'code', nameField: 'name',
    series: 'WAREHOUSE', route: '/masters/warehouses', search: ['code', 'name', 'location'],
    fields: [
      { key: 'code', label: 'Code', kind: 'text', list: true, readOnly: true },
      { key: 'name', label: 'Name', kind: 'text', required: true, max: 120, list: true },
      { key: 'kind', label: 'Kind', kind: 'select', options: WAREHOUSE_KINDS, required: true, list: true },
      { key: 'location', label: 'Location', kind: 'text', max: 200, list: true },
      { key: 'vanEngineerId', label: 'Van engineer', kind: 'user', help: 'Only for engineer van stock' },
      { key: 'isActive', label: 'Active', kind: 'bool' },
    ],
  },
};

export type FieldErrors = Record<string, string>;

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const PIN_RE = /^[1-9][0-9]{5}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+0-9][0-9 \-()]{6,19}$/;
const NUM_RE = /^-?\d+(\.\d+)?$/;

/**
 * Validates and normalises a master record. Unknown keys and read-only fields
 * are dropped. Returns clean data typed for Prisma (numbers as strings for
 * decimals, ints as numbers, dates as Date, empty strings as null).
 */
export function cleanMaster(def: MasterDef, input: Record<string, unknown>, partial = false): { data: Record<string, unknown>; errors: FieldErrors } {
  const data: Record<string, unknown> = {};
  const errors: FieldErrors = {};
  for (const f of def.fields) {
    if (f.readOnly) continue;
    if (!(f.key in input)) {
      if (!partial && f.required) errors[f.key] = `${f.label} is required.`;
      continue;
    }
    let v = input[f.key];
    if (typeof v === 'string') v = v.trim();
    if (v === '' || v === undefined) v = null;
    if (v === null) {
      if (f.required) errors[f.key] = `${f.label} is required.`;
      else if (f.kind !== 'bool') data[f.key] = ['money', 'qty', 'pct'].includes(f.kind) ? '0' : null;
      continue;
    }
    const s = String(v);
    switch (f.kind) {
      case 'int':
        if (!/^-?\d+$/.test(s)) errors[f.key] = `${f.label} must be a whole number.`;
        else data[f.key] = Number(s);
        break;
      case 'money': case 'qty': case 'pct':
        if (!NUM_RE.test(s.replace(/,/g, ''))) errors[f.key] = `${f.label} must be a number.`;
        else if (Number(s.replace(/,/g, '')) < 0) errors[f.key] = `${f.label} cannot be negative.`;
        else if (f.kind === 'pct' && Number(s) > 100) errors[f.key] = `${f.label} cannot exceed 100.`;
        else data[f.key] = s.replace(/,/g, '');
        break;
      case 'bool':
        data[f.key] = v === true || s === 'true' || s === '1' || s.toLowerCase() === 'yes';
        break;
      case 'date': {
        const d = /^\d{2}-\d{2}-\d{4}$/.test(s) ? new Date(`${s.slice(6)}-${s.slice(3, 5)}-${s.slice(0, 2)}T00:00:00Z`) : new Date(s.length === 10 ? `${s}T00:00:00Z` : s);
        if (Number.isNaN(d.getTime())) errors[f.key] = `${f.label} is not a valid date.`;
        else data[f.key] = d;
        break;
      }
      case 'select':
        if (!f.options?.some((x) => x.value === s)) errors[f.key] = `${f.label}: choose one of the listed values.`;
        else data[f.key] = s;
        break;
      case 'gstin': {
        const g = s.toUpperCase();
        const r = validateGstin(g);
        if (!r.valid) errors[f.key] = r.error ?? 'Invalid GSTIN.';
        else data[f.key] = g;
        break;
      }
      case 'pan':
        if (!PAN_RE.test(s.toUpperCase())) errors[f.key] = 'PAN must look like ABCDE1234F.';
        else data[f.key] = s.toUpperCase();
        break;
      case 'pincode':
        if (!PIN_RE.test(s)) errors[f.key] = 'PIN code must be 6 digits.';
        else data[f.key] = s;
        break;
      case 'email':
        if (!EMAIL_RE.test(s)) errors[f.key] = 'Enter a valid email address.';
        else data[f.key] = s.toLowerCase();
        break;
      case 'phone':
        if (!PHONE_RE.test(s)) errors[f.key] = 'Enter a valid phone number.';
        else data[f.key] = s;
        break;
      default:
        if (f.max && s.length > f.max) errors[f.key] = `${f.label} is too long (max ${f.max}).`;
        else data[f.key] = s;
    }
  }
  if (def.key === 'items' && typeof data.hsnCode === 'string' && !/^\d{4,8}$/.test(data.hsnCode)) errors.hsnCode = 'HSN / SAC must be 4–8 digits.';
  return { data, errors };
}
