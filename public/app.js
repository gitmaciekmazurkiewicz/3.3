const appRoot = document.getElementById('app');

/**
 * Create an HTML element with optional class name and text content.
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [textContent]
 */
function createElement(tag, className = '', textContent = '') {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (textContent !== '') {
    el.textContent = textContent;
  }
  return el;
}

/**
 * Render Screen 1: the catalog list view.
 * @param {Array<object>} items
 */
function renderListView(items) {
  appRoot.replaceChildren();

  const header = createElement('div', 'section-header');
  const title = createElement('h2', 'section-title', `Lista pozycji (${items.length})`);
  header.append(title);
  appRoot.append(header);

  if (items.length === 0) {
    appRoot.append(createElement('p', 'status-message', 'Brak pozycji w katalogu.'));
    return;
  }

  const list = createElement('ul', 'catalog-grid');
  for (const item of items) {
    const card = createElement('li', 'card');
    card.dataset.itemId = String(item.id);

    const badge = createElement('span', 'badge', item.category);
    const cardTitle = createElement('h3', 'card-title', item.title);
    const author = createElement('p', 'card-meta', `Autor: ${item.author}`);
    const details = createElement('p', 'card-meta', `Rok: ${item.year} • Stron: ${item.pages}`);

    card.append(badge, cardTitle, author, details);
    list.append(card);
  }

  appRoot.append(list);
}

async function init() {
  try {
    const response = await fetch('/api/items');
    if (!response.ok) {
      throw new Error('Nie udało się pobrać listy pozycji.');
    }
    const payload = await response.json();
    renderListView(payload.items ?? []);
  } catch (error) {
    appRoot.replaceChildren(
      createElement('p', 'error-message', error.message || 'Wystąpił błąd podczas ładowania katalogu.'),
    );
  }
}

init();
