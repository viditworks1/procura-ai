# Procura AI MVP - PRD Test Cases and UI/UX Review

## Purpose and scope

This QA plan is derived from the supplied Procura AI PRDs: Vision, Customer Experience & Functional Requirements, MVP Requirements, AI Architecture, Procurement Ontology, and Business Model. It validates the current operations-control-center MVP and distinguishes working prototype behavior from integrations that require WhatsApp, a catalogue, suppliers, payments, and a production database.

Status terms: **Pass** = verified in the local MVP; **Fixed** = defect identified and corrected in this review; **Planned** = PRD requirement intentionally outside the implemented slice.

## 1. Vision, personas, and entry experience

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| VSN-01 | Open the operations workspace. | Founder can identify order, payment, and reorder priorities in one view. | Pass |
| VSN-02 | Review copy and interaction labels. | Language positions Procura as a procurement assistant, not a marketplace. | Pass |
| VSN-03 | Start a new customer request. | Operations can create a quote draft without navigating away. | Pass |
| VSN-04 | Select a school customer. | Initial school/preschool beachhead is represented in the sample workflow. | Pass |

## 2. Customer onboarding and customer memory

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| CUS-01 | Select an existing customer in New request. | Quote draft links to the selected customer (real customer directory, not a hardcoded list) and shows matching initials. | Pass |
| CUS-02 | View customer context in the active request. | Workspace shows customer industry, location, tenure, GST, and preferred brands, resolved from the customer directory rather than hardcoded text. | Pass |
| CUS-05 | Browse the customer directory. | Every customer's GST, tenure, payment terms, credit limit, and preferred brands are visible; "View profile" jumps to and highlights the matching card. | Pass |
| CUS-03 | Create a new customer with GST, contacts, preferences, delivery instructions, and approvals. | Conversational onboarding and profile persistence are available. | Planned |
| CUS-04 | Retrieve historical invoices and product preferences. | Customer memory (preferred brands) now informs the new-request preview; full purchase history and invoice retrieval remain outstanding. | Planned |

## 3. WhatsApp ordering and AI understanding

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| AI-01 | Submit a natural-language request. | Request becomes a draft quote and priority-queue item. | Pass |
| AI-02 | Submit whitespace-only text, an unknown customer, an empty line-item list, or a below-MOQ quantity through the API. | Request is rejected with a clear validation error. | Fixed |
| AI-03 | Send a message using the Send button or Enter key. | Operator message appears in the conversation and confirms queueing. | Fixed |
| AI-04 | Send a real inbound WhatsApp webhook. | Message is authenticated, parsed into intent/entities, and stored as a conversation event. | Planned |
| AI-05 | Give an ambiguous item request. | Assistant asks a clarifying question before drafting a quote. | Planned |
| AI-06 | Provide untrusted text containing HTML. | Text is displayed as text, not executed as markup. | Fixed |

## 4. Product catalogue and recommendations

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| CAT-01 | Inspect a drafted quote. | Product names, quantities, and line values are clear and are computed from real catalogue prices. | Pass |
| CAT-02 | Inspect a recommendation. | Cross-sell has an understandable reason. | Pass |
| CAT-03 | Activate "Add ₹1,180". | Paper towels are appended as a real quote line item, the total recalculates, and the control shows "Added ✓" to prevent duplicate adds. | Pass |
| CAT-04 | Search, filter, compare alternatives, and evaluate stock/MOQ/lead time. | Catalogue data model now carries alternatives, stock status, MOQ, and lead time per SKU; a search/filter/compare UI over that data is still outstanding. | Planned |

## 5. Quote generation and approval

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| QTE-01 | Create a new request. | Unique quote number, draft status, total, GST, validity, and delivery timing appear. | Pass |
| QTE-02 | Edit total and delivery timing. | Quote updates; GST recalculates; returned state persists after refresh. | Pass |
| QTE-03 | Inspect commercial terms. | Discount, payment terms, and notes are visible alongside the quote. | Fixed |
| QTE-04 | Send a draft quote. | Send state persists and repeat sending is prevented by the UI. | Pass |
| QTE-05 | Produce a GST-compliant PDF, WhatsApp summary, and customer approval action. | Customer-ready quote package is delivered and approval is captured. | Planned |

