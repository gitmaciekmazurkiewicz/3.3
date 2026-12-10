import test from 'node:test';
import assert from 'node:assert/strict';
import { listItems } from '../src/catalogStore.js';
import { createServer } from '../server.mjs';

test('listItems returns seeded catalog items', async () => {
  const items = await listItems();
  assert.equal(items.length, 4);
  assert.equal(items[0].title, 'Czysty kod');
});

test('GET /api/items returns JSON list of items', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/items`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(Array.isArray(data.items), true);
    assert.equal(data.items.length, 4);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET / serves Polish catalog HTML page', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Katalog książek/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
