# Enhancement changelog

Additive delivery on the existing Sumesh Petroleum ERP. No modules were replaced, and no tables or rows were dropped.

## Added

- Opening stock posts one inward movement only when the item has no earlier stock movement.
- GRN lines store batch, heat, and serial text entered at receipt.
- Material issue can name a sales order or a project, and a production order can preview multi-level BOM quantities without posting them.
- Finished-stock view lists finished items and finished-goods receipts.
- Gate inward receipts, partial return receipts, and challan closure that refuses to close while returnable quantity is still open.
- BOM tree, and item replacement that copies a new draft when the source BOM is already approved.
- Supplier bill registration with quantity, rate, tax, and freight checks against the live purchase order and GRN. Payment stays blocked until approval.
- MIS and GST summary reports, plus graphs summed from posted records.
- Straight-line depreciation from stored cost, life, and salvage. Book value changes only when it is posted.
- Service feedback templates and answers.
- Financial-year close checklist that does not delete transactions.
- SMS log that saves the message and states that no carrier is connected.

## Left for a later decision

SMS delivery to a phone network, database backup to an external store, and historical excise records need company systems that are not in this repository. Tax calculation on invoices was not changed.
