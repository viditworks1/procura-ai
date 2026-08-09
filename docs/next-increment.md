# Next increment

## PRD gap priority

1. **Order fulfillment (implemented):** approval, supplier confirmation, and delivery state are the critical path from a quote to a real order.
2. **Catalogue + customer memory (implemented now):** necessary for accurate product matching, alternatives, preferences, and repeat orders.
3. **Payments + invoice:** necessary before extending customer credit and measuring receivables.
4. **WhatsApp + production persistence:** integration hardening once the internal workflow is stable.

## This increment

- Added a real product catalogue (10 SKUs across Cleaning, Paper Products, and Stationery — SKU, brand, unit, GST-inclusive price, MOQ, lead time, stock, alternatives) to `data/procura-state.json`.
- Added a real customer directory (7 customers with GST, location, tenure, contacts, payment terms, credit limit, preferred brands) and a new Customer Directory panel to browse it; fixed the "Customers" nav link, which previously pointed at the priority-queue table instead of any customer list.
- Replaced the "New request" dialog's customer text field and free-typed "estimated value" with a real customer picker (shows a live profile preview) and a dynamic product line-item builder; the server now computes quote totals from catalogue prices instead of trusting an arbitrary number.
- Fixed a data bug carried over from the original prototype: the seed quote's displayed total (₹18,746) didn't match the sum of its line items (₹16,010) — totals are now always derived from items.
- Added `POST /api/quotes/:number/add-item` so the cross-sell recommendation ("Add ₹1,180" paper towels) actually appends a catalogue line item and recalculates the quote, instead of showing a "not implemented" notice.
- The active request's customer context (industry/location/tenure) and "View profile" now resolve dynamically from the customer directory instead of being hardcoded to Happy Steps Preschool.

## Next up

Payments + invoice tracking (PRD gap #3): outstanding invoices, due dates, credit utilization, and UPI/bank transfer/credit/cash/cheque recording — the Payments nav item is still a "planned" placeholder.
