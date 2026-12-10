const appRoot = document.getElementById('app');
const listNavButton = document.querySelector('.nav-btn[data-view="list"]');

let activeRequestId = 0;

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
 * Create a button element with optional attributes and click handler.
 * @param {string} label
 * @param {string} className
 * @param {Record<string, string>} dataset
 * @param {(event: MouseEvent) => void} onClick
 */
function createActionButton(label, className, dataset, onClick) {
  const button = createElement('button', className, label);
  button.type = 'button';
  for (const [key, value] of Object.entries(dataset)) {
    button.dataset[key] = value;
  }
  button.addEventListener('click', onClick);
  return button;
}

/**
 * Update active state of the top navigation bar.
 * @param {'list'|'detail'|'not-found'} activeView
 */
function updateNavigation(activeView) {
  if (listNavButton) {
    listNavButton.classList.toggle('is-active', activeView === 'list');
  }
}

/**
 * Parse the current URL hash into a view route.
 * @returns {{ view: 'list' } | { view: 'detail', itemId: string } | { view: 'not-found' }}
 */
function parseRoute() {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash || hash === '/' || hash === '/items') {
    return { view: 'list' };
  }

  const detailMatch = hash.match(/^\/items\/([^/]+)$/);
  if (detailMatch) {
    return { view: 'detail', itemId: decodeURIComponent(detailMatch[1]) };
  }

  return { view: 'not-found' };
}

function navigateToList() {
  if (window.location.hash !== '#/' && window.location.hash !== '') {
    window.location.hash = '#/';
    return;
  }
  void renderCurrentRoute();
}

/**
 * Navigate to the detail screen for a specific catalog item.
 * @param {number|string} itemId
 */
function navigateToDetail(itemId) {
  const targetHash = `#/items/${encodeURIComponent(String(itemId))}`;
  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
    return;
  }
  void renderCurrentRoute();
}

/**
 * Render Screen 1: the catalog list view.
 * @param {Array<object>} items
 */
function renderListView(items) {
  updateNavigation('list');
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
  list.dataset.view = 'list';

  for (const item of items) {
    const card = createElement('li', 'card is-interactive');
    card.dataset.itemId = String(item.id);
    card.addEventListener('click', () => {
      navigateToDetail(item.id);
    });

    const badge = createElement('span', 'badge', item.category);
    const cardTitle = createElement('h3', 'card-title', item.title);
    const author = createElement('p', 'card-meta', `Autor: ${item.author}`);
    const details = createElement('p', 'card-meta', `Rok: ${item.year} • Stron: ${item.pages}`);

    const actions = createElement('div', 'card-actions');
    const detailsButton = createActionButton(
      'Szczegóły',
      'btn btn-secondary card-action',
      { action: 'view-details', itemId: String(item.id) },
      (event) => {
        event.stopPropagation();
        navigateToDetail(item.id);
      },
    );
    actions.append(detailsButton);

    card.append(badge, cardTitle, author, details, actions);
    list.append(card);
  }

  appRoot.append(list);
}

/**
 * Render Screen 2: the selected catalog item detail view.
 * @param {object} item
 */
function renderDetailView(item) {
  updateNavigation('detail');
  appRoot.replaceChildren();

  const header = createElement('div', 'section-header');
  const title = createElement('h2', 'section-title', 'Szczegóły pozycji');
  const backButton = createActionButton(
    'Powrót do listy',
    'btn',
    { action: 'back-to-list' },
    navigateToList,
  );
  header.append(title, backButton);

  const detailCard = createElement('article', 'detail-card');
  detailCard.dataset.view = 'detail';
  detailCard.dataset.itemId = String(item.id);

  const badge = createElement('span', 'badge', item.category);
  const itemTitle = createElement('h3', 'detail-title', item.title);

  const metaList = createElement('dl', 'detail-meta');
  const metadataRows = [
    ['Autor', item.author],
    ['Kategoria', item.category],
    ['Rok wydania', String(item.year)],
    ['Liczba stron', String(item.pages)],
    ['Identyfikator', `#${item.id}`],
  ];

  for (const [labelText, valueText] of metadataRows) {
    const metaItem = createElement('div', 'detail-meta-item');
    const label = createElement('dt', 'detail-label', labelText);
    const value = createElement('dd', 'detail-value', valueText);
    metaItem.append(label, value);
    metaList.append(metaItem);
  }

  const descriptionBlock = createElement('div', 'detail-description-block');
  const descriptionHeading = createElement('h4', 'detail-subtitle', 'Opis');
  const descriptionText = createElement(
    'p',
    'detail-description',
    item.description || 'Brak opisu.',
  );
  descriptionBlock.append(descriptionHeading, descriptionText);

  detailCard.append(badge, itemTitle, metaList, descriptionBlock);
  appRoot.append(header, detailCard);
}

