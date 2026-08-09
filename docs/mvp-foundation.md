# MVP foundation

## First release outcome

Let a school administrator send a natural-language procurement request, receive a GST-ready quote within five minutes, approve it, and have an operations executive allocate a supplier and track fulfillment.

## Core workflow

1. Ingest WhatsApp message and identify the customer/contact.
2. Extract intent, products, quantities, constraints, and confidence.
3. Enrich the request from customer preferences, purchase history, product data, supplier availability, and procurement policy.
4. Ask a clarifying question when a material attribute is missing.
5. Create a draft quote with explainable recommendations.
6. Require customer approval before creating an order.
7. Require operations confirmation before supplier allocation and exceptions.
8. Record delivery, invoice, payment, and reorder signals as events.

## Domain model

`Customer → Contact / Location / Policy / Conversation / Quote / Order / Invoice / Payment`

`Product → Category / Alternative / SupplierOffer`

`Order → LineItem → SupplierAllocation → Delivery`

Every state transition creates an immutable `Event` with actor, timestamp, source, and context. This keeps AI decisions auditable and becomes the basis for customer memory.

## MVP states

| Object | States |
| --- | --- |
| Conversation | active, needs_clarification, resolved, escalated |
| Quote | draft, sent, approved, rejected, expired |
| Order | draft, quoted, approved, supplier_confirmed, packed, dispatched, delivered, completed, cancelled |
| Payment | pending, due, overdue, paid |

## Human approval rules

- New customer, low-confidence interpretation, or unknown product: operations review.
- Credit-limit exception, large order, supplier change, or policy violation: approval required.
- Routine repeat order within preferences and approved limits: draft automatically, with customer confirmation still required.

## First integrations

1. WhatsApp Business API for incoming messages and outbound quote/status messages.
2. Product and supplier catalog service.
3. Relational database for transactional data and event stream.
4. LLM orchestration with structured output and retrieval of customer/product context.
5. PDF quotation generator and payment tracking.

## Current local service contract

The prototype now isolates its operational state behind a small HTTP API. This is deliberately a development adapter, not the production architecture; it makes the dashboard workflow testable while keeping a clean replacement path for a relational database and authenticated backend.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/state` | Load the active quote, priority queue, and reorder signals. |
| `POST /api/requests` | Turn a customer message into an auditable draft quote and queue item. |
| `PATCH /api/quotes/:number` | Update quote total or delivery timing before approval. |
| `POST /api/quotes/:number/send` | Mark the quote ready for outbound WhatsApp delivery. |
| `POST /api/reorders/:id/remind` | Record a proactive reorder reminder. |

For production, each command should write both the transactional record and its associated event in one database transaction. The WhatsApp send endpoint should enqueue a delivery job rather than claim delivery synchronously.

## Initial success measures

- New order request to quote: under 5 minutes
- Repeat order: under 30 seconds
- Order accuracy: over 98%
- On-time delivery: over 95%
- Manual intervention rate and recommendation acceptance tracked from day one