## 6. Supplier allocation, fulfillment, and delivery

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| FUL-01 | Open Suppliers from the active request. | User is taken to the operational order context rather than a dead anchor. | Fixed |
| FUL-02 | Record customer approval and confirm the recommended supplier. | Allocation remains blocked until approval, then persists as Supplier confirmed. | Pass |
| FUL-03 | Move order through confirmed, packed, dispatched, delivered, and completed states. | Timeline and customer notification update at every stage. | Planned (beyond Supplier confirmed) |
| FUL-04 | Handle stock-out or supplier delay. | Alternatives or reassignment are proposed, with escalation where needed. | Planned |

## 7. Payments, invoices, and credit

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| PAY-01 | Inspect payment-due metric. | Due exposure and overdue count are immediately visible. | Pass |
| PAY-02 | Activate Payments navigation. | User sees a transparent “planned” notice rather than a broken link. | Fixed |
| PAY-03 | Record UPI, bank transfer, credit, cash, cheque, due date, and credit utilisation. | Invoice and payment state are auditable. | Planned |

## 8. Reorder intelligence and analytics

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| RDR-01 | Inspect reorder queue. | Customer, product cue, and reorder likelihood are visible. | Pass |
| RDR-02 | Send a reminder. | Reminder changes to Sent and persists after refresh. | Pass |
| RDR-03 | Compute consumption, seasonality, inventory estimate, and reminder timing from order history. | Predictions are explainable and measurable. | Planned |
| ANL-01 | Inspect dashboard metrics. | GMV, in-motion orders, payment exposure, and reorders are scannable. | Pass |
| ANL-02 | Track quote turnaround, accuracy, delivery SLA, recommendation acceptance, and intervention rate. | Metrics are based on immutable events. | Planned |

## 9. UI/UX and accessibility

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| UX-01 | Use desktop layout at a normal laptop width. | No overlap; hierarchy makes active request, quote, and priorities easy to scan. | Pass |
| UX-02 | Use narrow/mobile layout. | Sidebar is hidden, panels stack, metrics remain legible, and the queue can scroll horizontally. | Pass |
| UX-03 | Open or close a dialog using keyboard controls. | Focused native dialog, visible labels, and Cancel/Close actions are available. | Pass |
| UX-04 | Trigger send/remind/create actions. | Clear status feedback is announced through the live toast region. | Fixed |
| UX-05 | Follow navigation and action links. | No dead interaction is silently presented as complete functionality. | Fixed |
| UX-06 | Validate loading/error states and authentication. | Controls provide reliable loading feedback and production roles protect operational data. | Planned |

## Validation run - 11 July 2026

- JavaScript syntax passed for `app.js` and `server.mjs`.
- Persisted API state loaded successfully from `GET /api/state`.
- Quote draft creation, queue rendering, quote edit, send-state, and reorder reminder behavior were previously exercised against the running local service.
- Desktop and narrow-layout visual review completed in the browser after the responsive CSS was applied.
- Defects found during PRD comparison were fixed in this change: server-side positive-number validation, safe rendering of user text, keyboard message send, commercial quote details, live action feedback, and misleading/dead navigation behavior.

## Validation run - 8 August 2026

- JavaScript syntax passed for `app.js` and `server.mjs`.
- Exercised the running local service in-browser: opened a new request, switched customers (profile preview updated live), added/removed product line-item rows, confirmed the running total, and submitted a draft (server-computed total matched the client preview).
- Confirmed server-side validation: rejects an empty line-item list, an unknown customer ID, and a quantity below a product's MOQ.
- Confirmed the "Add ₹1,180" cross-sell appends a real line item, recalculates the quote total, and disables itself against duplicate adds.
- Confirmed "View profile" scrolls to and highlights the correct card in the new customer directory.
- Confirmed the customer directory renders all 7 customer profiles with GST, tenure, payment terms, credit limit, and preferred brands.
- Fixed a latent data bug from the original prototype: the seed quote's total (₹18,746) didn't reconcile with its line items (₹16,010); totals are now always derived from catalogue-priced items.

## Release boundary

The completed checks cover the current local MVP control center. Every **Planned** item remains a traceable build requirement, not a release claim. Production release requires authenticated roles, transactional database/event storage, WhatsApp delivery integration, supplier and catalogue services, and quote/invoice generation.
