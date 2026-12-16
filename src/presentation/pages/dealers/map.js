export function createDealerMap({
  page,
  form,
  dealerDirectory,
  escapeHtml,
  dealerAddress,
  dealerContactTags,
  dealerSiteTag,
  countLabel,
  getQuery,
}) {
  const mapElement = document.querySelector('#dealer-open-map');
  let openMap = null;
  let mapClusterer = null;
  let mapMarkers = [];
  const dealerFocusZoom = 14;
  const dealerLabelZoom = 13;
  const dealerMapBehaviors = ['drag', 'pinchZoom', 'dblClick'];
  let DealerMapMarker = null;
  let DetailedDealerMapMarker = null;
  let showDealerMapLabels = false;
  const dealerMapCard = (dealer) => `<article class="mk-card dealer-map-popup">
    <div class="mk-card__body">
      <h3 class="mk-card__title heading-3">${escapeHtml(dealer.name)}</h3>
      <p class="body dealer-map-popup__address">${dealerAddress(dealer)}</p>
      <div class="dealer-map-popup__contacts">${dealerContactTags()}${dealerSiteTag(dealer.website)}</div>
    </div>
  </article>`;
  const mapSection = page.querySelector('#map');
  const mapResults = mapSection.querySelector('#dealer-map-results');
  let mapGroup = null;
  let mapMatches = [];

  const renderMapPanel = () => {
    if (mapSection.classList.contains('is-map-panel-open') !== Boolean(mapGroup)) {
      mapSection.classList.toggle('is-map-panel-open', Boolean(mapGroup));
    }
    if (!mapGroup) {
      mapResults.innerHTML =
        '<p class="body" role="status">Выберите точку на карте или воспользуйтесь списком ниже.</p>';
      return;
    }
    const dealers = mapGroup;
    mapResults.innerHTML = `
      <button class="mk-tag label" type="button" data-map-back>Все точки</button>
      ${
        dealers.length
          ? `<ul class="dealer-map-popup__addresses">${dealers
              .map(
                (dealer) => `
        <li><button class="dealer-map-result body" type="button" data-map-point="${escapeHtml(dealer.id)}">
          <strong>${dealerAddress(dealer)}</strong><span>${escapeHtml(dealer.name)}</span>
        </button></li>`
              )
              .join('')}</ul>`
          : '<p class="body" role="status">Точки не найдены. Измените запрос или область карты.</p>'
      }`;
  };

  const syncMapResults = (dealers, recenter = false) => {
    mapGroup = null;
    mapMatches = dealers;
    mapElement.querySelector('.dealer-map-popup')?.remove();
    syncOpenMapMarkers(mapMatches);
    if (recenter && openMap && getQuery().trim() && mapMatches.length) {
      const coordinates = mapMatches.map((dealer) => [dealer.coordinates[1], dealer.coordinates[0]]);
      const longitudes = coordinates.map(([longitude]) => longitude);
      const latitudes = coordinates.map(([, latitude]) => latitude);
      openMap.setLocation({
        center: [
          (Math.min(...longitudes) + Math.max(...longitudes)) / 2,
          (Math.min(...latitudes) + Math.max(...latitudes)) / 2,
        ],
        zoom: Math.min(dealerFocusZoom, 10),
        duration: 250,
        easing: 'ease-in-out',
      });
    }
    renderMapPanel();
  };

  const selectMapDealer = (dealer) => {
    if (!openMap) return;
    mapGroup = null;
    mapElement.querySelector('.dealer-map-popup')?.remove();
    mapElement.insertAdjacentHTML('beforeend', dealerMapCard(dealer));
    renderMapPanel();
    openMap.setLocation({
      center: [dealer.coordinates[1], dealer.coordinates[0]],
      zoom: dealerFocusZoom,
      duration: 350,
      easing: 'ease-in-out',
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
        onClick: () => selectMapDealer(dealer),
      });
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dealer-map-marker-wrap dealer-map-point';
    button.setAttribute('aria-label', `${dealer.name}, ${dealer.city}, ${dealer.address}`);
    button.innerHTML = '<span class="dealer-map-marker" aria-hidden="true"></span>';
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      selectMapDealer(dealer);
    });
    return new DealerMapMarker({ coordinates: geometry.coordinates }, button);
  };

  const dealerMapFeatures = (dealers) =>
    dealers
      .filter(
        ({ coordinates }) =>
          Array.isArray(coordinates) && coordinates.length === 2 && coordinates.every(Number.isFinite)
      )
      .map((dealer) => ({
        type: 'Feature',
        id: dealer.id,
        geometry: { type: 'Point', coordinates: [dealer.coordinates[1], dealer.coordinates[0]] },
        properties: { dealer },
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
    mapMarkers.forEach((marker) => openMap.addChild(marker));
  };

  const createDealerCluster = (YMapMarker, coordinates, features) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dealer-map-marker-wrap dealer-map-cluster';
    button.setAttribute(
      'aria-label',
      `Показать ${countLabel(features.length, 'точку продаж', 'точки продаж', 'точек продаж')}`
    );
    button.innerHTML = `<span class="dealer-map-marker"><span class="dealer-map-marker__count label">${features.length}</span></span>`;
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      mapElement.querySelector('.dealer-map-popup')?.remove();
      const zoom = openMap.zoom;
      const clusterZoomLimit = 19;
      mapGroup = zoom >= clusterZoomLimit ? features.map((feature) => feature.properties.dealer) : null;
      renderMapPanel();
      if (mapGroup) return;
      openMap.setLocation({
        center: coordinates,
        zoom: Math.min(zoom + 3, clusterZoomLimit),
        duration: 350,
        easing: 'ease-in-out',
      });
    });
    return new YMapMarker({ coordinates }, button);
  };

  const initOpenMap = async () => {
    if (!mapElement || location.protocol === 'file:') return;
    try {
      await window.ymaps3.ready;
      const {
        YMap,
        YMapDefaultSchemeLayer,
        YMapDefaultFeaturesLayer,
        YMapControls,
        YMapMarker,
        YMapListener,
      } = window.ymaps3;
      window.ymaps3.import.registerCdn('https://cdn.jsdelivr.net/npm/{package}', [
        '@yandex/ymaps3-markers@0.0.1',
        '@yandex/ymaps3-controls@0.0.1',
        '@yandex/ymaps3-default-ui-theme@0.0.1',
        '@yandex/ymaps3-clusterer@0.0',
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
        behaviors: dealerMapBehaviors,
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
        buildClusterer = () =>
          new YMapClusterer({
            method,
            features: dealerMapFeatures(mapMatches),
            marker: createDealerMarker,
            cluster: (coordinates, features) => createDealerCluster(YMapMarker, coordinates, features),
          });
        mapClusterer = buildClusterer();
        openMap.addChild(mapClusterer);
        mapMarkers.forEach((marker) => openMap.removeChild(marker));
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
        openMap.addChild(
          new YMapListener({
            onUpdate: () => {
              if (detailFrame || openMap.zoom >= dealerLabelZoom === showDealerMapLabels) return;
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
            },
          })
        );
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
    const setWheelZoom = (enabled) => {
      if (enabled === wheelZoomEnabled) return;
      openMap.setBehaviors(enabled ? [...dealerMapBehaviors, 'scrollZoom'] : dealerMapBehaviors);
      wheelZoomEnabled = enabled;
    };
    const restore = () => setWheelZoom(false);
    mapElement.addEventListener(
      'wheel',
      (event) => {
        if (!event.deltaY || (!event.ctrlKey && !event.metaKey)) {
          restore();
          return;
        }
        event.preventDefault();
        setWheelZoom(true);
      },
      { capture: true, passive: false }
    );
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
      page.classList.toggle(
        'is-dealer-map-in-view',
        window.scrollY > 0 && rect.top < window.innerHeight && visibleBottom > 0
      );
    };
    const requestSync = () => {
      if (!frame) frame = window.requestAnimationFrame(sync);
    };
    window.addEventListener('scroll', requestSync, { passive: true });
    window.addEventListener('resize', requestSync);
    reducedMotion.addEventListener('change', requestSync);
    sync();
  };

  const focusDealerOnMap = (dealerId) => {
    const dealer = dealerDirectory.getById(dealerId);
    if (!dealer) return;
    selectMapDealer(dealer);
    mapSection.scrollIntoView({ block: 'start' });
  };
  const bindMapResults = () => {
    mapResults.addEventListener('click', (event) => {
      const point = event.target.closest('[data-map-point]');
      if (point) {
        const dealer = dealerDirectory.getById(point.dataset.mapPoint);
        if (dealer) selectMapDealer(dealer);
      } else if (event.target.closest('[data-map-back]')) {
        mapGroup = null;
        renderMapPanel();
        syncOpenMapMarkers(mapMatches);
        mapElement.focus({ preventScroll: true });
      }
    });
  };

  return { syncMapResults, focusDealerOnMap, initOpenMap, bindMapResults };
}
