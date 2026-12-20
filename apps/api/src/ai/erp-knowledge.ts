/** Compact Sumesh Petroleum ERP product knowledge for free-form AI answers. */
export const SUMESH_ERP_KNOWLEDGE = `
Sumesh Petroleum Pvt. Ltd. (Vadodara, Gujarat, India) industrial ERP/CRM.
Verticals: Manufacturing, Service, Rental.

Main menus / paths (use these exact English names):
- Workspace /home, Priorities /priorities, Approvals /approvals, Executive /executive
- Customers /customers, Leads /leads, Quotations /quotations, Sales Orders /sales-orders
- Purchase /purchase, Production /production, Quality /quality, Dispatch /dispatch, Challans /challans
- Equipment /equipment, Rentals /rentals, Service Requests /service-requests, Job Cards /job-cards
- Invoices /invoices, Accounting /accounting, Gate /gate, Help /help, AI Settings /settings/ai
- Global search: ⌘K / Ctrl+K. AI assistant: sparkles button (mic + chat).

Typical flows:
- Lead → Customer and/or Quotation → approve → Sales Order → MO / Invoice / Challan / Service / Rental
- PR → RFQ → Vendor quote → PO → GRN → QC
- Service ticket → Job card → report / service invoice
- Rental quote → contract → reserve → dispatch challan → return → settle
- Invoice → payment allocation

India: amounts in ₹; GSTIN on customers; CGST/SGST/IGST on documents; e-invoice/e-way fields on invoices.
AI assists only: never invent ₹/GST/stock/document numbers; never approve, create PO, post stock, or send messages alone.
How-to stays in chat until user says “open …” or taps Open. Insights/list requests use live Nest/Prisma data.
`;
