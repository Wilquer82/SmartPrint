import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { createDemoApi } from './demoApi.js';

test('demo API wrapper serves local data without making HTTP requests', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    define: {
      'import.meta.env.VITE_DEMO_MODE': JSON.stringify('true'),
      'import.meta.env.VITE_API_URL': JSON.stringify('https://api.invalid'),
    },
  });
  const originalFetch = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = async () => {
    requests += 1;
    throw new Error('Demo mode must not make HTTP requests.');
  };

  try {
    const { api } = await server.ssrLoadModule('/src/api.js');
    const clients = await api('/api/clients');
    assert.equal(clients.length, 3);
    assert.equal(requests, 0);
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});

test('demo API starts with fictional clients and no contact details', async () => {
  const api = createDemoApi();
  const legacyResponse = await api('/api/clients');
  const response = await api('/api/clients?page=1&pageSize=10');

  assert.ok(Array.isArray(legacyResponse));
  assert.equal(legacyResponse.length, 3);
  assert.equal(response.total, 3);
  assert.ok(response.items.every((client) => client.name.startsWith('Cliente de demonstração')));
  assert.ok(response.items.every((client) => !client.phone && !client.email && !client.document));
});

test('demo API supports order actions without exposing authentication routes', async () => {
  const api = createDemoApi();
  const order = await api('/api/orders/demo-order-1/approve', { method: 'POST' });

  assert.equal(order.status, 'aprovado');
  await assert.rejects(api('/api/auth/login', { method: 'POST', body: {} }), {
    status: 404,
  });
});

test('demo data is isolated to each browser session instance', async () => {
  const firstSession = createDemoApi();
  const secondSession = createDemoApi();

  await firstSession('/api/clients', {
    method: 'POST',
    body: { name: 'Cliente temporário', phone: '0000000000' },
  });

  const firstClients = await firstSession('/api/clients');
  const secondClients = await secondSession('/api/clients');
  assert.equal(firstClients.length, 4);
  assert.equal(secondClients.length, 3);
});

test('demo API covers proposals, production, cash, users, audit, todos and exports', async () => {
  const api = createDemoApi();

  const proposals = await api('/api/proposals?page=1&pageSize=20');
  assert.equal(proposals.total, 3);
  const created = await api('/api/proposals', {
    method: 'POST',
    body: { client: 'demo-client-1', status: 'rascunho', items: [{ description: 'Item demonstrativo', quantity: 2, unit: 'un', unitPrice: 50 }] },
  });
  assert.equal(created.totalAmount, 100);
  const sent = await api(`/api/proposals/${created._id}/status`, { method: 'PATCH', body: { status: 'enviada' } });
  assert.equal(sent.status, 'enviada');
  const wa = await api(`/api/proposals/${created._id}/whatsapp`);
  assert.equal(wa.link, null);
  assert.match(wa.text, /demonstração/);

  const board = await api('/api/orders/production-board?deadline=all');
  assert.ok(board.length >= 3);
  const assignees = await api('/api/orders/production-assignees');
  assert.equal(assignees.length, 2);
  const advanced = await api('/api/orders/demo-order-2/production/task', {
    method: 'POST', body: { action: 'complete', expectedStage: 'impressao', note: 'ok' },
  });
  assert.equal(advanced.productionStage, 'acabamento');

  const cash = await api('/api/cash/current');
  assert.equal(cash.session.status, 'open');
  assert.ok(cash.report.expected.dinheiro > 0);
  const afterSupply = await api('/api/cash/supply', { method: 'POST', body: { amount: 10, note: 'Teste' } });
  assert.equal(afterSupply.report.supplies, 60);

  const users = await api('/api/auth/users');
  assert.equal(users.length, 3);
  assert.ok(users.every((user) => !('password' in user)));
  const audit = await api('/api/audit?page=1&pageSize=20');
  assert.ok(audit.total >= 2);
  const todos = await api('/api/todos');
  assert.equal(todos.length, 2);

  const dashboard = await api('/api/dashboard');
  assert.ok(dashboard.dailyUrgencies.orders.length >= 1);
  assert.ok(dashboard.finance.totalRevenue > 0);

  const quick = await api('/api/orders/quick-sale', {
    method: 'POST',
    body: { quickSaleKey: 'demo-test-key', paymentMethod: 'pix', items: [{ productId: 'demo-product-3', quantity: 2 }] },
  });
  assert.equal(quick.status, 'concluido');
  assert.equal(quick.finalValue, 36);

  const csv = await api.demoCsv('/api/exports/orders?from=2026-12-01&to=2026-12-31');
  assert.match(csv.filename, /demonstracao/);
  assert.match(csv.content, /Cliente de demonstração/);
});
