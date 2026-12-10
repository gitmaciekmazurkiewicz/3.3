import test from 'node:test';
import assert from 'node:assert/strict';
import { getItemById, listItems } from '../src/catalogStore.js';
import { createServer } from '../server.mjs';

async function withServer(run) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const { port } = server.address();
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('listItems returns seeded catalog items', async () => {
  const items = await listItems();
  assert.equal(items.length, 4);
  assert.equal(items[0].title, 'Czysty kod');
});

test('getItemById returns matching item or null when missing/invalid', async () => {
  const item = await getItemById(2);
  assert.equal(item?.id, 2);
  assert.equal(item?.title, 'Pragmatyczny programista');

  const fromString = await getItemById('3');
  assert.equal(fromString?.id, 3);
  assert.equal(fromString?.author, 'Martin Kleppmann');

  assert.equal(await getItemById(999), null);
  assert.equal(await getItemById('abc'), null);
  assert.equal(await getItemById(0), null);
  assert.equal(await getItemById(-5), null);
});

test('GET /api/items returns JSON list of items', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/items`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(Array.isArray(data.items), true);
    assert.equal(data.items.length, 4);
  });
});

test('GET /api/items/:id returns selected item JSON', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/items/1`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.item.id, 1);
    assert.equal(data.item.title, 'Czysty kod');
    assert.ok(data.item.description);
  });
});

test('GET /api/items/:id returns 404 JSON error when item does not exist', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/items/999`);
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.equal(typeof data.error, 'string');
    assert.match(data.error, /Nie znaleziono/);
  });
});

test('GET /api/items/:id returns 400 JSON error for invalid identifier', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/items/abc`);
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(typeof data.error, 'string');
    assert.match(data.error, /Nieprawidłowy/);
  });
});

test('GET /api/unknown returns 404 JSON error', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.equal(typeof data.error, 'string');
  });
});

test('GET / serves Polish catalog HTML page', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Katalog książek/);
  });
});

test('GET /app.js serves frontend detail screen without innerHTML or outerHTML', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/app.js`);
    assert.equal(res.status, 200);
    const script = await res.text();
    assert.match(script, /renderDetailView/);
    assert.match(script, /renderMissingItemView/);
    assert.match(script, /Powrót do listy/);
    assert.doesNotMatch(script, /innerHTML|outerHTML/);
  });
});
