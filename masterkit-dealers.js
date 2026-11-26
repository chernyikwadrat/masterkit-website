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
  // Демо-пример для проверки длинных списков: десять адресов намеренно разной длины.
  const demoAddressVariants = [
    'ул. Тверская, 12',
    'Ленинградский проспект, 39, стр. 1',
    'ул. Большая Дмитровка, 18, корпус 2',
    'Кутузовский проспект, 45, торговая галерея, вход 3',
    'ул. Садовая-Кудринская, 11/2, помещение 4',
    'проспект Вернадского, 86Б, отдельный вход со двора',
    'ул. Нижняя Масловка, 28, строение 5, павильон 12',
    'ул. Большая Черёмушкинская, 25, корпус 3, этаж 1, секция 7',
    'ул. Академика Королёва, 13, строение 2, въезд со стороны улицы Цандера',
    'МКАД, 41-й километр, внешняя сторона, торговый комплекс «Автоград», линия B'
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
  const cityBrandCounts = [15, 12, 9, 7, 5, 3, 1, 14, 11, 8, 6, 4, 2, 13, 10];
  const demoDealers = baseDemoLocations.flatMap(([city, region, address, latitude, longitude], cityIndex) => {
    const brandCount = cityBrandCounts[cityIndex % cityBrandCounts.length];
    return networkDefinitions.slice(0, brandCount).map((network, brandIndex) => {
      const storeCount = (cityIndex === 0 || cityIndex === 1) && brandIndex === 0
        ? demoAddressVariants.length
        : ((cityIndex + brandIndex) % 3) + 1;
      return Array.from({ length: storeCount }, (_, storeIndex) => {
        const [latitudeOffset, longitudeOffset] = branchOffsets[(cityIndex + brandIndex + storeIndex) % branchOffsets.length];
        const branchAddress = storeCount === demoAddressVariants.length
          ? demoAddressVariants[storeIndex]
          : storeIndex === 0
            ? address
            : `${address}, вход ${storeIndex + 1}`;
        return {
          id: `dealer-${cityIndex + 1}-${brandIndex + 1}-${storeIndex + 1}`,
          name: network.name,
          city,
          region,
          address: branchAddress,
          website: network.website,
          type: brandIndex > 0 && brandIndex % 5 === 0 ? 'Розничные' : 'Оптовые',
          coordinates: [latitude + latitudeOffset, longitude + longitudeOffset],
          source: 'demo'
        };
      });
    }).flat();
  });
  const initialQuery = new URLSearchParams(window.location.search).get('q') || '';
  const state = { query: initialQuery, type: 'Оптовые', limit: 3, openCity: null, openDealerId: null };
  const input = document.querySelector('#dealer-search-input');
  const form = document.querySelector('#dealer-search-form');
  const list = document.querySelector('#dealer-list');
  const mapElement = document.querySelector('#dealer-open-map');
  const empty = document.querySelector('#dealer-empty');
  const reset = document.querySelector('#dealer-reset');
  const listCta = document.querySelector('#dealer-list-cta');
  const loadMore = document.querySelector('#dealer-load-more');
  const searchModes = document.querySelector('.dealer-search-modes');
  let hoveredDealerRow = null;
  let cityAccordionInitialized = false;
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
  const pluralize = (count, one, few, many) => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  };
  const countLabel = (count, one, few, many) => `${count} ${pluralize(count, one, few, many)}`;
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

  const dealerTableRow = ({city, network, dealer, cityRowSpan, networkRowSpan, cityStart, networkStart, isOpen, cityOpen}) => {
    const groupClass = [
      'mk-machine-row',
      'mk-machine-row--detail',
      networkStart ? (isOpen ? 'compat-group-open compat-group-open-row' : 'compat-group-collapsed') : isOpen ? 'compat-group-open-row' : '',
      cityStart ? 'brand-start' : '',
      isOpen && networkStart && !dealer ? 'compat-group-end' : ''
    ].filter(Boolean).join(' ');
    const cityCell = cityStart
      ? `<td class="compat-group compat-group-0" rowspan="${cityRowSpan}" data-label="Город"><button class="dealer-city-table__trigger dealer-city-table__trigger--cell" type="button" data-dealer-city-open="${escapeHtml(city)}" aria-expanded="${cityOpen}"><span>${escapeHtml(city)}</span><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button></td>`
      : '';
    const networkCell = networkStart ? `<td class="compat-group compat-group-1" rowspan="${networkRowSpan}" data-label="Сеть"><span class="compat-sticky-label mk-dealer-table__network">${escapeHtml(network.name)}</span></td>` : '';
    const contacts = networkStart && isOpen ? '<div class="dealer-table__contacts"><a href="mailto:info@masterkit.ru">info@masterkit.ru</a><a href="tel:+78005000519">+7 (800) 505 05 19</a></div>' : '';
    const address = dealer
      ? `<a class="mk-dealer-result__map-link" href="#map" data-map-dealer-id="${escapeHtml(dealer.id)}">${escapeHtml(dealer.address)}</a>`
      : '';
    const website = networkStart ? `<td class="compat-data" data-col="2" rowspan="${networkRowSpan}"><a class="mk-dealer-result__website" href="https://${escapeHtml(network.website)}" target="_blank" rel="noreferrer">${escapeHtml(network.website)}</a></td>` : '';
    const toggle = networkStart ? `<button class="mk-machine-row__toggle compat-group-toggle" type="button" data-dealer-open="${escapeHtml(network.id)}" aria-expanded="${isOpen}" aria-label="${isOpen ? 'Свернуть' : 'Раскрыть'} ${escapeHtml(network.name)}"><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button>` : '';
    const toggleCell = networkStart ? `<td class="compat-data" data-col="5" rowspan="${networkRowSpan}">${toggle}</td>` : '';
    const contactCell = networkStart ? `<td class="compat-data" data-col="3" rowspan="${networkRowSpan}">${contacts}</td>` : '';
    const rowKey = `${network.id}-${dealer?.id || 'summary'}`;
    return `<tr tabindex="0" class="${groupClass}" data-showcase-group="${escapeHtml(network.id)}" data-dealer-group="${escapeHtml(network.id)}" data-dealer-row-key="${escapeHtml(rowKey)}" data-dealer-city="${escapeHtml(city)}">${cityCell}${networkCell}${website}${contactCell}<td class="compat-data" data-col="4" data-label="Адрес">${address}</td>${toggleCell}</tr>`;
  };
  const dealerTable = (groups) => {
    const cityRows = groups.map((group) => {
      const isCityOpen = state.openCity === group.city;
      const cityRowSpan = group.networks.reduce((total, network) => total + (state.openDealerId === network.id ? network.dealers.length : 1), 0);
      const rows = [];
      let cityStart = true;
      group.networks.forEach((network) => {
        const isOpen = state.openDealerId === network.id;
        const visibleDealers = isOpen ? network.dealers : [null];
        visibleDealers.forEach((dealer, index) => {
          rows.push(dealerTableRow({ city: group.city, network, dealer, cityRowSpan, networkRowSpan: visibleDealers.length, cityStart, networkStart: index === 0, isOpen, cityOpen: isCityOpen }));
          cityStart = false;
        });
      });
      const cityToggle = `<tr class="dealer-city-table-header${isCityOpen ? ' is-open' : ''}" data-dealer-city="${escapeHtml(group.city)}"><td colspan="6"><button class="dealer-city-table__trigger" type="button" data-dealer-city-open="${escapeHtml(group.city)}" aria-expanded="${isCityOpen}"><span>${escapeHtml(group.city)}</span><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button></td></tr>`;
      return `<tbody class="compat-brand-block" data-brand="${escapeHtml(group.city)}">${isCityOpen ? rows.join('') : cityToggle}</tbody>`;
    }).join('');
    return `<div class="mk-machine-row-showcase__details-table dealer-table-wrap"><span class="mk-machine-row-showcase__hover-band dealer-table-hover-band" aria-hidden="true"></span><table class="compat-table mk-machine-row__table dealer-table body" aria-label="Список точек продаж"><colgroup><col><col><col><col><col><col></colgroup>${cityRows}</table></div>`;
  };
  const renderList = (groups) => {
    const visibleNetworks = groups.flatMap((group) => group.networks);
    if (!cityAccordionInitialized) {
      state.openCity = groups[0]?.city || null;
      cityAccordionInitialized = true;
    } else if (state.openCity && !groups.some((group) => group.city === state.openCity)) {
      state.openCity = groups[0]?.city || null;
    }
    const openCityNetworks = groups.find((group) => group.city === state.openCity)?.networks || [];
    if (state.openDealerId && !openCityNetworks.some((network) => network.id === state.openDealerId)) state.openDealerId = null;
    if (state.openDealerId && !visibleNetworks.some((network) => network.id === state.openDealerId)) state.openDealerId = null;
    list.innerHTML = groups.length ? dealerTable(groups) : '';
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
    state.openCity = null;
    state.openDealerId = null;
    cityAccordionInitialized = false;
    render();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    render();
  });
  input.addEventListener('input', () => {
    state.query = input.value;
    state.limit = 3;
    state.openCity = null;
    state.openDealerId = null;
    cityAccordionInitialized = false;
    render();
  });
  reset.addEventListener('click', () => {
    input.value = '';
    state.query = '';
    state.type = 'Оптовые';
    state.limit = 3;
    state.openCity = null;
    state.openDealerId = null;
    cityAccordionInitialized = false;
    render();
    input.focus();
  });
  loadMore?.addEventListener('click', () => {
    state.limit += 3;
    render();
  });
  const focusDealerOnMap = (dealerId) => {
    const dealer = demoDealers.find((item) => item.id === dealerId);
    if (!dealer || !openMap) return;
    document.querySelector('#map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    openMap.flyTo(dealer.coordinates, Math.max(openMap.getZoom(), 11), { duration: 0.6 });
    mapMarkers.find((marker) => marker._mkDealerId === dealerId)?.openPopup();
  };
  let dealerTableAnimationFrame = 0;
  let dealerTableAnimationCleanup = () => {};
  const cubicBezierProgress = (easing, progress) => {
    const values = easing.match(/[-+]?\d*\.?\d+/g)?.map(Number);
    if (!values || values.length !== 4) return progress;
    const [x1, y1, x2, y2] = values;
    const sample = (t, a, b) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
    let t = progress;
    for (let index = 0; index < 5; index += 1) {
      const x = sample(t, x1, x2) - progress;
      const derivative = 3 * (1 - t) ** 2 * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t ** 2 * (1 - x2);
      if (Math.abs(derivative) < 0.0001) break;
      t = Math.min(1, Math.max(0, t - x / derivative));
    }
    return sample(t, y1, y2);
  };
  const animateDealerCityChange = (nextCity) => {
    const currentTable = list.querySelector('.dealer-table-wrap');
    const previousCity = state.openCity;
    const fromHeight = currentTable?.getBoundingClientRect().height || 0;
    state.openCity = nextCity;
    state.openDealerId = null;
    const allDealers = filteredDealers();
    const dealerGroups = groupDealersByCity(allDealers);
    const visibleGroups = dealerGroups.slice(0, state.limit);
    const nextMarkupHost = document.createElement('div');
    nextMarkupHost.innerHTML = dealerTable(visibleGroups);
    const nextTable = nextMarkupHost.firstElementChild;
    if (!currentTable || !nextTable) {
      render();
      return;
    }
    const isClosing = Boolean(previousCity) && !nextCity;
    const previousMarkup = currentTable.innerHTML;
    currentTable.innerHTML = nextTable.innerHTML;
    renderMap(allDealers);
    syncSearchModes();
    const toHeight = currentTable.getBoundingClientRect().height;
    if (isClosing) currentTable.innerHTML = previousMarkup;
    cancelAnimationFrame(dealerTableAnimationFrame);
    dealerTableAnimationCleanup();
    if (Math.abs(fromHeight - toHeight) < 1) {
      if (isClosing) currentTable.innerHTML = nextTable.innerHTML;
      return;
    }
    const durationToken = nextCity ? '--mk-motion-accordion' : '--mk-motion-accordion-close';
    const rootStyles = getComputedStyle(document.documentElement);
    const duration = rootStyles.getPropertyValue(durationToken).trim();
    const easing = rootStyles.getPropertyValue(nextCity ? '--mk-ease-accordion' : '--mk-ease-accordion-close').trim();
    const durationMs = Number.parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000);
    if (!Number.isFinite(durationMs) || durationMs <= 0 || !easing) {
      currentTable.innerHTML = nextTable.innerHTML;
      return;
    }
    currentTable.style.overflow = 'hidden';
    currentTable.style.willChange = 'height';
    currentTable.style.height = `${fromHeight}px`;
    currentTable.offsetHeight;
    const startedAt = performance.now();
    const finish = () => {
      if (isClosing) currentTable.innerHTML = nextTable.innerHTML;
      currentTable.style.height = '';
      currentTable.style.overflow = '';
      currentTable.style.willChange = '';
      dealerTableAnimationCleanup = () => {};
    };
    dealerTableAnimationCleanup = finish;
    const tick = (now) => {
      const progress = Math.min(1, (now - startedAt) / durationMs);
      const eased = cubicBezierProgress(easing, progress);
      currentTable.style.height = `${fromHeight + ((toHeight - fromHeight) * eased)}px`;
      if (progress < 1) dealerTableAnimationFrame = requestAnimationFrame(tick);
      else finish();
    };
    dealerTableAnimationFrame = requestAnimationFrame(tick);
  };
  const animateDealerTableChange = (nextOpenId, nextOpenCity = state.openCity) => {
    const currentTable = list.querySelector('.dealer-table-wrap');
    const fromHeight = currentTable?.getBoundingClientRect().height || 0;
    const previousMarkup = currentTable?.innerHTML || '';
    const wasOpen = Boolean(state.openDealerId);
    state.openDealerId = nextOpenId;
    state.openCity = nextOpenCity;
    const allDealers = filteredDealers();
    const dealerGroups = groupDealersByCity(allDealers);
    const visibleGroups = dealerGroups.slice(0, state.limit);
    const nextMarkupHost = document.createElement('div');
    nextMarkupHost.innerHTML = dealerTable(visibleGroups);
    const nextTable = nextMarkupHost.firstElementChild;
    if (!currentTable || !nextTable) {
      render();
      return;
    }
    const isClosing = wasOpen && !nextOpenId;
    const oldRowRects = new Map([...currentTable.querySelectorAll('tr[data-dealer-row-key]')].map((row) => [row.dataset.dealerRowKey, row.getBoundingClientRect()]));
    currentTable.innerHTML = nextTable.innerHTML;
    renderMap(allDealers);
    syncSearchModes();
    const toHeight = currentTable.getBoundingClientRect().height;
    const nextRowRects = new Map([...currentTable.querySelectorAll('tr[data-dealer-row-key]')].map((row) => [row.dataset.dealerRowKey, row.getBoundingClientRect()]));
    if (isClosing) currentTable.innerHTML = previousMarkup;
    if (Math.abs(fromHeight - toHeight) < 1) {
      if (isClosing) currentTable.innerHTML = nextTable.innerHTML;
      return;
    }
    const durationToken = nextOpenId ? '--mk-motion-accordion' : '--mk-motion-accordion-close';
    const duration = getComputedStyle(document.documentElement).getPropertyValue(durationToken).trim();
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--mk-ease-accordion').trim();
    if (!duration || !easing) {
      currentTable.innerHTML = nextTable.innerHTML;
      return;
    }
    const durationMs = Number.parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000);
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      currentTable.innerHTML = nextTable.innerHTML;
      return;
    }
    cancelAnimationFrame(dealerTableAnimationFrame);
    dealerTableAnimationCleanup();
    currentTable.style.overflow = 'hidden';
    currentTable.style.willChange = 'height';
    currentTable.style.height = `${fromHeight}px`;
    currentTable.offsetHeight;
    const contentTargets = [...currentTable.querySelectorAll('.compat-group-open-row .dealer-table__contacts, .compat-group-open-row .mk-dealer-result__map-link')];
    const contentShift = getComputedStyle(document.documentElement).getPropertyValue('--mk-space-8').trim() || '0px';
    contentTargets.forEach((target) => {
      target.style.opacity = isClosing ? '1' : '0';
      target.style.transform = isClosing ? 'translateY(0)' : `translateY(${contentShift})`;
    });
    currentTable.offsetHeight;
    const rowTargets = [...currentTable.querySelectorAll('tr[data-dealer-row-key]')].map((row) => {
      const oldRect = oldRowRects.get(row.dataset.dealerRowKey);
      const nextRect = nextRowRects.get(row.dataset.dealerRowKey);
      const initialOffset = isClosing
        ? 0
        : oldRect && nextRect ? oldRect.top - nextRect.top : Number.parseFloat(contentShift) || 0;
      const finalOffset = isClosing && oldRect && nextRect ? nextRect.top - oldRect.top : 0;
      row.style.transform = `translateY(${initialOffset}px)`;
      return { row, initialOffset, finalOffset };
    });
    const startedAt = performance.now();
    const finish = () => {
      if (isClosing) currentTable.innerHTML = nextTable.innerHTML;
      currentTable.style.height = '';
      currentTable.style.overflow = '';
      currentTable.style.willChange = '';
      currentTable.querySelectorAll('.dealer-table__contacts, .mk-dealer-result__map-link').forEach((target) => {
        target.style.opacity = '';
        target.style.transform = '';
      });
      rowTargets.forEach(({row}) => { row.style.transform = ''; });
      dealerTableAnimationCleanup = () => {};
    };
    dealerTableAnimationCleanup = finish;
    const tick = (now) => {
      const progress = Math.min(1, (now - startedAt) / durationMs);
      const eased = cubicBezierProgress(easing, progress);
      const height = fromHeight + ((toHeight - fromHeight) * eased);
      currentTable.style.height = `${height}px`;
      contentTargets.forEach((target) => {
        const contentProgress = isClosing ? 1 - eased : eased;
        target.style.opacity = `${contentProgress}`;
        target.style.transform = `translateY(${contentShift.replace(/[^0-9.\-]/g, '') * (1 - contentProgress)}px)`;
      });
      rowTargets.forEach(({row, initialOffset, finalOffset}) => {
        row.style.transform = `translateY(${initialOffset + ((finalOffset - initialOffset) * eased)}px)`;
      });
      if (progress < 1) {
        dealerTableAnimationFrame = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };
    dealerTableAnimationFrame = requestAnimationFrame(tick);
  };
  list.addEventListener('click', (event) => {
    const cityTrigger = event.target.closest('[data-dealer-city-open]');
    if (cityTrigger) {
      const city = cityTrigger.dataset.dealerCityOpen;
      const nextCity = state.openCity === city ? null : city;
      animateDealerCityChange(nextCity);
      return;
    }
    const mapButton = event.target.closest('[data-map-dealer-id]');
    if (mapButton) {
      event.preventDefault();
      focusDealerOnMap(mapButton.dataset.mapDealerId);
      return;
    }
    if (event.target.closest('a')) return;
    const row = event.target.closest('tr[data-dealer-group]');
    const trigger = event.target.closest('[data-dealer-open]') || row?.querySelector('[data-dealer-open]');
    if (!row || !trigger) return;
    const openingId = trigger.dataset.dealerOpen;
    animateDealerTableChange(state.openDealerId === openingId ? null : openingId);
  });
  list.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target.closest('button, a')) return;
    const row = event.target.closest('tr[data-dealer-group]');
    const trigger = row?.querySelector('[data-dealer-open]');
    if (!row || !trigger) return;
    event.preventDefault();
    const openingId = trigger.dataset.dealerOpen;
    animateDealerTableChange(state.openDealerId === openingId ? null : openingId);
  });
  list.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const row = event.target.closest?.('tr[data-dealer-group]');
    const tableWrap = event.target.closest?.('.dealer-table-wrap');
    const hoverBand = tableWrap?.querySelector('.dealer-table-hover-band');
    if (!row || !tableWrap || !hoverBand) return;
    hoveredDealerRow?.classList.remove('is-hovered');
    hoveredDealerRow = row;
    row.classList.add('is-hovered');
    const rowRect = row.getBoundingClientRect();
    const wrapRect = tableWrap.getBoundingClientRect();
    hoverBand.style.insetBlockStart = `${rowRect.top - wrapRect.top}px`;
    hoverBand.style.height = `${rowRect.height}px`;
    hoverBand.classList.add('is-visible');
  });
  list.addEventListener('pointerleave', () => {
    hoveredDealerRow?.classList.remove('is-hovered');
    hoveredDealerRow = null;
    list.querySelector('.dealer-table-hover-band')?.classList.remove('is-visible');
  });
  listCta.addEventListener('click', () => document.querySelector('#list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  render();
  initOpenMap();
})();