/**
 * Render an empty/error state when the selected item does not exist.
 * @param {string} message
 */
function renderMissingItemView(message) {
  updateNavigation('not-found');
  appRoot.replaceChildren();

  const header = createElement('div', 'section-header');
  const title = createElement('h2', 'section-title', 'Szczegóły pozycji');
  const backButton = createActionButton(
    'Powrót do listy',
    'btn',
    { action: 'back-to-list' },
    navigateToList,
  );
  header.append(title, backButton);

  const stateCard = createElement('section', 'empty-state');
  stateCard.dataset.view = 'not-found';

  const stateTitle = createElement('h3', 'empty-state-title', 'Nie znaleziono pozycji');
  const errorText = createElement('p', 'error-message', message);
  const returnButton = createActionButton(
    'Wróć do listy',
    'btn btn-primary',
    { action: 'back-to-list' },
    navigateToList,
  );

  stateCard.append(stateTitle, errorText, returnButton);
  appRoot.append(header, stateCard);
}

/**
 * Render a loading message in the main content container.
 * @param {string} message
 */
function renderLoadingState(message) {
  appRoot.replaceChildren(createElement('p', 'status-message', message));
}

async function loadListView(requestId) {
  updateNavigation('list');
  renderLoadingState('Ładowanie katalogu…');

  try {
    const response = await fetch('/api/items');
    const payload = await response.json().catch(() => null);

    if (requestId !== activeRequestId) {
      return;
    }

    if (!response.ok) {
      throw new Error(payload?.error || 'Nie udało się pobrać listy pozycji.');
    }

    renderListView(payload?.items ?? []);
  } catch (error) {
    if (requestId !== activeRequestId) {
      return;
    }
    appRoot.replaceChildren(
      createElement('p', 'error-message', error.message || 'Wystąpił błąd podczas ładowania katalogu.'),
    );
  }
}

/**
 * Fetch and display details for a single catalog item.
 * @param {string} itemId
 * @param {number} requestId
 */
async function loadDetailView(itemId, requestId) {
  updateNavigation('detail');
  renderLoadingState('Ładowanie szczegółów pozycji…');

  try {
    const response = await fetch(`/api/items/${encodeURIComponent(itemId)}`);
    const payload = await response.json().catch(() => null);

    if (requestId !== activeRequestId) {
      return;
    }

    if (response.status === 404 || response.status === 400) {
      renderMissingItemView(payload?.error || 'Wybrana pozycja nie istnieje w katalogu.');
      return;
    }

    if (!response.ok || !payload?.item) {
      throw new Error(payload?.error || 'Nie udało się pobrać szczegółów pozycji.');
    }

    renderDetailView(payload.item);
  } catch (error) {
    if (requestId !== activeRequestId) {
      return;
    }
    renderMissingItemView(error.message || 'Wystąpił błąd podczas ładowania szczegółów pozycji.');
  }
}

async function renderCurrentRoute() {
  const requestId = ++activeRequestId;
  const route = parseRoute();

  if (route.view === 'list') {
    await loadListView(requestId);
    return;
  }

  if (route.view === 'detail') {
    await loadDetailView(route.itemId, requestId);
    return;
  }

  renderMissingItemView('Wybrana pozycja nie istnieje w katalogu.');
}

function init() {
  if (listNavButton) {
    listNavButton.addEventListener('click', navigateToList);
  }

  window.addEventListener('hashchange', () => {
    void renderCurrentRoute();
  });

  void renderCurrentRoute();
}

init();
