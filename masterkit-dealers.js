(function () {
  const page = document.querySelector('.dealers-page');
  if (!page) return;

  // Demo boundary: replace this array with the verified dealer registry/API response.
  const demoDealers = [
    { name: 'АвтоСпутник', city: 'Москва', region: 'Центральный', website: 'admikado.com', source: 'demo' }
  ];
  const regions = ['Все разделы', 'Центральный', 'Северо-Западный', 'Приволжский', 'Уральский', 'Сибирский'];
  const initialQuery = new URLSearchParams(window.location.search).get('q') || '';
  const state = { query: initialQuery, region: 'Все разделы' };
  const input = document.querySelector('#dealer-search-input');
  const clearButton = document.querySelector('#dealer-search-clear');
  const form = document.querySelector('#dealer-search-form');
  const tabs = document.querySelector('#dealer-tabs');
  const list = document.querySelector('#dealer-list');
  const mapCards = document.querySelector('#map-cards');
  const empty = document.querySelector('#dealer-empty');
  const status = document.querySelector('#directory-status');
  const reset = document.querySelector('#dealer-reset');
  const listCta = document.querySelector('#dealer-list-cta');
  if (!input || !clearButton || !form || !tabs || !list || !mapCards || !empty || !status || !reset || !listCta) return;

  input.value = initialQuery;

  const escapeHtml = (value) => String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  const normalize = (value) => String(value || '').trim().toLocaleLowerCase('ru');
  const matches = (dealer) => {
    const regionMatch = state.region === 'Все разделы' || dealer.region === state.region;
    const query = normalize(state.query);
    const textMatch = !query || [dealer.name, dealer.city, dealer.region, dealer.website].some((value) => normalize(value).includes(query));
    return regionMatch && textMatch;
  };
  const filteredDealers = () => demoDealers.filter(matches);
  const dealerLabel = (count) => `${count} ${count === 1 ? 'точка' : 'точек'} в демонстрационном наборе`;

  const renderTabs = () => {
    tabs.innerHTML = regions.map((region) => {
      const active = state.region === region;
      const count = region === 'Все разделы' ? demoDealers.length : demoDealers.filter((dealer) => dealer.region === region).length;
      const unavailable = region !== 'Все разделы' && count === 0;
      return `<button class="mk-tag${active ? ' mk-tag--active' : ''}${unavailable ? ' is-disabled' : ''}" type="button" role="tab" aria-selected="${active}" aria-controls="dealer-list" data-region="${escapeHtml(region)}"${unavailable ? ' aria-disabled="true"' : ''}>${escapeHtml(region)}${unavailable ? '' : ` <span aria-hidden="true">${count}</span>`}</button>`;
    }).join('');
  };

  const renderMap = (dealers) => {
    mapCards.innerHTML = dealers.length
      ? dealers.slice(0, 5).map((dealer) => `<article class="map-card"><strong>${escapeHtml(dealer.name)}</strong><span class="map-card-region">${escapeHtml(dealer.city)}, ${escapeHtml(dealer.region)}</span><span class="map-card-source">${escapeHtml(dealer.website)}</span><span class="map-card-demo">Демонстрационная точка</span></article>`).join('')
      : '<p class="map-empty">По текущему запросу точек нет</p>';
  };

  const renderList = (dealers) => {
    list.innerHTML = dealers.length
      ? `<div class="dealer-list-heading" aria-hidden="true"><span>Город и регион</span><span>Продавец</span><span>Сайт</span></div>${dealers.map((dealer) => `<article class="dealer-row"><span class="city">${escapeHtml(dealer.city)}<span class="dealer-meta">${escapeHtml(dealer.region)}</span></span><strong class="dealer-name">${escapeHtml(dealer.name)}<span class="dealer-demo">Демо-данные</span></strong><a href="https://${escapeHtml(dealer.website)}" target="_blank" rel="noreferrer">${escapeHtml(dealer.website)} <span aria-hidden="true">↗</span></a></article>`).join('')}`
      : '';
    const hasResults = dealers.length > 0;
    list.hidden = !hasResults;
    empty.hidden = hasResults;
    status.textContent = hasResults ? dealerLabel(dealers.length) : 'По вашему запросу ничего не найдено';
  };

  const render = () => {
    const dealers = filteredDealers();
    renderTabs();
    renderMap(dealers);
    renderList(dealers);
    clearButton.hidden = !state.query;
  };

  tabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-region]');
    if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;
    state.region = button.dataset.region;
    render();
  });
  input.addEventListener('input', () => {
    state.query = input.value;
    render();
  });
  clearButton.addEventListener('click', () => {
    input.value = '';
    state.query = '';
    input.focus();
    render();
  });
  reset.addEventListener('click', () => {
    input.value = '';
    state.query = '';
    state.region = 'Все разделы';
    render();
    input.focus();
  });
  listCta.addEventListener('click', () => document.querySelector('#list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  render();
})();
