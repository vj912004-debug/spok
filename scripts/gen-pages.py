#!/usr/bin/env python3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "apps/web/src/app/(app)"


def make_page(title, list_path, create_path, columns, fields, body_expr, perm_view, perm_create):
    empty = "{ " + ", ".join(f"{n}: ''" for n, _, _ in fields) + " }"
    fields_jsx = "\n".join(
        f'              <Input label="{label}" value={{form.{name}}} onChange={{(e) => setForm({{ ...form, {name}: e.target.value }})}}{" required" if req else ""} />'
        for name, label, req in fields
    )
    th = "".join(f'<th className="px-4 py-3 font-medium">{label}</th>' for label, _ in columns)
    td_parts = []
    for _, expr in columns:
        td_parts.append(f"<td className=\"px-4 py-3\">{{{expr}}}</td>")
    td = "".join(td_parts)
    return f"""'use client';

import {{ FormEvent, useCallback, useEffect, useState }} from 'react';
import {{ Plus, Search }} from 'lucide-react';
import {{ api }} from '@/lib/api';
import {{ useAuth }} from '@/lib/auth';
import {{ Button }} from '@/components/ui/button';
import {{ Input }} from '@/components/ui/input';
import {{ Badge }} from '@/components/ui/badge';

export default function Page() {{
  const {{ hasPermission }} = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({empty});

  const load = useCallback(async (q = search) => {{
    setLoading(true);
    setError('');
    try {{
      const qs = new URLSearchParams({{ page: '1', pageSize: '50', search: q }});
      const res = await api<any>(`{list_path}?${{qs.toString()}}`);
      setItems(res.items || (Array.isArray(res) ? res : []));
      setMeta(res.meta || null);
    }} catch (err) {{
      setError(err instanceof Error ? err.message : 'Failed to load');
      setItems([]);
    }} finally {{
      setLoading(false);
    }}
  }}, [search]);

  useEffect(() => {{
    void load('');
  }}, []);

  async function onCreate(e: FormEvent) {{
    e.preventDefault();
    setSaving(true);
    setError('');
    try {{
      await api('{create_path}', {{
        method: 'POST',
        body: JSON.stringify({body_expr}),
      }});
      setOpen(false);
      setForm({empty});
      await load();
    }} catch (err) {{
      setError(err instanceof Error ? err.message : 'Create failed');
    }} finally {{
      setSaving(false);
    }}
  }}

  if (!hasPermission('{perm_view}')) {{
    return <p className="text-sm text-red-700">No permission to view this module.</p>;
  }}

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]" />
          <input
            value={{search}}
            onChange={{(e) => setSearch(e.target.value)}}
            onKeyDown={{(e) => e.key === 'Enter' && void load(search)}}
            placeholder="Search…"
            className="h-10 w-full rounded-md border border-[var(--border)] bg-white pl-9 pr-3 text-sm outline-none focus:border-[var(--navy)] focus:ring-2 focus:ring-[var(--navy-soft)]"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={{() => void load(search)}}>
            Search
          </Button>
          {{hasPermission('{perm_create}') ? (
            <Button onClick={{() => setOpen(true)}}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          ) : null}}
        </div>
      </div>
      {{error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{{error}}</p> : null}}
      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-muted)]">
            <tr>{th}</tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {{loading ? (
              <tr>
                <td colSpan={{12}} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                  Loading…
                </td>
              </tr>
            ) : items.length ? (
              items.map((row: any) => (
                <tr key={{row.id}} className="hover:bg-[var(--surface)]">
                  {td}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={{12}} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                  No records
                </td>
              </tr>
            )}}
          </tbody>
        </table>
      </div>
      {{meta ? (
        <p className="text-xs text-[var(--ink-muted)]">
          Showing {{items.length}} of {{meta.total}}
        </p>
      ) : null}}
      {{open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={{onCreate}}
            className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-lg bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-semibold">{title}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{fields_jsx}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={{() => setOpen(false)}}>
                Cancel
              </Button>
              <Button type="submit" disabled={{saving}}>
                {{saving ? 'Saving…' : 'Save'}}
              </Button>
            </div>
          </form>
        </div>
      ) : null}}
    </div>
  );
}}
"""


