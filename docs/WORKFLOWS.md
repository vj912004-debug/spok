# Workflows

Workflows implemented through the document engine and its conversions. Conversion links are stored in `DocumentLink`, and the document screen shows the chain.

## Master commercial flow

Lead → Enquiry → Quotation → Customer PO → Sales Order → Proforma Invoice → Advance receipt → execution → Tax Invoice → Receipt → allocation.

The proforma invoice does not post revenue. Advances are adjusted against the tax invoice when it is approved.

## Manufacturing

Sales Order → Order BOM → MRP shortages → Purchase Indent → RFQ → vendor comparison → Purchase Order → Gate Entry → GRN → Incoming QC → Purchase Bill → Payment.

Sales Order → Job Card → material issue → production stages → completion into finished goods → FAT → Test Certificate → Packing List → Delivery Challan → Tax Invoice → Installation & Commissioning.

A failed FAT can lead to a rework note and a new FAT.

## Rental

Rental Quotation → Rental Agreement → reservation on approval → Security Deposit → Returnable Delivery Challan → rent invoices by period → Return Challan → Return Inspection → damage invoice where applicable → deposit refund or adjustment.

Overlapping bookings of the same machine are refused. A billing period is invoiced once.

## Service

Service Quotation → Service Ticket → engineer assignment → Service Visit Report → Oil Test Report → Service Invoice.

AMC Contract → planned visits as tickets and instalment invoices.

Chargeable service invoices for machines under warranty or AMC require approval.

## Purchase and payables

Purchase Bill → three-way match against PO and GRN → approval when mismatched → Payment with allocation. Purchase debit notes reduce bill balances.

## Accounting

Approved tax invoices, credit notes, debit notes, receipts, purchase bills, purchase debit notes, payments, security deposits, expenses and journal vouchers post balanced journal entries. Cancelling an approved document posts a reversal.

## Approvals

Documents move from Draft to Submitted to Approved, then Closed, or to Cancelled with a reason. Approval rules send documents to configured roles. A user cannot approve their own document when a rule applies.

## Offline drafts

Permitted offline drafts: service visit report, service ticket, incoming QC, quotation, service quotation and oil test report. Each upload has a unique operation ID. Incomplete entries are stored as saved server drafts and can be reopened in the matching form.

## Portal requests

Customer portal requests create draft service tickets or enquiries for staff review. Vendor portal updates create tasks for review and do not change purchase orders, receipts or payments.
