(function () {
  const page = document.querySelector('.dealers-page');
  if (!page) return;

  // Demo boundary: replace this array with the verified dealer registry/API response.
  const baseDemoLocations = [
    ['Москва', 'Центральный', 'ул. Тверская, 12', 55.7558, 37.6173],
    ['Санкт-Петербург', 'Северо-Западный', 'Невский проспект, 28', 59.9343, 30.3351],
    ['Казань', 'Приволжский', 'ул. Баумана, 19', 55.7879, 49.1233],
    ['Нижний Новгород', 'Приволжский', 'ул. Большая Покровская, 35', 56.3269, 44.0059],
    ['Екатеринбург', 'Уральский', 'ул. Вайнера, 16', 56.8389, 60.6057],
    ['Новосибирск', 'Сибирский', 'Красный проспект, 25', 55.0302, 82.9204],
    ['Самара', 'Приволжский', 'ул. Ленинградская, 18', 53.1959, 50.1002],
    ['Омск', 'Сибирский', 'ул. Гагарина, 14', 54.9885, 73.3242],
    ['Ростов-на-Дону', 'Южный', 'Большая Садовая, 48', 47.2357, 39.7015],
    ['Уфа', 'Приволжский', 'ул. Ленина, 26', 54.7388, 55.9721],
    ['Красноярск', 'Сибирский', 'проспект Мира, 52', 56.0153, 92.8932],
    ['Воронеж', 'Центральный', 'проспект Революции, 29', 51.6608, 39.2003],
    ['Пермь', 'Уральский', 'ул. Ленина, 45', 58.0105, 56.2502],
    ['Волгоград', 'Южный', 'проспект Ленина, 31', 48.7071, 44.5169],
    ['Краснодар', 'Южный', 'ул. Красная, 58', 45.0355, 38.9753],
    ['Саратов', 'Приволжский', 'проспект Кирова, 22', 51.5336, 46.0343],
    ['Тюмень', 'Уральский', 'ул. Республики, 40', 57.153, 65.5343],
    ['Тольятти', 'Приволжский', 'ул. Юбилейная, 31', 53.5078, 49.4204],
    ['Ижевск', 'Приволжский', 'ул. Пушкинская, 268', 56.8527, 53.2115],
    ['Барнаул', 'Сибирский', 'проспект Ленина, 61', 53.3474, 83.7783],
    ['Ульяновск', 'Приволжский', 'ул. Гончарова, 30', 54.3142, 48.4031],
    ['Иркутск', 'Сибирский', 'ул. Карла Маркса, 28', 52.2864, 104.2807],
    ['Хабаровск', 'Дальневосточный', 'ул. Муравьёва-Амурского, 15', 48.4802, 135.0719],
    ['Ярославль', 'Центральный', 'ул. Свободы, 12', 57.6261, 39.8845],
    ['Владивосток', 'Дальневосточный', 'Светланская, 33', 43.1155, 131.8855],
    ['Махачкала', 'Северо-Кавказский', 'ул. Дахадаева, 43', 42.9849, 47.5047],
    ['Томск', 'Сибирский', 'проспект Ленина, 76', 56.4846, 84.9482],
    ['Оренбург', 'Приволжский', 'ул. Советская, 46', 51.7682, 55.0969],
    ['Кемерово', 'Сибирский', 'проспект Советский, 38', 55.3551, 86.0872],
    ['Новокузнецк', 'Сибирский', 'проспект Металлургов, 34', 53.7596, 87.1216],
    ['Рязань', 'Центральный', 'Первомайский проспект, 54', 54.6296, 39.7417],
    ['Астрахань', 'Южный', 'ул. Кирова, 19', 46.3479, 48.0336],
    ['Набережные Челны', 'Приволжский', 'проспект Мира, 24', 55.7436, 52.3959],
    ['Пенза', 'Приволжский', 'ул. Московская, 29', 53.195, 45.0183],
    ['Липецк', 'Центральный', 'ул. Советская, 17', 52.6088, 39.5992],
    ['Киров', 'Приволжский', 'ул. Воровского, 43', 58.6036, 49.6679],
    ['Чебоксары', 'Приволжский', 'проспект Ленина, 12', 56.1439, 47.2489],
    ['Калининград', 'Северо-Западный', 'проспект Мира, 35', 54.7104, 20.4522],
    ['Тула', 'Центральный', 'проспект Ленина, 42', 54.1931, 37.6173],
    ['Сочи', 'Южный', 'Курортный проспект, 18', 43.5855, 39.7231],
    ['Курск', 'Центральный', 'ул. Ленина, 22', 51.7304, 36.1926],
    ['Ставрополь', 'Северо-Кавказский', 'проспект Карла Маркса, 15', 45.0445, 41.9691],
    ['Улан-Удэ', 'Сибирский', 'ул. Ленина, 30', 51.8335, 107.584],
    ['Магнитогорск', 'Уральский', 'проспект Ленина, 55', 53.4072, 58.9791],
    ['Брянск', 'Центральный', 'ул. Фокина, 31', 53.2436, 34.3634],
    ['Иваново', 'Центральный', 'проспект Ленина, 14', 56.9995, 40.9728],
    ['Белгород', 'Центральный', 'Гражданский проспект, 38', 50.5954, 36.5873],
    ['Сургут', 'Уральский', 'проспект Ленина, 22', 61.254, 73.3962],
    ['Владимир', 'Центральный', 'Большая Московская, 19', 56.1291, 40.4066],
    ['Архангельск', 'Северо-Западный', 'проспект Чумбарова-Лучинского, 9', 64.5393, 40.5187],
    ['Мурманск', 'Северо-Западный', 'проспект Ленина, 82', 68.9707, 33.0749],
    ['Петрозаводск', 'Северо-Западный', 'проспект Ленина, 14', 61.7891, 34.3595],
    ['Великий Новгород', 'Северо-Западный', 'ул. Большая Московская, 32', 58.521, 31.2756],
    ['Псков', 'Северо-Западный', 'Октябрьский проспект, 27', 57.8136, 28.3496],
    ['Смоленск', 'Центральный', 'ул. Октябрьской революции, 4', 54.7826, 32.0453],
    ['Орёл', 'Центральный', 'ул. Ленина, 17', 52.9685, 36.0692],
    ['Тамбов', 'Центральный', 'ул. Советская, 106', 52.7212, 41.4523],
    ['Кострома', 'Центральный', 'проспект Мира, 4', 57.7679, 40.9269],
    ['Вологда', 'Северо-Западный', 'ул. Мира, 8', 59.2205, 39.8915],
    ['Череповец', 'Северо-Западный', 'Советский проспект, 39', 59.1269, 37.9097],
    ['Саранск', 'Приволжский', 'ул. Советская, 22', 54.1838, 45.1749],
    ['Йошкар-Ола', 'Приволжский', 'ул. Первомайская, 114', 56.6316, 47.8862],
    ['Орск', 'Уральский', 'проспект Ленина, 29', 51.2293, 58.4752],
    ['Курган', 'Уральский', 'ул. Гоголя, 11', 55.4649, 65.3483],
    ['Челябинск', 'Уральский', 'проспект Ленина, 54', 55.1644, 61.4368],
    ['Нижневартовск', 'Уральский', 'ул. Ленина, 8', 60.9397, 76.5696],
    ['Ноябрьск', 'Уральский', 'ул. Советская, 73', 63.2018, 75.4511],
    ['Якутск', 'Дальневосточный', 'проспект Ленина, 8', 62.0355, 129.6755],
    ['Благовещенск', 'Дальневосточный', 'ул. Ленина, 108', 50.2906, 127.5272],
    ['Южно-Сахалинск', 'Дальневосточный', 'Коммунистический проспект, 39', 46.9591, 142.738],
    ['Абакан', 'Сибирский', 'проспект Ленина, 67', 53.7212, 91.4424],
    ['Кызыл', 'Сибирский', 'ул. Ленина, 32', 51.7191, 94.4378],
    ['Чита', 'Сибирский', 'ул. Ленина, 41', 52.034, 113.4994]
  ];
  const branchOffsets = [
    [0.085, 0.11], [-0.095, 0.075], [0.07, -0.12], [-0.075, -0.095]
  ];
  // Для визуальной проверки списка каждому городу назначается своё количество сетей.
  // Первые 15 городов дают полный диапазон 1–15, дальше последовательность повторяется.
  const networkDefinitions = [
    { name: 'АвтоСпутник', website: 'admikado.com' },
    { name: 'Мастер-Авто', website: 'masterkit.ru' },
    { name: 'ДетальМаркет', website: 'masterkit.it' },
    { name: 'АвтоПрофи', website: 'autoprofi.ru' },
    { name: 'АвтоДок', website: 'autodoc.ru' },
    { name: 'Exist', website: 'exist.ru' },
    { name: 'ЕвроАвто', website: 'euroauto.ru' },
    { name: 'Росско', website: 'rossko.ru' },
    { name: 'АвтоТрейд', website: 'autotrade.su' },
    { name: 'Партс.ру', website: 'parts.ru' },
    { name: 'АвтоРусь', website: 'avtorus.ru' },
    { name: 'АвтоALL', website: 'avtoall.ru' },
    { name: 'Автопитер', website: 'autopiter.ru' },
    { name: 'Армтек', website: 'armtek.ru' },
    { name: 'МоторЛэнд', website: 'motorland.ru' },
    { name: 'Запчасть-Сервис', website: 'zapchast-service.ru' }
  ];
  const demoDealers = baseDemoLocations.flatMap(([city, region, address, latitude, longitude], cityIndex) => {
    const brandCount = (cityIndex % networkDefinitions.length) + 1;
    return networkDefinitions.slice(0, brandCount).map((network, brandIndex) => {
      const [latitudeOffset, longitudeOffset] = branchOffsets[(cityIndex + brandIndex) % branchOffsets.length];
      return {
        id: `dealer-${cityIndex + 1}-${brandIndex + 1}`,
        name: network.name,
        city,
        region,
        address: `${address}, точка продаж ${brandIndex + 1}`,
        website: network.website,
        type: brandIndex > 0 && brandIndex % 5 === 0 ? 'Розничные' : 'Оптовые',
        coordinates: [latitude + latitudeOffset, longitude + longitudeOffset],
        source: 'demo'
      };
    });
  });
  const initialQuery = new URLSearchParams(window.location.search).get('q') || '';
  const state = { query: initialQuery, type: 'Оптовые', limit: 3, openDealerId: null };
  const input = document.querySelector('#dealer-search-input');
  const form = document.querySelector('#dealer-search-form');
  const list = document.querySelector('#dealer-list');
  const mapElement = document.querySelector('#dealer-open-map');
  const empty = document.querySelector('#dealer-empty');
  const reset = document.querySelector('#dealer-reset');
  const listCta = document.querySelector('#dealer-list-cta');
  const loadMore = document.querySelector('#dealer-load-more');
  const searchModes = document.querySelector('.dealer-search-modes');
  if (!input || !form || !list || !empty || !reset || !listCta) return;

  input.value = initialQuery;
  const searchContainer = input.closest('.mk-catalog-search');
  const searchPlaceholder = searchContainer?.querySelector('.search-input-placeholder');
  const syncCanonicalSearchState = () => {
    const hasValue = Boolean(input.value);
    searchContainer?.toggleAttribute('data-has-value', hasValue);
    searchPlaceholder?.classList.toggle('is-hidden', hasValue || document.activeElement === input);
  };
  input.addEventListener('focus', syncCanonicalSearchState);
  input.addEventListener('blur', syncCanonicalSearchState);
  input.addEventListener('input', syncCanonicalSearchState);
  syncCanonicalSearchState();

  const escapeHtml = (value) => String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  const normalize = (value) => String(value || '').trim().toLocaleLowerCase('ru');
  const matches = (dealer) => {
    const typeMatch = dealer.type === state.type;
    const query = normalize(state.query);
    const textMatch = !query || [dealer.name, dealer.city, dealer.address, dealer.website].some((value) => normalize(value).includes(query));
    return typeMatch && textMatch;
  };
  const filteredDealers = () => demoDealers.filter(matches);
  const groupDealersByCity = (dealers) => {
    const groups = new Map();
    dealers.forEach((dealer) => {
      const group = groups.get(dealer.city) || { city: dealer.city, networks: [] };
      let network = group.networks.find((item) => item.name === dealer.name);
      if (!network) {
        network = { id: `network-${dealer.id}`, name: dealer.name, website: dealer.website, dealers: [] };
        group.networks.push(network);
      }
      network.dealers.push(dealer);
      groups.set(dealer.city, group);
    });
    return [...groups.values()];
  };

  const syncSearchModes = () => {
    searchModes?.querySelectorAll('[data-dealer-type]').forEach((button) => {
      const active = button.dataset.dealerType === state.type;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
  };

  let openMap = null;
  let mapMarkers = [];

  const syncOpenMapMarkers = (dealers) => {
    if (!openMap || !window.L) return;
    mapMarkers.forEach((marker) => marker.remove());
    mapMarkers = dealers.filter((dealer) => Array.isArray(dealer.coordinates)).map((dealer) => {
      const marker = window.L.marker(dealer.coordinates, {
        icon: window.L.divIcon({ className: 'dealer-map-marker-wrap', html: '<span class="dealer-map-marker"></span>', iconSize: [16, 16], iconAnchor: [8, 8] })
      }).bindPopup(`<div class="dealer-map-popup"><strong class="body">${escapeHtml(dealer.name)}</strong><span class="body">Демо-адрес</span><span class="body">${escapeHtml(dealer.city)}, ${escapeHtml(dealer.address)}</span><span class="body">${escapeHtml(dealer.website)}</span></div>`);
      marker._mkDealerId = dealer.id;
      marker.addTo(openMap);
      return marker;
    });
  };

  const renderMap = (dealers) => {
    syncOpenMapMarkers(dealers);
  };

  const initOpenMap = () => {
    if (!mapElement || !window.L) return;
    const center = (mapElement.dataset.mapCenter || '61,95').split(',').map(Number);
    const zoom = Number(mapElement.dataset.mapZoom || 3.2);
    openMap = window.L.map(mapElement, { zoomControl: false, scrollWheelZoom: false, attributionControl: true }).setView(center, zoom);
    window.L.control.zoom({ position: 'bottomright' }).addTo(openMap);
    const tileLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' }).addTo(openMap);
    tileLayer.once('load', () => mapElement.classList.add('is-live'));
    syncOpenMapMarkers(filteredDealers());
  };

  const dealerDetail = (network) => {
    const firstDealer = network.dealers[0];
    return `<div class="body mk-dealer-result__details" role="group" aria-label="Адреса сети ${escapeHtml(network.name)} в городе ${escapeHtml(firstDealer.city)}"><div class="mk-dealer-result__address"><a class="mk-dealer-result__map-link" href="#map" data-map-dealer-id="${escapeHtml(firstDealer.id)}">Адреса магазинов</a></div><div class="mk-dealer-result__contact"><a href="mailto:info@masterkit.ru">info@masterkit.ru</a><a href="tel:+78005000519">+7 (800) 505 05 19</a></div></div>`;
  };
  const dealerResultRow = (network, city, showCity) => {
    const isOpen = state.openDealerId === network.id;
    const showRowCity = showCity || isOpen;
    return `<article class="mk-dealer-result${showCity ? ' mk-dealer-result--group-start' : ''}${isOpen ? ' is-open' : ''}" data-dealer-id="${escapeHtml(network.id)}" data-dealer-city="${escapeHtml(city)}"><button class="mk-disclosure-trigger body mk-dealer-result__trigger" type="button" data-dealer-open="${escapeHtml(network.id)}" aria-controls="dealer-detail-${escapeHtml(network.id)}" aria-expanded="${isOpen}"><span class="mk-dealer-result__city">${showRowCity ? escapeHtml(city) : '<span aria-hidden="true">&nbsp;</span>'}</span><span class="mk-dealer-result__name">${escapeHtml(network.name)}</span><span class="mk-disclosure-icon" aria-hidden="true">${isOpen ? '−' : '+'}</span></button><div class="mk-disclosure-panel mk-disclosure-panel--no-fade mk-dealer-result__details-row" id="dealer-detail-${escapeHtml(network.id)}"${isOpen ? '' : ' hidden'} aria-hidden="${!isOpen}">${dealerDetail(network)}</div><a class="body mk-dealer-result__website" href="https://${escapeHtml(network.website)}" target="_blank" rel="noreferrer">${escapeHtml(network.website)}</a></article>`;
  };
  const renderList = (groups) => {
    const visibleNetworks = groups.flatMap((group) => group.networks);
    if (state.openDealerId && !visibleNetworks.some((network) => network.id === state.openDealerId)) state.openDealerId = null;
    list.innerHTML = groups.length
      ? groups.map((group) => `<section class="dealer-city-group" aria-label="Точки продаж в городе ${escapeHtml(group.city)}"><div class="dealer-results">${group.networks.map((network, index) => dealerResultRow(network, group.city, index === 0)).join('')}</div></section>`).join('')
      : '';
    const hasResults = visibleNetworks.length > 0;
    list.hidden = !hasResults;
    empty.hidden = hasResults;
    if (loadMore) loadMore.hidden = !hasResults || groups.length >= groupDealersByCity(filteredDealers()).length;
  };

  const render = () => {
    const allDealers = filteredDealers();
    const dealerGroups = groupDealersByCity(allDealers);
    const visibleGroups = dealerGroups.slice(0, state.limit);
    syncSearchModes();
    renderMap(allDealers);
    renderList(visibleGroups);
  };

  searchModes?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-dealer-type]');
    if (!button) return;
    state.type = button.dataset.dealerType;
    state.limit = 3;
    state.openDealerId = null;
    render();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    render();
  });
  input.addEventListener('input', () => {
    state.query = input.value;
    state.limit = 3;
    state.openDealerId = null;
    render();
  });
  reset.addEventListener('click', () => {
    input.value = '';
    state.query = '';
    state.type = 'Оптовые';
    state.limit = 3;
    state.openDealerId = null;
    render();
    input.focus();
  });
  loadMore?.addEventListener('click', () => {
    state.limit = Number.POSITIVE_INFINITY;
    render();
    loadMore.hidden = true;
  });
  const setDealerRowState = (item, isOpen) => {
    const detailRow = item.querySelector('.mk-dealer-result__details-row');
    const panel = detailRow;
    const trigger = item.querySelector('.mk-dealer-result__trigger');
    const disclosure = trigger?.querySelector('.mk-disclosure-icon');
    if (!detailRow || !panel || !trigger) return;
    const syncDisclosure = (open) => {
      if (!disclosure) return;
      disclosure.textContent = open ? '−' : '+';
      disclosure.classList.remove('is-open');
    };
    const syncCity = (open) => {
      const city = item.querySelector('.mk-dealer-result__city');
      if (!city || item.classList.contains('mk-dealer-result--group-start')) return;
      city.textContent = open ? item.dataset.dealerCity : '';
      city.toggleAttribute('aria-hidden', !open);
    };
    const open = () => {
      trigger.setAttribute('aria-expanded', 'true');
      syncDisclosure(true);
      syncCity(true);
      window.MasterKitComponents?.setPanelState(panel, true, false, () => item.classList.add('is-open'));
    };
    const close = () => {
      trigger.setAttribute('aria-expanded', 'false');
      syncDisclosure(false);
      syncCity(false);
      window.MasterKitComponents?.setPanelState(panel, false, false, () => item.classList.remove('is-open'));
    };
    if (isOpen) open(); else close();
  };
  const focusDealerOnMap = (dealerId) => {
    const dealer = demoDealers.find((item) => item.id === dealerId);
    if (!dealer || !openMap) return;
    document.querySelector('#map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    openMap.flyTo(dealer.coordinates, Math.max(openMap.getZoom(), 11), { duration: 0.6 });
    mapMarkers.find((marker) => marker._mkDealerId === dealerId)?.openPopup();
  };
  list.addEventListener('click', (event) => {
    const mapButton = event.target.closest('[data-map-dealer-id]');
    if (mapButton) {
      event.preventDefault();
      focusDealerOnMap(mapButton.dataset.mapDealerId);
      return;
    }
    const trigger = event.target.closest('[data-dealer-open]');
    if (!trigger) return;
    const item = trigger.closest('.mk-dealer-result');
    const openingId = trigger.dataset.dealerOpen;
    const wasOpen = state.openDealerId === openingId;
    const openItem = list.querySelector('.mk-dealer-result.is-open');
    if (openItem && openItem !== item) setDealerRowState(openItem, false);
    state.openDealerId = wasOpen ? null : openingId;
    setDealerRowState(item, !wasOpen);
  });
  listCta.addEventListener('click', () => document.querySelector('#list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  render();
  initOpenMap();
})();