PAGES = [
    (
        "leads/page.tsx",
        "New lead",
        "/leads",
        "/leads",
        [
            ("Code", "row.leadCode"),
            ("Company", "row.companyName"),
            ("Contact", "row.contactPerson"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Priority", "row.priority"),
        ],
        [
            ("companyName", "Company", True),
            ("contactPerson", "Contact person", True),
            ("mobile", "Mobile", True),
            ("email", "Email", False),
            ("city", "City", False),
            ("interestedProduct", "Interested product", False),
            ("expectedValue", "Expected value", False),
        ],
        "{ companyName: form.companyName, contactPerson: form.contactPerson, mobile: form.mobile, email: form.email || undefined, city: form.city || undefined, interestedProduct: form.interestedProduct || undefined, expectedValue: form.expectedValue ? Number(form.expectedValue) : undefined }",
        "leads:view",
        "leads:create",
    ),
    (
        "quotations/page.tsx",
        "New quotation",
        "/quotations",
        "/quotations",
        [
            ("No", "row.quotationNo"),
            ("Customer", "row.customer?.companyName || '—'"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Total", "`₹${Number(row.totalAmount || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("customerId", "Customer ID", True),
            ("description", "Line description", True),
            ("quantity", "Qty", True),
            ("unitPrice", "Unit price", True),
        ],
        "{ customerId: form.customerId, lines: [{ description: form.description, quantity: Number(form.quantity), unitPrice: Number(form.unitPrice) }] }",
        "quotations:view",
        "quotations:create",
    ),
    (
        "sales-orders/page.tsx",
        "New sales order",
        "/sales-orders",
        "/sales-orders",
        [
            ("Order", "row.orderNo"),
            ("Customer", "row.customer?.companyName || '—'"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Total", "`₹${Number(row.totalAmount || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("customerId", "Customer ID", True),
            ("description", "Line description", True),
            ("quantity", "Qty", True),
            ("unitPrice", "Unit price", True),
        ],
        "{ customerId: form.customerId, lines: [{ description: form.description, quantity: Number(form.quantity), unitPrice: Number(form.unitPrice) }] }",
        "sales_orders:view",
        "sales_orders:create",
    ),
    (
        "products/page.tsx",
        "New product",
        "/products",
        "/products",
        [
            ("Code", "row.productCode"),
            ("Name", "row.name"),
            ("Model", "row.modelNumber || '—'"),
            ("Price", "`₹${Number(row.sellingPrice || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("name", "Product name", True),
            ("modelNumber", "Model", False),
            ("capacity", "Capacity", False),
            ("sellingPrice", "Selling price", False),
            ("standardCost", "Standard cost", False),
        ],
        "{ name: form.name, modelNumber: form.modelNumber || undefined, capacity: form.capacity || undefined, sellingPrice: form.sellingPrice ? Number(form.sellingPrice) : undefined, standardCost: form.standardCost ? Number(form.standardCost) : undefined }",
        "products:view",
        "products:create",
    ),
    (
        "bom/page.tsx",
        "New BOM",
        "/boms",
        "/boms",
        [
            ("BOM", "row.bomNo"),
            ("Product", "row.product?.name || '—'"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Cost", "`₹${Number(row.totalCost || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("productId", "Product ID", True),
            ("description", "Component", True),
            ("quantity", "Qty", True),
            ("unitCost", "Unit cost", True),
        ],
        "{ productId: form.productId, components: [{ description: form.description, quantity: Number(form.quantity), unitCost: Number(form.unitCost) }] }",
        "bom:view",
        "bom:create",
    ),
    (
        "purchase/page.tsx",
        "New purchase order",
        "/purchase/orders",
        "/purchase/orders",
        [
            ("PO", "row.poNo"),
            ("Vendor", "row.vendor?.companyName || '—'"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Total", "`₹${Number(row.totalAmount || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("vendorId", "Vendor ID", True),
            ("description", "Line description", True),
            ("quantity", "Qty", True),
            ("unitPrice", "Unit price", True),
        ],
        "{ vendorId: form.vendorId, lines: [{ description: form.description, quantity: Number(form.quantity), unitPrice: Number(form.unitPrice) }] }",
        "purchase:view",
        "purchase:create",
    ),
    (
        "inventory/page.tsx",
        "New stock item",
        "/inventory/items",
        "/inventory/items",
        [
            ("SKU", "row.sku"),
            ("Name", "row.name"),
            ("Warehouse", "row.warehouse?.name || '—'"),
            ("Qty", "row.quantityOnHand"),
            ("Reorder", "row.reorderLevel"),
        ],
        [
            ("name", "Item name", True),
            ("warehouseId", "Warehouse ID", True),
            ("quantityOnHand", "Opening qty", False),
            ("reorderLevel", "Reorder level", False),
            ("unitCost", "Unit cost", False),
        ],
        "{ name: form.name, warehouseId: form.warehouseId, quantityOnHand: form.quantityOnHand ? Number(form.quantityOnHand) : 0, reorderLevel: form.reorderLevel ? Number(form.reorderLevel) : 0, unitCost: form.unitCost ? Number(form.unitCost) : 0 }",
        "inventory:view",
        "inventory:create",
    ),
    (
        "production/page.tsx",
        "New production order",
        "/production/orders",
        "/production/orders",
        [
            ("MO", "row.productionNo"),
            ("Product", "row.product?.name || '—'"),
            ("Qty", "row.quantity"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Stages", "row.workOrders?.length || 0"),
        ],
        [
            ("productId", "Product ID", True),
            ("quantity", "Quantity", True),
            ("notes", "Notes", False),
        ],
        "{ productId: form.productId, quantity: Number(form.quantity), notes: form.notes || undefined }",
        "production:view",
        "production:create",
    ),
    (
        "quality/page.tsx",
        "New inspection",
        "/quality/inspections",
        "/quality/inspections",
        [
            ("No", "row.inspectionNo"),
            ("Type", "row.type"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Notes", "row.resultNotes || '—'"),
        ],
        [
            ("productionOrderId", "Production order ID", False),
            ("resultNotes", "Notes", False),
        ],
        "{ productionOrderId: form.productionOrderId || undefined, resultNotes: form.resultNotes || undefined, type: 'FINAL' }",
        "quality:view",
        "quality:create",
    ),
    (
        "equipment/page.tsx",
        "New equipment",
        "/equipment",
        "/equipment",
        [
            ("Code", "row.equipmentCode"),
            ("Name", "row.name"),
            ("Serial", "row.serialNumber || '—'"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Monthly", "`₹${Number(row.monthlyRate || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("name", "Equipment name", True),
            ("model", "Model", False),
            ("serialNumber", "Serial no", False),
            ("dailyRate", "Daily rate", False),
            ("monthlyRate", "Monthly rate", False),
        ],
        "{ name: form.name, model: form.model || undefined, serialNumber: form.serialNumber || undefined, dailyRate: form.dailyRate ? Number(form.dailyRate) : 0, monthlyRate: form.monthlyRate ? Number(form.monthlyRate) : 0 }",
        "rental:view",
        "rental:create",
    ),
    (
        "rentals/page.tsx",
        "New rental booking",
        "/rentals",
        "/rentals",
        [
            ("Booking", "row.bookingNo"),
            ("Customer", "row.customer?.companyName || '—'"),
            ("Equipment", "row.equipment?.name || '—'"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Total", "`₹${Number(row.totalAmount || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("customerId", "Customer ID", True),
            ("equipmentId", "Equipment ID", True),
            ("startDate", "Start YYYY-MM-DD", True),
            ("endDate", "End YYYY-MM-DD", True),
        ],
        "{ customerId: form.customerId, equipmentId: form.equipmentId, startDate: form.startDate, endDate: form.endDate, billingCycle: 'MONTHLY' }",
        "rental:view",
        "rental:create",
    ),
    (
        "service-requests/page.tsx",
        "New service request",
        "/services/requests",
        "/services/requests",
        [
            ("Request", "row.requestNo"),
            ("Customer", "row.customer?.companyName || '—'"),
            ("Type", "row.serviceType"),
            ("Status", "<Badge>{row.status}</Badge>"),
        ],
        [
            ("customerId", "Customer ID", True),
            ("description", "Complaint / work", True),
            ("siteLocation", "Site", False),
            ("equipmentName", "Equipment", False),
        ],
        "{ customerId: form.customerId, description: form.description, siteLocation: form.siteLocation || undefined, equipmentName: form.equipmentName || undefined, serviceType: 'BREAKDOWN' }",
        "service:view",
        "service:create",
    ),
    (
        "job-cards/page.tsx",
        "New job card",
        "/services/job-cards",
        "/services/job-cards",
        [
            ("Job card", "row.jobCardNo"),
            ("Request", "row.serviceRequest?.requestNo || '—'"),
            ("Customer", "row.serviceRequest?.customer?.companyName || '—'"),
            ("Status", "<Badge>{row.status}</Badge>"),
        ],
        [
            ("serviceRequestId", "Service request ID", True),
            ("plannedVisitDate", "Planned visit ISO", False),
        ],
        "{ serviceRequestId: form.serviceRequestId, plannedVisitDate: form.plannedVisitDate || undefined }",
        "service:view",
        "service:create",
    ),
    (
        "amc/page.tsx",
        "New AMC",
        "/services/amc",
        "/services/amc",
        [
            ("Contract", "row.contractNo"),
            ("Customer", "row.customer?.companyName || '—'"),
            ("Title", "row.title"),
            ("Value", "`₹${Number(row.contractValue || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("customerId", "Customer ID", True),
            ("title", "Title", True),
            ("startDate", "Start YYYY-MM-DD", True),
            ("endDate", "End YYYY-MM-DD", True),
            ("contractValue", "Value", False),
        ],
        "{ customerId: form.customerId, title: form.title, startDate: form.startDate, endDate: form.endDate, contractValue: form.contractValue ? Number(form.contractValue) : 0 }",
        "service:view",
        "service:create",
    ),
    (
        "invoices/page.tsx",
        "New invoice",
        "/finance/invoices",
        "/finance/invoices",
        [
            ("Invoice", "row.invoiceNo"),
            ("Customer", "row.customer?.companyName || '—'"),
            ("Type", "row.type"),
            ("Status", "<Badge>{row.status}</Badge>"),
            ("Total", "`₹${Number(row.totalAmount || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("customerId", "Customer ID", True),
            ("description", "Line description", True),
            ("quantity", "Qty", True),
            ("unitPrice", "Unit price", True),
        ],
        "{ customerId: form.customerId, type: 'SALES', lines: [{ description: form.description, quantity: Number(form.quantity), unitPrice: Number(form.unitPrice) }] }",
        "finance:view",
        "finance:create",
    ),
    (
        "payments/page.tsx",
        "New payment",
        "/finance/payments",
        "/finance/payments",
        [
            ("Payment", "row.paymentNo"),
            ("Direction", "row.direction"),
            ("Amount", "`₹${Number(row.amount || 0).toLocaleString('en-IN')}`"),
            ("Method", "row.method"),
        ],
        [
            ("customerId", "Customer ID", False),
            ("invoiceId", "Invoice ID", False),
            ("amount", "Amount", True),
            ("reference", "Reference", False),
        ],
        "{ customerId: form.customerId || undefined, invoiceId: form.invoiceId || undefined, amount: Number(form.amount), reference: form.reference || undefined, direction: 'RECEIPT' }",
        "finance:view",
        "finance:create",
    ),
    (
        "expenses/page.tsx",
        "New expense",
        "/finance/expenses",
        "/finance/expenses",
        [
            ("No", "row.expenseNo"),
            ("Category", "row.category"),
            ("Cost centre", "row.costCentre || '—'"),
            ("Amount", "`₹${Number(row.amount || 0).toLocaleString('en-IN')}`"),
        ],
        [
            ("category", "Category", True),
            ("costCentre", "Cost centre", False),
            ("amount", "Amount", True),
            ("description", "Description", False),
        ],
        "{ category: form.category, costCentre: form.costCentre || undefined, amount: Number(form.amount), description: form.description || undefined }",
        "finance:view",
        "finance:create",
    ),
]


def main():
    for rel, title, list_path, create_path, cols, fields, body, pv, pc in PAGES:
        # Fix money columns that used template literals incorrectly
        fixed_cols = []
        for label, expr in cols:
            if expr.startswith("`₹"):
                fixed_cols.append(
                    (
                        label,
                        "Number(row.totalAmount || row.amount || row.contractValue || row.sellingPrice || row.monthlyRate || row.totalCost || 0).toLocaleString('en-IN')",
                    )
                )
            else:
                fixed_cols.append((label, expr))
        content = make_page(title, list_path, create_path, fixed_cols, fields, body, pv, pc)
        # Prefix currency cells
        content = content.replace(
            ">{{Number(row.totalAmount || row.amount || row.contractValue || row.sellingPrice || row.monthlyRate || row.totalCost || 0).toLocaleString('en-IN')}}<",
            ">₹{{Number(row.totalAmount || row.amount || row.contractValue || row.sellingPrice || row.monthlyRate || row.totalCost || 0).toLocaleString('en-IN')}}<",
        )
        out = ROOT / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(content)
        print("wrote", out.relative_to(ROOT.parents[3] if False else out.parents[5]))


if __name__ == "__main__":
    for rel, title, list_path, create_path, cols, fields, body, pv, pc in PAGES:
        fixed_cols = []
        for label, expr in cols:
            if "toLocaleString" in expr and expr.startswith("`"):
                # extract field heuristically
                fixed_cols.append((label, expr.strip("`")))
            else:
                fixed_cols.append((label, expr))
        # For money template strings like `₹${Number(...)}` convert to JSX expression
        normalized = []
        for label, expr in fixed_cols:
            if expr.startswith("`₹${") and expr.endswith("}`"):
                inner = expr[4:-2]
                normalized.append((label, inner))
            else:
                normalized.append((label, expr))
        content = make_page(title, list_path, create_path, normalized, fields, body, pv, pc)
        # Add ₹ prefix for locale money cells
        content = content.replace(
            ">{Number(",
            ">₹{Number(",
        )
        out = ROOT / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(content)
        print("wrote", rel)


main()
