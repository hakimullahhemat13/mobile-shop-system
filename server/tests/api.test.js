'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/index');

let server;
let base;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test('unknown api route is 404', async () => {
  const res = await fetch(`${base}/api/nope`);
  assert.equal(res.status, 404);
});

test('login without input is 400', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

test('me without token is 401', async () => {
  const res = await fetch(`${base}/api/auth/me`);
  assert.equal(res.status, 401);
});

test('phones without token is 401', async () => {
  const res = await fetch(`${base}/api/phones`);
  assert.equal(res.status, 401);
});

test('sales without token is 401', async () => {
  const res = await fetch(`${base}/api/sales`);
  assert.equal(res.status, 401);
});

test('installments without token is 401', async () => {
  const res = await fetch(`${base}/api/installments`);
  assert.equal(res.status, 401);
});

test('customers without token is 401', async () => {
  const res = await fetch(`${base}/api/customers`);
  assert.equal(res.status, 401);
});

test('create sale without token is 401', async () => {
  const res = await fetch(`${base}/api/sales`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [] }),
  });
  assert.equal(res.status, 401);
});

test('accessories without token is 401', async () => {
  const res = await fetch(`${base}/api/accessories`);
  assert.equal(res.status, 401);
});
