import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const DEFAULT_DATA_PATH = join(import.meta.dirname, '..', 'data', 'catalog.json');

/**
 * Load all catalog items from the JSON store.
 * @param {string} [dataPath] - Path to the catalog JSON file.
 * @returns {Promise<Array<object>>}
 */
export async function listItems(dataPath = DEFAULT_DATA_PATH) {
  const raw = await readFile(dataPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('Catalog data must be an array.');
  }
  return parsed;
}

/**
 * Find a single catalog item by its numeric identifier.
 * @param {number|string} id - Catalog item identifier.
 * @param {string} [dataPath] - Path to the catalog JSON file.
 * @returns {Promise<object|null>}
 */
export async function getItemById(id, dataPath = DEFAULT_DATA_PATH) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const items = await listItems(dataPath);
  return items.find((item) => Number(item.id) === numericId) ?? null;
}
