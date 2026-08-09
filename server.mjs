import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

// Minimal .env loader for local development only — deployment platforms (Render, etc.) inject real env vars.
const envFile = join(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2] || '';
  }
}

const stateFile = join(root, 'data', 'procura-state.json');
const port = Number(process.env.PORT || 4173);
const mimeTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };

// Upstash Redis (REST API) holds state in production, where the local filesystem is not persistent.
// Falls back to the local JSON file when Upstash env vars are absent (local development).
const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const STATE_KEY = 'procura-state';

async function readState() {
  if (upstashUrl) {
    const res = await fetch(`${upstashUrl}/get/${STATE_KEY}`, { headers: { Authorization: `Bearer ${upstashToken}` } });
    const { result } = await res.json();
    if (result) return JSON.parse(result);
    const seed = JSON.parse(await readFile(stateFile, 'utf8')); // first run against an empty Upstash database
    await saveState(seed);
    return seed;
  }
  return JSON.parse(await readFile(stateFile, 'utf8'));
}
async function saveState(state) {
  if (upstashUrl) {
    await fetch(`${upstashUrl}/set/${STATE_KEY}`, { method: 'POST', headers: { Authorization: `Bearer ${upstashToken}`, 'content-type': 'text/plain' }, body: JSON.stringify(state) });
    return;
  }
  await writeFile(stateFile, `${JSON.stringify(state, null, 2)}\n`);
}
function isAuthorized(request) {
  const user = process.env.BASIC_AUTH_USER;
  const pass = process.env.BASIC_AUTH_PASS;
  if (!user || !pass) return true; // auth disabled unless explicitly configured (local development)
  const [scheme, encoded] = (request.headers.authorization || '').split(' ');
  if (scheme !== 'Basic' || !encoded) return false;
  const [suppliedUser, suppliedPass] = Buffer.from(encoded, 'base64').toString('utf8').split(':');
  return suppliedUser === user && suppliedPass === pass;
}
async function body(request) { let value = ''; for await (const chunk of request) value += chunk; return value ? JSON.parse(value) : {}; }
function send(response, status, payload) { response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); response.end(JSON.stringify(payload)); }
function nextQuoteNumber(state) { return `PR-${Math.max(1087, ...state.queue.map((entry) => Number(entry.id.slice(3)))) + 1}`; }
function initials(name) { return name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase(); }
function lineItemsFromRequest(state, items) {
  if (!Array.isArray(items) || items.length === 0) throw new Error('At least one product line item is required');
  return items.map(({ sku, quantity }) => {
    const product = state.products.find((entry) => entry.sku === sku);
    if (!product) throw new Error(`Unknown product SKU: ${sku}`);
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < product.moq) throw new Error(`${product.name} requires a quantity of at least ${product.moq}`);
    return [product.name, qty, qty * product.price];
  });
}
function totalsFromItems(items) { const total = items.reduce((sum, [, , lineTotal]) => sum + lineTotal, 0); return { total, tax: Math.round((total * 0.18) / 1.18) }; }

