export function mountDealers(dealerDirectory) {
  const page = document.querySelector('.dealers-page');
  if (!page) return;

  const urlParams = new URLSearchParams(window.location.search);
  const initialQuery = urlParams.get('q') || '';
  const initialType = urlParams.get('type') === 'Розничные' ? 'Розничные' : 'Оптовые';
  const initialView = urlParams.get('view') === 'dealers' ? 'dealers' : 'cities';
  const citiesPerPage = 10;
  const state = { query: initialQuery, type: initialType, view: initialView, limit: citiesPerPage, openCity: null, openDealerId: null };
  const input = document.querySelector('#dealer-search-input');
  const form = document.querySelector('#dealer-search-form');
  const clearSearch = form?.querySelector('.search-clear-button');
  const list = document.querySelector('#dealer-list');
  const mapElement = document.querySelector('#dealer-open-map');
  const empty = document.querySelector('#dealer-empty');
  const reset = document.querySelector('#dealer-reset');
  const listCta = document.querySelector('#dealer-list-cta');
  const directory = document.querySelector('#list');
  const loadMore = document.querySelector('#dealer-load-more');
  const searchModes = document.querySelector('.dealer-search-modes');
  const viewModes = document.querySelector('.dealer-list-view-modes');
  const marketplaces = document.querySelector('#marketplaces');
  const marketplaceCarousel = document.querySelector('#marketplace-cards');
  const marketplaceControl = document.querySelector('#marketplace-slider-control');
  const marketplaceThumb = marketplaceControl?.querySelector('.mk-card-carousel__thumb');
  const marketplaceDesktopHero = document.querySelector('.marketplace-desktop-hero');
  let cityAccordionInitialized = false;

  const marketplaceNames = (dealerDirectory.partners.marketplaces ?? []).map(item => typeof item === 'string' ? item : item.name);
  const marketplaceLinks = new Map((dealerDirectory.partners.marketplaceLinks ?? []).map(item => [item.name, item.url]));
  const syncMarketplaceContent = () => {
    const tabs = [...document.querySelectorAll('.marketplace-desktop-hero__tabs button')];
    const cards = [...document.querySelectorAll('#marketplace-cards .partner-card')];
    tabs.forEach((button, index) => {
      const name = marketplaceNames[index];
      if (!name) return;
      button.querySelector('.home-catalog-link__label').textContent = name;
      const url = marketplaceLinks.get(name);
      if (url) {
        button.disabled = false;
        button.removeAttribute('aria-disabled');
        button.removeAttribute('title');
        button.addEventListener('click', () => window.open(url, '_blank', 'noopener,noreferrer'), { once: true });
      } else {
        button.disabled = true;
        button.setAttribute('aria-disabled', 'true');
        button.title = 'Ссылка будет добавлена после подключения данных';
      }
    });
    cards.forEach((card, index) => {
      const name = marketplaceNames[index];
      if (name) card.querySelector('.heading-3').textContent = name;
    });
  };
  syncMarketplaceContent();

  if (marketplaceDesktopHero) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const distance = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-parallax-max-offset')) || 0) * 2;
    let parallaxFrame = 0;
    const updateMarketplaceParallax = () => {
      parallaxFrame = 0;
      if (reducedMotion.matches) {
        marketplaceDesktopHero.style.removeProperty('--mk-parallax-offset');
        return;
      }
      const bounds = marketplaceDesktopHero.getBoundingClientRect();
      const progress = Math.min(Math.max(-bounds.top / bounds.height, 0), 1);
      marketplaceDesktopHero.style.setProperty('--mk-parallax-offset', `${(0.5 - progress) * distance}px`);
    };
    const requestMarketplaceParallax = () => {
      if (!parallaxFrame) parallaxFrame = window.requestAnimationFrame(updateMarketplaceParallax);
    };
    window.addEventListener('scroll', requestMarketplaceParallax, { passive: true });
    window.addEventListener('resize', requestMarketplaceParallax);
    reducedMotion.addEventListener('change', requestMarketplaceParallax);
    if ('ResizeObserver' in window) new ResizeObserver(requestMarketplaceParallax).observe(marketplaceDesktopHero);
    requestMarketplaceParallax();
  }

  if (!input || !form || !list || !empty || !reset || !listCta) return;

  if (marketplaceCarousel && marketplaceControl && marketplaceThumb) {
    let marketplaceProgressFrame = 0;
    const syncMarketplaceProgress = () => {
      marketplaceProgressFrame = 0;
      const maxScroll = Math.max(0, marketplaceCarousel.scrollWidth - marketplaceCarousel.clientWidth);
      const viewportRatio = marketplaceCarousel.scrollWidth
        ? Math.min(1, marketplaceCarousel.clientWidth / marketplaceCarousel.scrollWidth)
        : 1;
      const progressRatio = maxScroll ? Math.min(1, marketplaceCarousel.scrollLeft / maxScroll) : 0;
      marketplaceThumb.style.setProperty('--mk-carousel-thumb-width', `${viewportRatio * 100}%`);
      marketplaceThumb.style.setProperty('--mk-carousel-thumb-offset', `${progressRatio * (100 - viewportRatio * 100)}%`);
      marketplaceControl.setAttribute('aria-valuenow', String(Math.round(progressRatio * 100)));
    };
    const scheduleMarketplaceProgress = () => {
      if (marketplaceProgressFrame) return;
      marketplaceProgressFrame = window.requestAnimationFrame(syncMarketplaceProgress);
    };
    marketplaceCarousel.addEventListener('scroll', scheduleMarketplaceProgress, { passive: true });
    window.addEventListener('resize', scheduleMarketplaceProgress);
    window.requestAnimationFrame(syncMarketplaceProgress);
  }

  let marketplacesReachedFrame = 0;
  const syncMarketplacesReached = () => {
    marketplacesReachedFrame = 0;
    if (!marketplaces) return;
    const bounds = marketplaces.getBoundingClientRect();
    const isReached = page.classList.contains('is-dealer-marketplaces-reached');
    const fullyVisible = bounds.bottom <= window.innerHeight;
    const aboveViewport = bounds.top > window.innerHeight;
    page.classList.toggle('is-dealer-marketplaces-reached', fullyVisible || (isReached && !aboveViewport));
  };
  const requestMarketplacesReachedSync = () => {
    if (marketplacesReachedFrame) return;
    marketplacesReachedFrame = window.requestAnimationFrame(syncMarketplacesReached);
  };
  window.addEventListener('scroll', requestMarketplacesReachedSync, { passive: true });
  window.addEventListener('resize', requestMarketplacesReachedSync);
  requestMarketplacesReachedSync();

  input.value = initialQuery;
  const bindDealerSearchField = (field) => {
    const container = field.closest('.mk-catalog-search');
    const placeholder = container.querySelector('.search-input-placeholder');
    const sync = () => {
      const hasValue = Boolean(field.value);
      container.toggleAttribute('data-has-value', hasValue);
      placeholder.classList.toggle('is-hidden', hasValue || document.activeElement === field);
    };
    ['focus', 'blur', 'input'].forEach((event) => field.addEventListener(event, sync));
    sync();
    return sync;
  };
  const syncSearchField = bindDealerSearchField(input);
  clearSearch?.addEventListener('click', () => {
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus({ preventScroll: true });
  });

  const escapeHtml = (value) => String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  const pluralize = (count, one, few, many) => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  };
  const countLabel = (count, one, few, many) => `${count} ${pluralize(count, one, few, many)}`;
  const filteredDealers = () => dealerDirectory.filter(state);
  const inferViewFromQuery = query => dealerDirectory.inferView(query, state.type, state.view);
  const groupDealerResults = dealerDirectory.group;

  const syncSearchModes = () => {
    searchModes?.querySelectorAll('[data-dealer-type]').forEach((button) => {
      const active = button.dataset.dealerType === state.type;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
  };
  const syncViewModes = () => {
    viewModes?.querySelectorAll('[data-dealer-view]').forEach((button) => {
      const active = button.dataset.dealerView === state.view;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
  };

  let openMap = null;
  let mapClusterer = null;
  let mapMarkers = [];
  const dealerFocusZoom = 14;
  const dealerLabelZoom = 13;
  const dealerMapBehaviors = ['drag', 'pinchZoom', 'dblClick'];
  let DealerMapMarker = null;
  let DetailedDealerMapMarker = null;
  let showDealerMapLabels = false;
  const dealerContacts = dealerDirectory.partners.contacts;
  const dealerAddress = (dealer) => `${escapeHtml(dealer.city)}, ${escapeHtml(dealer.address)}`;
  const dealerContactTags = () => `<a class="mk-tag label dealer-contact-tag" href="mailto:${escapeHtml(dealerContacts.email)}">${escapeHtml(dealerContacts.email)}</a><a class="mk-tag label dealer-contact-tag" href="tel:${escapeHtml(dealerContacts.phone)}"><span class="dealer-contact-tag__phone-label">${escapeHtml(dealerContacts.phoneLabel)}</span></a>`;
  const dealerSiteTag = (website) => `<a class="mk-dealer-result__website mk-tag label dealer-contact-tag dealer-site-tag" href="https://${escapeHtml(website)}" target="_blank" rel="noreferrer"><span>${escapeHtml(website)}</span></a>`;
  const dealerMapCard = (dealer) => `<article class="mk-card dealer-map-popup">
    <div class="mk-card__body">
      <h3 class="mk-card__title heading-3">${escapeHtml(dealer.name)}</h3>
      <p class="body dealer-map-popup__address">${dealerAddress(dealer)}</p>
      <div class="dealer-map-popup__contacts">${dealerContactTags()}${dealerSiteTag(dealer.website)}</div>
    </div>
  </article>`;
  const mapSection = page.querySelector('#map');
  const mapResults = mapSection.querySelector('#dealer-map-results');
  let mapSelection = null;
  let mapGroup = null;
  let mapMatches = [];

  const renderMapPanel = () => {
    if (mapSection.classList.contains('is-map-panel-open') !== Boolean(mapGroup)) {
      mapSection.classList.toggle('is-map-panel-open', Boolean(mapGroup));
    }
    if (!mapGroup) {
      mapResults.innerHTML = '<p class="body" role="status">Выберите точку на карте или воспользуйтесь списком ниже.</p>';
      return;
    }
    const dealers = mapGroup;
    mapResults.innerHTML = `
      <button class="mk-tag label" type="button" data-map-back>Все точки</button>
      ${dealers.length ? `<ul class="dealer-map-popup__addresses">${dealers.map((dealer) => `
        <li><button class="dealer-map-result body" type="button" data-map-point="${escapeHtml(dealer.id)}">
          <strong>${dealerAddress(dealer)}</strong><span>${escapeHtml(dealer.name)}</span>
        </button></li>`).join('')}</ul>` : '<p class="body" role="status">Точки не найдены. Измените запрос или область карты.</p>'}`;
  };

  const syncMapResults = (dealers, recenter = false) => {
    mapSelection = null;
    mapGroup = null;
    mapMatches = dealers;
    mapElement.querySelector('.dealer-map-popup')?.remove();
    syncOpenMapMarkers(mapMatches);
    if (recenter && openMap && state.query.trim() && mapMatches.length) {
      const coordinates = mapMatches.map((dealer) => [dealer.coordinates[1], dealer.coordinates[0]]);
      const longitudes = coordinates.map(([longitude]) => longitude);
      const latitudes = coordinates.map(([, latitude]) => latitude);
      openMap.setLocation({
        center: [(Math.min(...longitudes) + Math.max(...longitudes)) / 2, (Math.min(...latitudes) + Math.max(...latitudes)) / 2],
        zoom: Math.min(dealerFocusZoom, 10),
        duration: 250,
        easing: 'ease-in-out'
      });
    }
    renderMapPanel();
  };

  const selectMapDealer = (dealer) => {
    if (!openMap) return;
    mapSelection = dealer;
    mapGroup = null;
    mapElement.querySelector('.dealer-map-popup')?.remove();
    mapElement.insertAdjacentHTML('beforeend', dealerMapCard(dealer));
    renderMapPanel();
    openMap.setLocation({
      center: [dealer.coordinates[1], dealer.coordinates[0]],
      zoom: dealerFocusZoom,
      duration: 350,
      easing: 'ease-in-out'
    });
  };

  const createDealerMarker = ({ geometry, properties: { dealer } }) => {
    if (showDealerMapLabels && DetailedDealerMapMarker) {
      return new DetailedDealerMapMarker({
        coordinates: geometry.coordinates,
        title: dealer.name,
        subtitle: `${dealer.city}, ${dealer.address}`,
        color: getComputedStyle(mapElement).getPropertyValue('--mk-red').trim(),
        size: 'normal',
        iconName: 'fallback',
        onClick: () => selectMapDealer(dealer)
      });
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dealer-map-marker-wrap dealer-map-point';
    button.setAttribute('aria-label', `${dealer.name}, ${dealer.city}, ${dealer.address}`);
    button.innerHTML = '<span class="dealer-map-marker" aria-hidden="true"></span>';
    button.addEventListener('click', event => {
      event.stopPropagation();
      selectMapDealer(dealer);
    });
    return new DealerMapMarker({ coordinates: geometry.coordinates }, button);
  };

  const dealerMapFeatures = (dealers) => dealers.filter(({ coordinates }) =>
    Array.isArray(coordinates) && coordinates.length === 2 && coordinates.every(Number.isFinite)
  ).map(dealer => ({
    type: 'Feature',
    id: dealer.id,
    geometry: { type: 'Point', coordinates: [dealer.coordinates[1], dealer.coordinates[0]] },
    properties: { dealer }
  }));

  const syncOpenMapMarkers = (dealers) => {
    if (!openMap || !DealerMapMarker) return;
    const features = dealerMapFeatures(dealers);
    if (mapClusterer) {
      mapClusterer.update({ features });
      return;
    }
    mapMarkers.forEach((marker) => openMap.removeChild(marker));
    mapMarkers = features.map(createDealerMarker);
    mapMarkers.forEach(marker => openMap.addChild(marker));
  };

  const createDealerCluster = (YMapMarker, coordinates, features) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dealer-map-marker-wrap dealer-map-cluster';
    button.setAttribute('aria-label', `Показать ${countLabel(features.length, 'точку продаж', 'точки продаж', 'точек продаж')}`);
    button.innerHTML = `<span class="dealer-map-marker"><span class="dealer-map-marker__count label">${features.length}</span></span>`;
    button.addEventListener('click', event => {
      event.stopPropagation();
      mapSelection = null;
      mapElement.querySelector('.dealer-map-popup')?.remove();
      const zoom = openMap.zoom;
      const clusterZoomLimit = 19;
      mapGroup = zoom >= clusterZoomLimit ? features.map(feature => feature.properties.dealer) : null;
      renderMapPanel();
      if (mapGroup) return;
      openMap.setLocation({ center: coordinates, zoom: Math.min(zoom + 3, clusterZoomLimit), duration: 350, easing: 'ease-in-out' });
    });
    return new YMapMarker({ coordinates }, button);
  };

  const initOpenMap = async () => {
    if (!mapElement || location.protocol === 'file:') return;
    try {
      await window.ymaps3.ready;
      const { YMap, YMapDefaultSchemeLayer, YMapDefaultFeaturesLayer, YMapControls, YMapMarker, YMapListener } = window.ymaps3;
      window.ymaps3.import.registerCdn('https://cdn.jsdelivr.net/npm/{package}', [
        '@yandex/ymaps3-markers@0.0.1',
        '@yandex/ymaps3-controls@0.0.1',
        '@yandex/ymaps3-default-ui-theme@0.0.1',
        '@yandex/ymaps3-clusterer@0.0'
      ]);
      let controlsModule;
      try {
        controlsModule = await window.ymaps3.import('@yandex/ymaps3-controls@0.0.1');
      } catch (error) {
        try {
          controlsModule = await window.ymaps3.import('@yandex/ymaps3-default-ui-theme@0.0.1');
        } catch (fallbackError) {
          // Controls are optional: a CDN failure must not take down the base map.
          console.warn('Yandex map controls could not be loaded', fallbackError);
        }
      }
      DealerMapMarker = YMapMarker;
      try {
        const markers = await window.ymaps3.import('@yandex/ymaps3-markers@0.0.1');
        DetailedDealerMapMarker = markers.YMapDefaultMarker;
      } catch (error) {
        console.warn('Yandex map detail labels could not be loaded', error);
      }
      const schemeOptions = {};
      try {
        const response = await fetch('assets/dealer-yandex-map-style.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const customization = await response.json();
        if (!Array.isArray(customization)) throw new TypeError('Expected an array of map style rules');
        schemeOptions.customization = customization;
      } catch (error) {
        console.warn('Yandex map style could not be loaded', error);
      }
      const [longitude, latitude] = (mapElement.dataset.mapCenter || '95,61').split(',').map(Number);
      const zoom = Number(mapElement.dataset.mapZoom || 4);
      openMap = new YMap(mapElement, {
        location: { center: [longitude, latitude], zoom },
        theme: 'light',
        mode: 'vector',
        behaviors: dealerMapBehaviors
      });
      openMap.addChild(new YMapDefaultSchemeLayer(schemeOptions));
      openMap.addChild(new YMapDefaultFeaturesLayer({}));
      let buildClusterer;
      try {
        const { YMapClusterer, clusterByGrid } = await window.ymaps3.import('@yandex/ymaps3-clusterer');
        const clusterGridSize = Number.parseFloat(
          getComputedStyle(mapElement).getPropertyValue('--mk-dealer-map-cluster-grid-size')
        );
        const method = clusterByGrid({ gridSize: clusterGridSize });
        buildClusterer = () => new YMapClusterer({
          method,
          features: dealerMapFeatures(mapMatches),
          marker: createDealerMarker,
          cluster: (coordinates, features) => createDealerCluster(YMapMarker, coordinates, features)
        });
        mapClusterer = buildClusterer();
        openMap.addChild(mapClusterer);
        mapMarkers.forEach(marker => openMap.removeChild(marker));
        mapMarkers = [];
      } catch (error) {
        console.warn('Yandex map clustering could not be loaded', error);
      }
      if (controlsModule?.YMapZoomControl) {
        const controls = new YMapControls({ position: 'right' });
        controls.addChild(new controlsModule.YMapZoomControl({ easing: 'ease-in-out' }));
        openMap.addChild(controls);
      }
      if (DetailedDealerMapMarker) {
        let detailFrame = 0;
        openMap.addChild(new YMapListener({
          onUpdate: () => {
            if (detailFrame || (openMap.zoom >= dealerLabelZoom) === showDealerMapLabels) return;
            detailFrame = requestAnimationFrame(() => {
              detailFrame = 0;
              const next = openMap.zoom >= dealerLabelZoom;
              if (next === showDealerMapLabels) return;
              showDealerMapLabels = next;
              if (mapClusterer && buildClusterer) {
                // The clusterer caches marker entities. Rebuild only when the zoom crosses the label threshold.
                openMap.removeChild(mapClusterer);
                mapClusterer = buildClusterer();
                openMap.addChild(mapClusterer);
              } else {
                syncOpenMapMarkers(mapMatches);
              }
            });
          }
        }));
      }
      mapElement.classList.add('is-live');
      syncMapResults(mapMatches, true);
      initMapViewport();
      bindMapWheelZoom();
    } catch (error) {
      console.error('Yandex Maps API failed to initialize', error);
      mapElement.classList.remove('is-live');
      renderMapPanel();
    }
  };

  const bindMapWheelZoom = () => {
    let wheelZoomEnabled = false;
    const setWheelZoom = enabled => {
      if (enabled === wheelZoomEnabled) return;
      openMap.setBehaviors(enabled ? [...dealerMapBehaviors, 'scrollZoom'] : dealerMapBehaviors);
      wheelZoomEnabled = enabled;
    };
    const restore = () => setWheelZoom(false);
    mapElement.addEventListener('wheel', event => {
      if (!event.deltaY || (!event.ctrlKey && !event.metaKey)) {
        restore();
        return;
      }
      event.preventDefault();
      setWheelZoom(true);
    }, { capture: true, passive: false });
    mapElement.addEventListener('pointerleave', restore);
    window.addEventListener('scroll', restore, { passive: true });
  };

  const initMapViewport = () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const followingSection = form.closest('main');
    let frame = 0;
    const sync = () => {
      frame = 0;
      const rect = mapSection.getBoundingClientRect();
      // The following section overlaps the map without changing the map's position.
      if (!reducedMotion.matches) {
        const progress = Math.max(0, Math.min(1, -rect.top / rect.height));
        page.style.setProperty('--mk-dealer-map-overlay-progress', progress * (2 - progress));
      }
      const visibleBottom = Math.min(rect.bottom, followingSection.getBoundingClientRect().top);
      page.classList.toggle('is-dealer-map-in-view', window.scrollY > 0 && rect.top < window.innerHeight && visibleBottom > 0);
    };
    const requestSync = () => {
      if (!frame) frame = window.requestAnimationFrame(sync);
    };
    window.addEventListener('scroll', requestSync, { passive: true });
    window.addEventListener('resize', requestSync);
    reducedMotion.addEventListener('change', requestSync);
    sync();
  };

  const dealerTableRow = (network, cityIndex, networkIndex, cityOpen) => {
    const open = cityOpen && state.openDealerId === network.id;
    const controls = `dealer-${cityIndex}-${networkIndex}`;
    const name = escapeHtml(network.name);
    const addresses = network.dealers.map((dealer) =>
      `<a class="mk-dealer-result__map-link" href="#map" data-map-dealer-id="${escapeHtml(dealer.id)}">${escapeHtml(dealer.address)}</a>`
    ).join('');
    const panelState = open ? '' : ' hidden inert aria-hidden="true"';
    return `<tr tabindex="0" class="mk-machine-row mk-machine-row--detail ${open ? 'compat-group-open compat-group-open-row' : 'compat-group-collapsed'}" data-showcase-group="${escapeHtml(network.id)}" data-dealer-group="${escapeHtml(network.id)}">
      <td class="compat-group compat-group-0" aria-hidden="true"></td>
      <td class="compat-group compat-group-1" data-label="${network.byBrand ? 'Город' : 'Сеть'}"><span class="compat-sticky-label mk-dealer-table__network">${name}</span></td>
      <td class="compat-data" data-col="2"><div id="${controls}-contacts" class="mk-disclosure-panel"${panelState}><div class="dealer-contact-tags"><div class="dealer-table__contacts">${dealerContactTags()}</div></div></div>${dealerSiteTag(network.website)}</td>
      <td class="compat-data" data-col="4" data-label="Адрес"><div id="${controls}-addresses" class="mk-disclosure-panel"${panelState}><div class="dealer-table__addresses">${addresses}</div></div><button class="mk-machine-row__toggle compat-group-toggle" type="button" data-dealer-open="${escapeHtml(network.id)}" aria-controls="${controls}-contacts ${controls}-addresses" aria-expanded="${open}" aria-label="${open ? 'Свернуть' : 'Раскрыть'} ${name}" data-dealer-name="${name}"><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button></td>
    </tr>`;
  };
  const cityButton = (city, open, panelId) => `<button class="dealer-city-table__trigger body" type="button" ${panelId ? `data-dealer-city-open="${city}" aria-expanded="${open}" aria-controls="${panelId}"` : 'disabled aria-expanded="false"'}><span>${city}</span><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button>`;
  const dealerCityRows = (groups, nextCity, offset = 0) => {
    const cities = groups.map((group, position) => {
      const index = offset + position;
      const open = state.openCity === group.city;
      const city = escapeHtml(group.city);
      const panelId = `dealer-city-panel-${index}`;
      const visibleNetworks = group.byBrand ? group.networks.slice(0, state.limit) : group.networks;
      const rows = visibleNetworks.map((network, networkIndex) => dealerTableRow(network, index, networkIndex, open)).join('');
      const hasMoreNetworks = group.byBrand && group.networks.length > state.limit;
      const morePreview = hasMoreNetworks ? '<tr class="dealer-brand-more-preview" aria-hidden="true"><td colspan="4"></td></tr>' : '';
      const moreButton = hasMoreNetworks ? '<button class="load-more-button search-mode-tag label dealer-load-more-inline" type="button" data-dealer-load-more><span class="mk-tag__label">Загрузить еще</span></button>' : '';
      return `<div class="dealer-city-table${group.byBrand ? ' dealer-city-table--by-brand' : ''}">
        ${cityButton(city, open, panelId)}
        <div id="${panelId}" class="mk-disclosure-panel dealer-city-table__panel"${open ? '' : ' hidden inert aria-hidden="true"'}>
          ${group.byBrand ? '<div class="dealer-network-list mk-disclosure-panel mk-disclosure-panel--no-fade">' : ''}
          <table class="compat-table mk-machine-row__table dealer-table body" aria-label="${city}"><colgroup><col><col><col><col></colgroup><tbody class="compat-brand-block">${rows}${morePreview}</tbody></table>
          ${group.byBrand ? '</div>' : ''}${moreButton}
        </div>
      </div>`;
    }).join('');
    const preview = nextCity ? `<div class="dealer-city-table dealer-city-table--preview" aria-hidden="true" inert>${cityButton(escapeHtml(nextCity))}</div>` : '';
    return cities + preview;
  };
  const renderList = (groups, nextCity, hasMore) => {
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
    list.innerHTML = groups.length ? `<div class="mk-machine-row-showcase__details-table dealer-table-wrap">${dealerCityRows(groups, nextCity)}</div>` : '';
    const hasResults = visibleNetworks.length > 0;
    list.hidden = !hasResults;
    empty.hidden = hasResults;
    if (loadMore) loadMore.hidden = state.view === 'dealers' || !hasMore;
  };

  const render = (recenterMap = false) => {
    const allDealers = filteredDealers();
    const byBrand = state.view === 'dealers';
    const dealerGroups = groupDealerResults(allDealers, byBrand);
    const visibleGroups = byBrand ? dealerGroups : dealerGroups.slice(0, state.limit);
    const nextCity = byBrand ? null : dealerGroups[state.limit]?.city;
    const hasMore = byBrand ? dealerGroups.some((group) => group.networks.length > state.limit) : Boolean(nextCity);
    syncSearchModes();
    syncViewModes();
    syncMapResults(allDealers, recenterMap);
    renderList(visibleGroups, nextCity, hasMore);
  };

  const renderWithoutScrollJump = (recenterMap = false) => {
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    render(recenterMap);
    window.requestAnimationFrame(() => {
      window.scrollTo({ left: scrollX, top: scrollY, behavior: 'auto' });
    });
  };

  searchModes?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-dealer-type]');
    if (!button) return;
    state.type = button.dataset.dealerType;
    state.view = inferViewFromQuery(state.query);
    state.limit = citiesPerPage;
    state.openCity = null;
    state.openDealerId = null;
    cityAccordionInitialized = false;
    renderWithoutScrollJump(true);
  });
  viewModes?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-dealer-view]');
    if (!button) return;
    state.view = button.dataset.dealerView;
    state.limit = citiesPerPage;
    state.openCity = null;
    state.openDealerId = null;
    cityAccordionInitialized = false;
    renderWithoutScrollJump();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    state.view = inferViewFromQuery(state.query);
    renderWithoutScrollJump(true);
  });
  input.addEventListener('input', () => {
    state.query = input.value;
    state.view = inferViewFromQuery(state.query);
    state.limit = citiesPerPage;
    state.openCity = null;
    state.openDealerId = null;
    cityAccordionInitialized = false;
    renderWithoutScrollJump(true);
  });
  reset.addEventListener('click', () => {
    input.value = '';
    syncSearchField();
    state.query = '';
    state.type = 'Оптовые';
    state.view = 'cities';
    state.limit = citiesPerPage;
    state.openCity = null;
    state.openDealerId = null;
    cityAccordionInitialized = false;
    renderWithoutScrollJump();
    input.focus({ preventScroll: true });
  });
  loadMore?.addEventListener('click', () => {
    if (state.view !== 'cities') return;
    const preview = list.querySelector('.dealer-city-table--preview');
    if (!preview) return;
    const table = preview.closest('.dealer-table-wrap');
    const dealers = filteredDealers();
    const groups = groupDealerResults(dealers, state.view === 'dealers');
    const offset = state.limit;
    state.limit = Math.min(offset + citiesPerPage, groups.length);
    const nextCity = groups[state.limit]?.city;
    preview.remove();
    const batch = document.createElement('div');
    batch.className = 'mk-disclosure-panel';
    batch.style.height = '0px';
    batch.style.opacity = '0';
    table.append(batch);
    setDealerPanelState(batch, true, false, () => {
      batch.innerHTML = dealerCityRows(groups.slice(offset, state.limit), nextCity, offset);
    });
    loadMore.hidden = !nextCity;
  });
  const focusDealerOnMap = (dealerId) => {
    const dealer = dealerDirectory.getById(dealerId);
    if (!dealer) return;
    selectMapDealer(dealer);
    mapSection.scrollIntoView({ block: 'start' });
  };
  const setDealerPanelState = (panel, open, immediate, onStart) => {
    // A brand panel's height event belongs to that panel, not its city.
    panel.ontransitionend = (event) => {
      if (event.target === panel) event.stopPropagation();
    };
    window.MasterKitComponents.setPanelState(panel, open, immediate, onStart);
  };
  const setDealerBrand = (trigger, open, immediate = false) => {
    const row = trigger.closest('tr');
    trigger.setAttribute('aria-expanded', String(open));
    trigger.setAttribute('aria-label', `${open ? 'Свернуть' : 'Раскрыть'} ${trigger.dataset.dealerName}`);
    row.classList.toggle('compat-group-open', open);
    row.classList.toggle('compat-group-open-row', open);
    row.classList.toggle('compat-group-collapsed', !open);
    row.querySelectorAll('.mk-disclosure-panel').forEach(panel => setDealerPanelState(panel, open, immediate));
  };
  let stopDealerSwap = null;
  const animateDealerCityChange = (nextCity) => {
    stopDealerSwap?.();
    state.openCity = nextCity;
    state.openDealerId = null;
    list.querySelectorAll('[data-dealer-city-open]').forEach(trigger => {
      const open = trigger.dataset.dealerCityOpen === nextCity;
      if ((trigger.getAttribute('aria-expanded') === 'true') === open) return;
      const panel = document.getElementById(trigger.getAttribute('aria-controls'));
      if (open) {
        const previousBrand = panel.querySelector('[data-dealer-open][aria-expanded="true"]');
        if (previousBrand) setDealerBrand(previousBrand, false, true);
      }
      trigger.setAttribute('aria-expanded', String(open));
      setDealerPanelState(panel, open, false);
    });
  };
  const transferEqualDealerHeight = (previous, next) => {
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const outgoing = previous.closest('tr');
    const incoming = next.closest('tr');
    const panels = [...outgoing.querySelectorAll('.mk-disclosure-panel'), ...incoming.querySelectorAll('.mk-disclosure-panel')];
    if (panels.some(panel => !panel.hidden && panel.style.height && panel.style.height !== 'auto')) return false;

    const table = outgoing.closest('table');
    const startHeight = table.getBoundingClientRect().height;
    // Measure the real destination layout, including wrapped content and breakpoint spacing.
    setDealerBrand(previous, false, true);
    setDealerBrand(next, true, true);
    const sameHeight = Math.abs(table.getBoundingClientRect().height - startHeight) < 0.1;
    setDealerBrand(next, false, true);
    setDealerBrand(previous, true, true);
    if (!sameHeight) return false;

    // Animate the rows that exchange space. The rest of the table stays in its final layout.
    const first = Math.min(outgoing.rowIndex, incoming.rowIndex);
    const last = Math.max(outgoing.rowIndex, incoming.rowIndex);
    const rows = [...table.rows].slice(first, last + 1);
    const root = document.documentElement;
    const formEdge = form.getBoundingClientRect().bottom;
    root.style.setProperty('--mk-dealer-swap-clip-top', `${Math.max(0, formEdge)}px`);
    root.classList.add('is-dealer-row-swap');
    rows.forEach((row, index) => {
      row.style.viewTransitionName = `mk-dealer-swap-row-${index}`;
    });

    let cancelled = false;
    const transition = document.startViewTransition(() => {
      if (cancelled || !next.isConnected) return;
      setDealerBrand(previous, false, true);
      setDealerBrand(next, true, true);
    });
    const skipOnViewportChange = () => transition.skipTransition();
    const cleanup = () => {
      if (stopDealerSwap !== stop) return;
      window.removeEventListener('scroll', skipOnViewportChange);
      window.removeEventListener('resize', skipOnViewportChange);
      rows.forEach(row => row.style.removeProperty('view-transition-name'));
      root.classList.remove('is-dealer-row-swap');
      root.style.removeProperty('--mk-dealer-swap-clip-top');
      stopDealerSwap = null;
    };
    const stop = () => {
      cancelled = true;
      transition.skipTransition();
      cleanup();
    };
    stopDealerSwap = stop;
    window.addEventListener('scroll', skipOnViewportChange, { passive: true });
    window.addEventListener('resize', skipOnViewportChange);
    transition.ready.catch(() => {});
    transition.finished.then(cleanup, cleanup);
    return true;
  };
  const animateDealerTableChange = (nextOpenId) => {
    stopDealerSwap?.();
    state.openDealerId = nextOpenId;
    const city = [...list.querySelectorAll('[data-dealer-city-open]')]
      .find(trigger => trigger.dataset.dealerCityOpen === state.openCity);
    if (!city) return;
    const triggers = [...city.parentElement.querySelectorAll('[data-dealer-open]')];
    const previous = triggers.find(trigger => trigger.getAttribute('aria-expanded') === 'true');
    const next = triggers.find(trigger => trigger.dataset.dealerOpen === nextOpenId);
    if (previous && next && previous !== next && transferEqualDealerHeight(previous, next)) return;
    triggers.forEach(trigger => {
      const open = trigger.dataset.dealerOpen === nextOpenId;
      if ((trigger.getAttribute('aria-expanded') === 'true') !== open) setDealerBrand(trigger, open);
    });
  };
  list.addEventListener('click', (event) => {
    const inlineLoadMore = event.target.closest('[data-dealer-load-more]');
    if (inlineLoadMore) {
      const dealers = filteredDealers();
      const groups = groupDealerResults(dealers, true);
      const cityTable = inlineLoadMore.closest('.dealer-city-table--by-brand');
      const cityTables = [...list.querySelectorAll('.dealer-city-table--by-brand')];
      const groupIndex = cityTables.indexOf(cityTable);
      const group = groups[groupIndex];
      const networkList = cityTable?.querySelector('.dealer-network-list');
      const body = networkList?.querySelector('tbody');
      if (!group || !body) return;
      const offset = body.querySelectorAll('tr[data-dealer-group]').length;
      const nextLimit = Math.min(offset + citiesPerPage, group.networks.length);
      const networks = group.networks.slice(offset, nextLimit);
      if (!networks.length) {
        inlineLoadMore.hidden = true;
        return;
      }
      const remaining = group.networks.length > nextLimit;
      const content = networks.map((network, position) => dealerTableRow(
        network,
        groupIndex,
        offset + position,
        state.openCity === group.city
      )).join('') + (remaining ? '<tr class="dealer-brand-more-preview" aria-hidden="true"><td colspan="4"></td></tr>' : '');
      setDealerPanelState(networkList, true, false, () => {
        body.querySelector('.dealer-brand-more-preview')?.remove();
        body.insertAdjacentHTML('beforeend', content);
        inlineLoadMore.hidden = !remaining;
      });
      return;
    }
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
  listCta.addEventListener('click', () => directory.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  mapResults.addEventListener('click', (event) => {
    const point = event.target.closest('[data-map-point]');
    if (point) {
      const dealer = dealerDirectory.getById(point.dataset.mapPoint);
      if (dealer) selectMapDealer(dealer);
    } else if (event.target.closest('[data-map-back]')) {
      mapGroup = null;
      mapSelection = null;
      renderMapPanel();
      syncOpenMapMarkers(mapMatches);
      mapElement.focus({ preventScroll: true });
    }
  });
  render();
  initOpenMap();
}
