import { createServer as createHttpServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  addItem,
  CatalogValidationError,
  getItemById,
  listItems,
} from './src/catalogStore.js';

const PUBLIC_DIR = join(import.meta.dirname, 'public');
const MAX_BODY_BYTES = 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

/**
 * Send a JSON HTTP response.
 * @param {import('node:http').ServerResponse} res
 * @param {number} statusCode
 * @param {unknown} payload
 */
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

/**
 * Read and parse a JSON request body.
 * @param {import('node:http').IncomingMessage} req
 * @returns {Promise<unknown>}
 */
async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new CatalogValidationError('Przesłane dane są zbyt duże.');
    }
    chunks.push(chunk);
  }

  const rawBody = Buffer.concat(chunks).toString('utf8').trim();
  if (!rawBody) {
    throw new CatalogValidationError('Nieprawidłowy format danych JSON.');
  }

  try {
    return JSON.parse(rawBody);
  } catch {
    throw new CatalogValidationError('Nieprawidłowy format danych JSON.');
  }
}

/**
 * Create the catalog HTTP server.
 * @param {{ dataPath?: string }} [options]
 */
export function createServer(options = {}) {
  const { dataPath } = options;

  return createHttpServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');

    try {
      if (req.method === 'GET' && url.pathname === '/api/items') {
        const items = await listItems(dataPath);
        sendJson(res, 200, { items });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/items') {
        const body = await readJsonBody(req);
        const item = await addItem(body, dataPath);
        sendJson(res, 201, { item });
        return;
      }

      const itemMatch = url.pathname.match(/^\/api\/items\/([^/]+)$/);
      if (req.method === 'GET' && itemMatch) {
        const rawId = decodeURIComponent(itemMatch[1]);
        const numericId = Number(rawId);
        if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(numericId) || numericId <= 0) {
          sendJson(res, 400, { error: 'Nieprawidłowy identyfikator pozycji.' });
          return;
        }

        const item = await getItemById(numericId, dataPath);
        if (!item) {
          sendJson(res, 404, { error: 'Nie znaleziono wybranej pozycji.' });
          return;
        }

        sendJson(res, 200, { item });
        return;
      }

      if (url.pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'Nie znaleziono zasobu.' });
        return;
      }

      if (req.method === 'GET') {
        const relativePath = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
        const safePath = normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, '');
        const filePath = join(PUBLIC_DIR, safePath);

        if (!filePath.startsWith(PUBLIC_DIR)) {
          sendJson(res, 403, { error: 'Brak dostępu do zasobu.' });
          return;
        }

        const content = await readFile(filePath);
        const contentType = MIME_TYPES[extname(filePath)] ?? 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
        return;
      }

      sendJson(res, 404, { error: 'Nie znaleziono zasobu.' });
    } catch (error) {
      if (error instanceof CatalogValidationError) {
        sendJson(res, 400, { error: error.message });
        return;
      }
      if (error?.code === 'ENOENT') {
        sendJson(res, 404, { error: 'Nie znaleziono pliku.' });
        return;
      }
      sendJson(res, 500, { error: 'Wewnętrzny błąd serwera.' });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.PORT ?? 3000);
  const server = createServer();
  server.listen(port, () => {
    console.log(`Katalog działa pod adresem http://localhost:${port}`);
  });
}
