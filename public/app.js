import { formatCatalogSummary } from '/catalogSummary.js';

const appRoot = document.getElementById('app');
const navButtons = Array.from(document.querySelectorAll('.main-nav .nav-btn'));
const listNavButton = document.querySelector('.nav-btn[data-view="list"]');
const addNavButton = document.querySelector('.nav-btn[data-view="add"]');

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
 * @param {'list'|'detail'|'add'|'not-found'} activeView
 */
function updateNavigation(activeView) {
  for (const button of navButtons) {
    const isActive = button.dataset.view === activeView;
    button.classList.toggle('is-active', isActive);
    if (isActive) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  }
}

/**
 * Parse the current URL hash into a view route.
 * @returns {{ view: 'list' } | { view: 'add' } | { view: 'detail', itemId: string } | { view: 'not-found' }}
 */
function parseRoute() {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash || hash === '/' || hash === '/items') {
    return { view: 'list' };
  }

  if (hash === '/add' || hash === '/items/new') {
    return { view: 'add' };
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

function navigateToAdd() {
  if (window.location.hash !== '#/add') {
    window.location.hash = '#/add';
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
  const summaryOutput = createElement('p', 'summary-banner');
  summaryOutput.dataset.role = 'count-summary';
  summaryOutput.setAttribute('aria-live', 'polite');

  const countButton = createActionButton(
    'Policz',
    'btn btn-secondary',
    { action: 'count-items' },
    () => {
      summaryOutput.textContent = formatCatalogSummary(items);
    },
  );

  header.append(title, countButton);
  appRoot.append(header, summaryOutput);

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

/**
 * Create a labeled form field element.
 * @param {{
 *   name: string,
 *   label: string,
 *   type?: string,
 *   multiline?: boolean,
 *   fullWidth?: boolean,
 *   placeholder?: string,
 *   min?: string,
 *   max?: string,
 *   step?: string,
 * }} config
 */
function createFormField(config) {
  const wrapper = createElement(
    'div',
    config.fullWidth ? 'form-field form-field-full' : 'form-field',
  );
  const inputId = `field-${config.name}`;
  const label = createElement('label', 'form-label', config.label);
  label.htmlFor = inputId;

  const control = config.multiline
    ? createElement('textarea', 'form-textarea')
    : createElement('input', 'form-input');

  control.id = inputId;
  control.name = config.name;
  control.required = true;

  if (!config.multiline) {
    control.type = config.type ?? 'text';
    if (config.min !== undefined) {
      control.min = config.min;
    }
    if (config.max !== undefined) {
      control.max = config.max;
    }
    if (config.step !== undefined) {
      control.step = config.step;
    }
  } else {
    control.rows = 4;
  }

  if (config.placeholder) {
    control.placeholder = config.placeholder;
  }

  wrapper.append(label, control);
  return { wrapper, control };
}

/**
 * Validate form input values on the client before submitting.
 * @param {Record<string, string>} values
 * @returns {{ error?: string, payload?: object }}
 */
function buildValidatedPayload(values) {
  const title = values.title.trim();
  const author = values.author.trim();
  const category = values.category.trim();
  const description = values.description.trim();
  const year = Number(values.year.trim());
  const pages = Number(values.pages.trim());

  if (!title) {
    return { error: 'Tytuł jest wymagany.' };
  }
  if (!author) {
    return { error: 'Autor jest wymagany.' };
  }
  if (!category) {
    return { error: 'Kategoria jest wymagana.' };
  }
  if (!values.year.trim() || !Number.isInteger(year) || year < 1 || year > 9999) {
    return { error: 'Rok wydania musi być liczbą całkowitą z zakresu 1–9999.' };
  }
  if (!values.pages.trim() || !Number.isInteger(pages) || pages < 1 || pages > 100000) {
    return { error: 'Liczba stron musi być dodatnią liczbą całkowitą.' };
  }
  if (!description) {
    return { error: 'Opis jest wymagany.' };
  }

  return {
    payload: {
      title,
      author,
      category,
      year,
      pages,
      description,
    },
  };
}

/**
 * Render Screen 3: the form to add a new catalog item.
 */
function renderAddView() {
  updateNavigation('add');
  appRoot.replaceChildren();

  const header = createElement('div', 'section-header');
  const title = createElement('h2', 'section-title', 'Dodaj nową pozycję');
  const backButton = createActionButton(
    'Powrót do listy',
    'btn',
    { action: 'back-to-list' },
    navigateToList,
  );
  header.append(title, backButton);

  const form = createElement('form', 'form-card');
  form.dataset.view = 'add';
  form.noValidate = true;

  const grid = createElement('div', 'form-grid');
  const fieldConfigs = [
    { name: 'title', label: 'Tytuł', placeholder: 'Np. Refaktoryzacja', fullWidth: true },
    { name: 'author', label: 'Autor', placeholder: 'Np. Martin Fowler' },
    { name: 'category', label: 'Kategoria', placeholder: 'Np. Inżynieria oprogramowania' },
    { name: 'year', label: 'Rok wydania', type: 'number', min: '1', max: '9999', step: '1', placeholder: 'Np. 2018' },
    { name: 'pages', label: 'Liczba stron', type: 'number', min: '1', max: '100000', step: '1', placeholder: 'Np. 448' },
    { name: 'description', label: 'Opis', multiline: true, fullWidth: true, placeholder: 'Krótki opis pozycji w katalogu…' },
  ];

  const controls = {};
  for (const config of fieldConfigs) {
    const { wrapper, control } = createFormField(config);
    controls[config.name] = control;
    grid.append(wrapper);
  }

  const errorMessage = createElement('p', 'error-message form-error');
  errorMessage.setAttribute('role', 'alert');

  const actions = createElement('div', 'form-actions');
  const submitButton = createElement('button', 'btn btn-primary', 'Zapisz pozycję');
  submitButton.type = 'submit';
  submitButton.dataset.action = 'submit-item';

  const cancelButton = createActionButton(
    'Anuluj',
    'btn',
    { action: 'cancel-add' },
    navigateToList,
  );
  actions.append(submitButton, cancelButton);

  form.append(grid, errorMessage, actions);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorMessage.textContent = '';

    const rawValues = {
      title: controls.title.value,
      author: controls.author.value,
      category: controls.category.value,
      year: controls.year.value,
      pages: controls.pages.value,
      description: controls.description.value,
    };

    const validation = buildValidatedPayload(rawValues);
    if (validation.error) {
      errorMessage.textContent = validation.error;
      return;
    }

    const submitRequestId = activeRequestId;
    submitButton.disabled = true;
    submitButton.textContent = 'Zapisywanie…';

    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.payload),
      });
      const payload = await response.json().catch(() => null);

      if (submitRequestId !== activeRequestId) {
        return;
      }

      if (!response.ok || !payload?.item?.id) {
        throw new Error(payload?.error || 'Nie udało się zapisać pozycji.');
      }

      navigateToDetail(payload.item.id);
    } catch (error) {
      if (submitRequestId !== activeRequestId) {
        return;
      }
      errorMessage.textContent = error.message || 'Wystąpił błąd podczas zapisywania pozycji.';
      submitButton.disabled = false;
      submitButton.textContent = 'Zapisz pozycję';
    }
  });

  appRoot.append(header, form);
  controls.title.focus();
}

async function renderCurrentRoute() {
  const requestId = ++activeRequestId;
  const route = parseRoute();

  if (route.view === 'list') {
    await loadListView(requestId);
    return;
  }

  if (route.view === 'add') {
    renderAddView();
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
  if (addNavButton) {
    addNavButton.addEventListener('click', navigateToAdd);
  }

  window.addEventListener('hashchange', () => {
    void renderCurrentRoute();
  });

  void renderCurrentRoute();
}

init();
