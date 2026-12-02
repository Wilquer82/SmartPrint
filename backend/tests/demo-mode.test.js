import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';

test('demo server starts without a database and exposes health only', async () => {
  const server = createApp({ demoMode: true }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));

  try {
    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const health = await fetch(`${baseUrl}/api/health`);
    const healthBody = await health.json();

    assert.equal(health.status, 200);
    assert.equal(healthBody.mode, 'demo');

    const login = await fetch(`${baseUrl}/api/auth/login`, { method: 'POST' });
    assert.equal(login.status, 404);
    const dataRoute = await fetch(`${baseUrl}/api/clients`);
    assert.equal(dataRoute.status, 404);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
