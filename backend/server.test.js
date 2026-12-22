const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('./server');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe('Backend API endpoints', () => {
  it('GET /health returns ok status and CORS header', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    assert.deepEqual(await res.json(), { status: 'ok' });
  });

  it('OPTIONS preflight returns 204 with CORS headers', async () => {
    const res = await fetch(`${baseUrl}/api/todolist`, { method: 'OPTIONS' });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    assert.match(res.headers.get('access-control-allow-methods') || '', /PATCH/);
  });

  it('GET /api/todolist returns an empty array initially', async () => {
    const res = await fetch(`${baseUrl}/api/todolist`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  });

  it('POST /api/todolist/row/:id creates a todo and rejects duplicates/invalid input', async () => {
    const createRes = await fetch(`${baseUrl}/api/todolist/row/1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '  Buy milk  ', done: false }),
    });
    assert.equal(createRes.status, 201);
    assert.deepEqual(await createRes.json(), { id: '1', title: 'Buy milk', done: false });

    const dupRes = await fetch(`${baseUrl}/api/todolist/row/1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Duplicate', done: false }),
    });
    assert.equal(dupRes.status, 409);

    const badRes = await fetch(`${baseUrl}/api/todolist/row/2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ', done: 'nope' }),
    });
    assert.equal(badRes.status, 400);
  });

  it('PATCH /api/todolist/row/:id updates an existing todo and handles 400/404', async () => {
    const updateRes = await fetch(`${baseUrl}/api/todolist/row/1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Buy oat milk', done: true }),
    });
    assert.equal(updateRes.status, 200);
    assert.deepEqual(await updateRes.json(), { id: '1', title: 'Buy oat milk', done: true });

    const listRes = await fetch(`${baseUrl}/api/todolist`);
    assert.deepEqual(await listRes.json(), [{ id: '1', title: 'Buy oat milk', done: true }]);

    const badRes = await fetch(`${baseUrl}/api/todolist/row/1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(badRes.status, 400);

    const notFoundRes = await fetch(`${baseUrl}/api/todolist/row/999`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: true }),
    });
    assert.equal(notFoundRes.status, 404);
  });

  it('DELETE /api/todolist/row/:id deletes an existing todo and returns 404 if missing', async () => {
    const delRes = await fetch(`${baseUrl}/api/todolist/row/1`, { method: 'DELETE' });
    assert.equal(delRes.status, 204);

    const delAgainRes = await fetch(`${baseUrl}/api/todolist/row/1`, { method: 'DELETE' });
    assert.equal(delAgainRes.status, 404);

    const listRes = await fetch(`${baseUrl}/api/todolist`);
    assert.deepEqual(await listRes.json(), []);
  });

  it('GET /metrics exposes Prometheus metrics including http_requests_total', async () => {
    const res = await fetch(`${baseUrl}/metrics`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.match(body, /http_requests_total/);
  });
});
