import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  addItem,
  CatalogValidationError,
  getItemById,
  listItems,
} from '../src/catalogStore.js';
import { formatCatalogSummary, summarizeCatalog } from '../public/catalogSummary.js';
import { createServer } from '../server.mjs';

const SOURCE_DATA_PATH = join(import.meta.dirname, '..', 'data', 'catalog.json');

async function withServer(run, options = {}) {
  const server = createServer(options);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const { port } = server.address();
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function withTempCatalog(run) {
  const tempDir = await mkdtemp(join(tmpdir(), 'catalog-test-'));
  const tempDataPath = join(tempDir, 'catalog.json');
  await copyFile(SOURCE_DATA_PATH, tempDataPath);
  try {
    await run(tempDataPath);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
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

test('GET / serves Polish catalog HTML page with list and add navigation', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Katalog książek/);
    assert.match(html, /data-view="list"/);
    assert.match(html, /data-view="add"/);
    assert.match(html, /Dodaj pozycję/);
  });
});

test('GET /app.js serves frontend screens and Policz button without innerHTML or outerHTML', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/app.js`);
    assert.equal(res.status, 200);
    const script = await res.text();
    assert.match(script, /renderDetailView/);
    assert.match(script, /renderAddView/);
    assert.match(script, /renderMissingItemView/);
    assert.match(script, /Powrót do listy/);
    assert.match(script, /Zapisz pozycję/);
    assert.match(script, /Policz/);
    assert.match(script, /formatCatalogSummary/);
    assert.match(script, /#\/add/);
    assert.doesNotMatch(script, /innerHTML|outerHTML/);
  });
});

test('summarizeCatalog and formatCatalogSummary compute catalog stats for Policz event', async () => {
  const items = await listItems();
  const summary = summarizeCatalog(items);
  assert.equal(summary.count, 4);
  assert.equal(summary.totalPages, 1827);
  assert.equal(summary.averagePages, 457);
  assert.equal(summary.categoryCount, 3);
  assert.equal(
    formatCatalogSummary(items),
    'Pozycji: 4 • Łącznie stron: 1827 • Średnio stron: 457 • Kategorii: 3',
  );
  assert.equal(formatCatalogSummary([]), 'Brak pozycji do policzenia.');
});

test('addItem validates, assigns sequential id, and persists item to temporary store', async () => {
  await withTempCatalog(async (dataPath) => {
    const created = await addItem(
      {
        title: '  Refaktoryzacja  ',
        author: ' Martin Fowler ',
        category: ' Inżynieria oprogramowania ',
        year: '2018',
        pages: 448,
        description: '  Przewodnik po poprawie struktury istniejącego kodu.  ',
      },
      dataPath,
    );

    assert.equal(created.id, 5);
    assert.equal(created.title, 'Refaktoryzacja');
    assert.equal(created.author, 'Martin Fowler');
    assert.equal(created.category, 'Inżynieria oprogramowania');
    assert.equal(created.year, 2018);
    assert.equal(created.pages, 448);
    assert.equal(created.description, 'Przewodnik po poprawie struktury istniejącego kodu.');

    const items = await listItems(dataPath);
    assert.equal(items.length, 5);

    const fetched = await getItemById(5, dataPath);
    assert.deepEqual(fetched, created);
  });
});

test('addItem throws CatalogValidationError for invalid fields without modifying store', async () => {
  await withTempCatalog(async (dataPath) => {
    const invalidCases = [
      { input: null, pattern: /Nieprawidłowe dane/ },
      {
        input: {
          title: '   ',
          author: 'Autor',
          category: 'Kategoria',
          year: 2020,
          pages: 100,
          description: 'Opis',
        },
        pattern: /Tytuł jest wymagany/,
      },
      {
        input: {
          title: 'Tytuł',
          author: '',
          category: 'Kategoria',
          year: 2020,
          pages: 100,
          description: 'Opis',
        },
        pattern: /Autor jest wymagany/,
      },
      {
        input: {
          title: 'Tytuł',
          author: 'Autor',
          category: '',
          year: 2020,
          pages: 100,
          description: 'Opis',
        },
        pattern: /Kategoria jest wymagana/,
      },
      {
        input: {
          title: 'Tytuł',
          author: 'Autor',
          category: 'Kategoria',
          year: 0,
          pages: 100,
          description: 'Opis',
        },
        pattern: /Rok wydania/,
      },
      {
        input: {
          title: 'Tytuł',
          author: 'Autor',
          category: 'Kategoria',
          year: 2020,
          pages: -10,
          description: 'Opis',
        },
        pattern: /Liczba stron/,
      },
      {
        input: {
          title: 'Tytuł',
          author: 'Autor',
          category: 'Kategoria',
          year: 2020,
          pages: 100,
          description: '   ',
        },
        pattern: /Opis jest wymagany/,
      },
    ];

    for (const { input, pattern } of invalidCases) {
      await assert.rejects(
        () => addItem(input, dataPath),
        (err) => err instanceof CatalogValidationError && pattern.test(err.message),
      );
    }

    const items = await listItems(dataPath);
    assert.equal(items.length, 4);
  });
});

test('POST /api/items creates item in temporary store and returns 201 JSON', async () => {
  await withTempCatalog(async (dataPath) => {
    await withServer(
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: 'Algorytmy bez tajemnic',
            author: 'Thomas H. Cormen',
            category: 'Algorytmy',
            year: 2013,
            pages: 256,
            description: 'Przystępne wprowadzenie do najważniejszych algorytmów.',
          }),
        });

        assert.equal(res.status, 201);
        const created = await res.json();
        assert.equal(created.item.id, 5);
        assert.equal(created.item.title, 'Algorytmy bez tajemnic');

        const detailRes = await fetch(`${baseUrl}/api/items/5`);
        assert.equal(detailRes.status, 200);
        const detailData = await detailRes.json();
        assert.deepEqual(detailData.item, created.item);

        const listRes = await fetch(`${baseUrl}/api/items`);
        assert.equal(listRes.status, 200);
        const listData = await listRes.json();
        assert.equal(listData.items.length, 5);
      },
      { dataPath },
    );
  });
});

test('POST /api/items returns 400 JSON error for malformed JSON or invalid input', async () => {
  await withTempCatalog(async (dataPath) => {
    await withServer(
      async (baseUrl) => {
        const malformedRes = await fetch(`${baseUrl}/api/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{invalid-json',
        });
        assert.equal(malformedRes.status, 400);
        const malformedData = await malformedRes.json();
        assert.equal(typeof malformedData.error, 'string');
        assert.match(malformedData.error, /Nieprawidłowy format danych JSON/);

        const emptyBodyRes = await fetch(`${baseUrl}/api/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '',
        });
        assert.equal(emptyBodyRes.status, 400);
        const emptyData = await emptyBodyRes.json();
        assert.equal(typeof emptyData.error, 'string');

        const invalidFieldRes = await fetch(`${baseUrl}/api/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: '',
            author: 'Autor',
            category: 'Kategoria',
            year: 2022,
            pages: 120,
            description: 'Opis',
          }),
        });
        assert.equal(invalidFieldRes.status, 400);
        const invalidFieldData = await invalidFieldRes.json();
        assert.equal(typeof invalidFieldData.error, 'string');
        assert.match(invalidFieldData.error, /Tytuł jest wymagany/);

        const items = await listItems(dataPath);
        assert.equal(items.length, 4);
      },
      { dataPath },
    );
  });
});
