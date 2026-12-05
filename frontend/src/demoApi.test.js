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
