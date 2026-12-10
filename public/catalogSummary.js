/**
 * Compute summary statistics for a list of catalog items.
 * @param {Array<{ category?: string, pages?: number }>} items
 * @returns {{ count: number, totalPages: number, averagePages: number, categoryCount: number }}
 */
export function summarizeCatalog(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      count: 0,
      totalPages: 0,
      averagePages: 0,
      categoryCount: 0,
    };
  }

  let totalPages = 0;
  const categories = new Set();

  for (const item of items) {
    const pages = Number(item?.pages);
    if (Number.isFinite(pages) && pages > 0) {
      totalPages += pages;
    }
    if (typeof item?.category === 'string' && item.category.trim() !== '') {
      categories.add(item.category.trim());
    }
  }

  return {
    count: items.length,
    totalPages,
    averagePages: Math.round(totalPages / items.length),
    categoryCount: categories.size,
  };
}

/**
 * Format catalog summary statistics as a Polish text line.
 * @param {Array<{ category?: string, pages?: number }>} items
 * @returns {string}
 */
export function formatCatalogSummary(items) {
  const summary = summarizeCatalog(items);
  if (summary.count === 0) {
    return 'Brak pozycji do policzenia.';
  }

  return `Pozycji: ${summary.count} • Łącznie stron: ${summary.totalPages} • Średnio stron: ${summary.averagePages} • Kategorii: ${summary.categoryCount}`;
}
