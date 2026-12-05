import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { createServer } from 'vite';

for (const production of [true, false]) {
  test(`login form never exposes sample credentials in ${production ? 'production' : 'development'}`, async () => {
    const server = await createServer({
      server: { middlewareMode: true, hmr: false },
      define: { 'import.meta.env.PROD': JSON.stringify(production) },
    });
    try {
      const { default: Login } = await server.ssrLoadModule('/src/pages/Login.jsx');
      const { AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx');
      const html = renderToString(React.createElement(StaticRouter, { location: '/login' },
        React.createElement(AuthProvider, null, React.createElement(Login))));

      assert.equal(html.includes('Acesso rápido'), false);
      assert.match(html, /type="email"[^>]*value=""/);
      assert.match(html, /type="password"[^>]*value=""/);
    } finally {
      await server.close();
    }
  });
}

test('demo login explains that fictional credentials are accepted', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    define: { 'import.meta.env.VITE_DEMO_MODE': JSON.stringify('true') },
  });
  try {
    const { default: Login } = await server.ssrLoadModule('/src/pages/Login.jsx');
    const { AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx');
    const html = renderToString(React.createElement(StaticRouter, { location: '/login' },
      React.createElement(AuthProvider, null, React.createElement(Login))));

    assert.match(html, /qualquer e-mail válido e qualquer senha/i);
    assert.match(html, /type="email"[^>]*value=""/);
    assert.match(html, /type="password"[^>]*value=""/);
  } finally {
    await server.close();
  }
});

test('demo login accepts fake credentials without calling the configured API', async () => {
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
    throw new Error('Demo login must not make HTTP requests.');
  };

  try {
    const { AuthProvider, useAuth } = await server.ssrLoadModule('/src/context/AuthContext.jsx');
    let auth;
    function CaptureAuth() {
      auth = useAuth();
      return null;
    }

    renderToString(React.createElement(AuthProvider, null, React.createElement(CaptureAuth)));
    const user = await auth.login('demo@example.com', 'fictional-password');

    assert.deepEqual(user, { name: 'demo', role: 'admin' });
    assert.equal(requests, 0);
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});