const app = createServer(async (request, response) => {
  try {
    if (!isAuthorized(request)) { response.writeHead(401, { 'content-type': 'text/plain', 'www-authenticate': 'Basic realm="Procura AI"' }); return response.end('Authentication required'); }
    const url = new URL(request.url, `http://${request.headers.host}`);
    if (url.pathname === '/api/state' && request.method === 'GET') return send(response, 200, await readState());
    if (url.pathname === '/api/requests' && request.method === 'POST') {
      const { customerId, text, items } = await body(request);
      if (!customerId?.trim() || !text?.trim()) return send(response, 400, { error: 'customerId and text are required' });
      const state = await readState();
      const customer = state.customers.find((entry) => entry.id === customerId);
      if (!customer) return send(response, 400, { error: 'Unknown customer' });
      let lineItems, totals;
      try { lineItems = lineItemsFromRequest(state, items); totals = totalsFromItems(lineItems); } catch (error) { return send(response, 400, { error: error.message }); }
      const number = nextQuoteNumber(state);
      state.queue.unshift({ id: number, request: text.slice(0, 32), customer: customer.name, status: 'Awaiting quote', type: 'amber', value: totals.total });
      state.quote = { ...state.quote, number, customerId: customer.id, customer: customer.name, initials: customer.initials || initials(customer.name), total: totals.total, tax: totals.tax, items: lineItems, status: 'draft', paymentTerms: customer.paymentTerms || state.quote.paymentTerms };
      state.order = { ...state.order, id: `ORD-${number.slice(3)}`, status: 'awaiting_customer_approval' };
      await saveState(state); return send(response, 201, { state, message: `Draft ${number} created` });
    }
    const addItemMatch = url.pathname.match(/^\/api\/quotes\/(PR-\d+)\/add-item$/);
    if (addItemMatch && request.method === 'POST') {
      const state = await readState();
      if (state.quote.number !== addItemMatch[1]) return send(response, 404, { error: 'quote not found' });
      const { sku, quantity } = await body(request);
      const product = state.products.find((entry) => entry.sku === sku);
      if (!product) return send(response, 400, { error: 'Unknown product SKU' });
      const qty = Number(quantity) || product.moq;
      const lineTotal = qty * product.price;
      const existing = state.quote.items.find(([name]) => name === product.name);
      if (existing) { existing[1] += qty; existing[2] += lineTotal; } else { state.quote.items.push([product.name, qty, lineTotal]); }
      const totals = totalsFromItems(state.quote.items);
      state.quote.total = totals.total; state.quote.tax = totals.tax; state.quote.status = 'draft'; state.order.status = 'awaiting_customer_approval';
      await saveState(state); return send(response, 200, { state, message: `${product.name} added to the quote` });
    }
    const quoteMatch = url.pathname.match(/^\/api\/quotes\/(PR-\d+)(\/send)?$/);
    if (quoteMatch && request.method === 'PATCH' && !quoteMatch[2]) {
      const updates = await body(request); const state = await readState();
      if (state.quote.number !== quoteMatch[1]) return send(response, 404, { error: 'quote not found' });
      if (updates.total !== undefined && (!Number.isFinite(Number(updates.total)) || Number(updates.total) <= 0)) return send(response, 400, { error: 'quote total must be a positive number' });
      if (updates.total !== undefined) { state.quote.total = Number(updates.total); state.quote.tax = Math.round(state.quote.total * .18 / 1.18); }
      if (updates.delivery?.trim()) state.quote.delivery = updates.delivery.trim(); state.quote.status = 'draft'; state.order.status = 'awaiting_customer_approval'; await saveState(state); return send(response, 200, state);
    }
    if (quoteMatch && request.method === 'POST' && quoteMatch[2]) { const state = await readState(); if (state.quote.number !== quoteMatch[1]) return send(response, 404, { error: 'quote not found' }); state.quote.status = 'sent'; await saveState(state); return send(response, 200, state); }
    const approvalMatch = url.pathname.match(/^\/api\/quotes\/(PR-\d+)\/approve$/);
    if (approvalMatch && request.method === 'POST') { const state = await readState(); if (state.quote.number !== approvalMatch[1]) return send(response, 404, { error: 'quote not found' }); if (state.quote.status !== 'sent') return send(response, 409, { error: 'send the quote before recording customer approval' }); state.quote.status = 'approved'; state.order.status = 'approved'; await saveState(state); return send(response, 200, state); }
    const allocationMatch = url.pathname.match(/^\/api\/orders\/(ORD-\d+)\/allocate$/);
    if (allocationMatch && request.method === 'POST') { const state = await readState(); if (state.order.id !== allocationMatch[1]) return send(response, 404, { error: 'order not found' }); if (state.order.status !== 'approved') return send(response, 409, { error: 'customer approval is required before allocation' }); state.order.status = 'supplier_confirmed'; await saveState(state); return send(response, 200, state); }
    const reorderMatch = url.pathname.match(/^\/api\/reorders\/([^/]+)\/remind$/);
    if (reorderMatch && request.method === 'POST') { const state = await readState(); const reorder = state.reorders.find((entry) => entry.id === reorderMatch[1]); if (!reorder) return send(response, 404, { error: 'reorder not found' }); reorder.sent = true; await saveState(state); return send(response, 200, state); }
    if (request.method === 'GET') { const path = normalize(url.pathname === '/' ? '/index.html' : url.pathname).replace(/^[/\\]+/, ''); const file = join(root, path); if (!file.startsWith(root)) return send(response, 403, { error: 'forbidden' }); const content = await readFile(file); response.writeHead(200, { 'content-type': mimeTypes[extname(file)] || 'application/octet-stream' }); return response.end(content); }
    send(response, 404, { error: 'not found' });
  } catch (error) { if (error.code === 'ENOENT') return send(response, 404, { error: 'not found' }); console.error(error); send(response, 500, { error: 'Unable to process request' }); }
});
app.listen(port, () => console.log(`Procura MVP available at http://localhost:${port}`));
