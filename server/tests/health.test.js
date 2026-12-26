/**
 * The app boots and answers. Add your own tests for auth, readings and reports
 * next to this one - the brief asks for "a few meaningful tests".
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, api } from './helpers.js';

test('GET /api/health returns ok', async () => {
  const server = await startTestServer();
  try {
    const res = await api(server.baseUrl, '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  } finally {
    await server.close();
  }
});

test('an unknown route answers 404 in the standard error shape', async () => {
  const server = await startTestServer();
  try {
    const res = await api(server.baseUrl, '/api/nope');
    assert.equal(res.status, 404);
    assert.ok(res.body.error.message);
  } finally {
    await server.close();
  }
});

test('private routes reject a request with no token', async () => {
  const server = await startTestServer();
  try {
    const res = await api(server.baseUrl, '/api/readings');
    assert.equal(res.status, 401);
    assert.ok(res.body.error.message);
  } finally {
    await server.close();
  }
});
