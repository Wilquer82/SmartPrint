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
      define: {
        'import.meta.env.PROD': JSON.stringify(production),
        'import.meta.env.VITE_DEMO_MODE': JSON.stringify('false'),
      },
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

test('demo session starts as a visitor without loading a login screen', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    define: { 'import.meta.env.VITE_DEMO_MODE': JSON.stringify('true') },
  });
  try {
    const { default: App } = await server.ssrLoadModule('/src/App.jsx');
    const { AuthProvider, useAuth } = await server.ssrLoadModule('/src/context/AuthContext.jsx');
    let auth;
    function CaptureAuth() {
      auth = useAuth();
      return null;
    }

    renderToString(React.createElement(AuthProvider, null, React.createElement(CaptureAuth)));
    const app = App();
    const loginRoute = React.Children.toArray(app.props.children)
      .find((route) => route.props.path === '/login');

    assert.equal(auth.user.name, 'Visitante');
    assert.equal(auth.loading, false);
    assert.equal(loginRoute, undefined);
  } finally {
    await server.close();
  }
});

test('non-demo builds keep the login route', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    define: { 'import.meta.env.VITE_DEMO_MODE': JSON.stringify('false') },
  });
  try {
    const { default: App } = await server.ssrLoadModule('/src/App.jsx');
    const app = App();
    const loginRoute = React.Children.toArray(app.props.children)
      .find((route) => route.props.path === '/login');

    assert.ok(loginRoute);
  } finally {
    await server.close();
  }
});
