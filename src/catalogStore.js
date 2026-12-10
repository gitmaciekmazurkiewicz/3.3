import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const DEFAULT_DATA_PATH = join(import.meta.dirname, '..', 'data', 'catalog.json');
const writeQueues = new Map();

export class CatalogValidationError extends Error {
  /**
   * @param {string} message - Polish validation error message.
   */
  constructor(message) {
    super(message);
    this.name = 'CatalogValidationError';
  }
}

/**
 * Serialize write operations targeting the same catalog file path.
 * @template T
 * @param {string} dataPath
 * @param {() => Promise<T>} task
 * @returns {Promise<T>}
 */
function enqueueWrite(dataPath, task) {
  const previous = writeQueues.get(dataPath) ?? Promise.resolve();
  const next = previous.then(task, task);
  const cleanup = next.then(
    () => {
      if (writeQueues.get(dataPath) === cleanup) {
        writeQueues.delete(dataPath);
      }
    },
    () => {
      if (writeQueues.get(dataPath) === cleanup) {
        writeQueues.delete(dataPath);
      }
    },
  );
  writeQueues.set(dataPath, cleanup);
  return next;
}

/**
 * Validate and normalize a required non-empty text field.
 * @param {unknown} value
 * @param {string} errorMessage
 * @returns {string}
 */
function parseRequiredText(value, errorMessage) {
  if (typeof value !== 'string') {
    throw new CatalogValidationError(errorMessage);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new CatalogValidationError(errorMessage);
  }
  return trimmed;
}

/**
 * Validate and normalize an integer field within bounds.
 * @param {unknown} value
 * @param {number} min
 * @param {number} max
 * @param {string} errorMessage
 * @returns {number}
 */
function parseIntegerField(value, min, max, errorMessage) {
  if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) {
    throw new CatalogValidationError(errorMessage);
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new CatalogValidationError(errorMessage);
  }
  return parsed;
}

/**
 * Validate and normalize input fields for a catalog item.
 * @param {unknown} input
 * @returns {{ title: string, author: string, category: string, year: number, pages: number, description: string }}
 */
export function validateCatalogItemInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new CatalogValidationError('Nieprawidłowe dane pozycji katalogu.');
  }

  return {
    title: parseRequiredText(input.title, 'Tytuł jest wymagany.'),
    author: parseRequiredText(input.author, 'Autor jest wymagany.'),
    category: parseRequiredText(input.category, 'Kategoria jest wymagana.'),
    year: parseIntegerField(
      input.year,
      1,
      9999,
      'Rok wydania musi być liczbą całkowitą z zakresu 1–9999.',
    ),
    pages: parseIntegerField(
      input.pages,
      1,
      100000,
      'Liczba stron musi być dodatnią liczbą całkowitą.',
    ),
    description: parseRequiredText(input.description, 'Opis jest wymagany.'),
  };
}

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

/**
 * Validate and append a new catalog item with a sequential numeric identifier.
 * @param {unknown} input - Raw catalog item payload.
 * @param {string} [dataPath] - Path to the catalog JSON file.
 * @returns {Promise<object>}
 */
export async function addItem(input, dataPath = DEFAULT_DATA_PATH) {
  const validated = validateCatalogItemInput(input);

  return enqueueWrite(dataPath, async () => {
    const items = await listItems(dataPath);
    const maxId = items.reduce((max, item) => {
      const id = Number(item.id);
      return Number.isInteger(id) && id > max ? id : max;
    }, 0);

    const newItem = {
      id: maxId + 1,
      ...validated,
    };

    const updatedItems = [...items, newItem];
    await writeFile(dataPath, `${JSON.stringify(updatedItems, null, 2)}\n`, 'utf8');
    return newItem;
  });
}
