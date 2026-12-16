import { mountEmbeddedSearchDialog } from './embedded-search-dialog.js';
import { bindSuggestionRequests, renderSuggestionResults } from '../../components/catalog-suggestions.js';
import {
  getCatalogGhostMatch,
  groupSuggestionRows,
  prepareSuggestions,
} from '../../view-models/search-suggestions.js';
import { searchCompatibilityCells } from '../../view-models/compatibility.js';
import { renderCompatibilityModel } from '../../components/compatibility-markup.js';
import { createCatalogSearchField } from '../../components/catalog-search-field.js';
import { createVehicleSuggestionViews } from '../../components/vehicle-suggestion-views.js';

export function mountSearch({ catalogData, applicabilityData, model, searchService, config, sourceMode }) {
  const form = document.querySelector('#catalog-search-form');
  const input = document.querySelector('#catalog-search-input');
  const placeholder = document.querySelector('.search-input-placeholder');
  const contextualPlaceholder = document.querySelector('.search-input-ghost');
  const modeTags = [...document.querySelectorAll('[data-search-mode]')];
  const suggestions = document.querySelector('#search-suggestions');
  const detailModal = document.querySelector('#compat-dialog');
  if (
    !form ||
    !input ||
    !placeholder ||
    !contextualPlaceholder ||
    !modeTags.length ||
    !suggestions ||
    !detailModal
  )
    return;

  const initialSearchParams = new URLSearchParams(window.location.search);
  const isMenuSearch = window.parent !== window && initialSearchParams.get('embed') === 'menu';
  const sendMenuMessage = (type, payload = {}) => {
    const origin = location.protocol === 'file:' ? '*' : location.origin;
    window.parent.postMessage({ type, ...payload }, origin);
  };
  if (isMenuSearch) {
    document.body.classList.add('catalog-search-in-menu');
    const searchStage = form.closest('.search-stage');
    const updateMenuHeight = () => {
      sendMenuMessage('mk-menu-search-size', {
        height: Math.ceil(searchStage.getBoundingClientRect().height),
        dialogOpen: Boolean(document.querySelector('dialog[open]')),
      });
    };
    new ResizeObserver(updateMenuHeight).observe(searchStage);
    new MutationObserver(updateMenuHeight).observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    });
    document.addEventListener(
      'keydown',
      (event) => {
        if (
          event.key === 'Escape' &&
          !document.querySelector('dialog[open]') &&
          (event.target !== input || !input.value)
        ) {
          sendMenuMessage('mk-menu-search-close');
        }
      },
      { capture: true }
    );
  }
  if (!isMenuSearch) {
    const catalogUrl = new URL('catalog-groups.third.html', window.location.href);
    catalogUrl.search = initialSearchParams.toString();
    window.location.replace(catalogUrl.href);
    return;
  }
  const initialSearchMode = ['part', 'machine', 'engine'].includes(initialSearchParams.get('mode'))
    ? initialSearchParams.get('mode')
    : 'part';
  let searchMode = initialSearchMode;
  const hasExplicitSearchMode = ['part', 'machine', 'engine'].includes(initialSearchParams.get('mode'));
  let searchModeLocked = hasExplicitSearchMode;

  const setSearchMode = (mode) => {
    searchMode = mode;
    modeTags.forEach((tag) => {
      const isActive = tag.dataset.searchMode === searchMode;
      tag.classList.toggle('is-active', isActive);
      tag.setAttribute('aria-selected', String(isActive));
      tag.tabIndex = isActive ? 0 : -1;
    });
  };

  const {
    localCatalogProducts,
    localProductsBySku,
    machineSuggestionRows,
    machineBrands,
    machineModelsByBrand,
    getMachineBrandLabel,
    getMachineConfigurations,
    getLocalProductSuggestion,
    getCatalogGroupByPrefix,
    detectSearchMode,
  } = model;
  const { placeholderValuesByMode, partSuggestionRows, compatLabels } = config;
  const apiCatalog = sourceMode === 'api';
  const displayCompatibilityRow = (row) => searchCompatibilityCells(row, model.bodyStyleFromModel);
  const russianBrandAliases = new Map(config.russianBrandAliases);
  let selectedMachineBrand = '';
  let selectedMachineModel = '';
  let visibleMachineConfigurations = [];
  const getPlaceholderValues = () => placeholderValuesByMode[searchMode] || placeholderValuesByMode.part;
  let catalogSuggestionValues = [];
  let catalogSuggestionItems = [];
  let catalogSuggestionCount = 0;
  let suggestionLoading = false;
  let suggestionError = null;
  let suggestionLoadingStartedAt = 0;
  let suggestionLoadingToken = 0;
  const createSearchFieldMotion = (options) => createCatalogSearchField(options, { embedded: true });
  const mainSearchMotion = createSearchFieldMotion({
    field: input,
    container: form,
    placeholderNode: placeholder,
    ghostNode: contextualPlaceholder,
    getAnimatedValues: getPlaceholderValues,
    getGhostMatch: (value) =>
      getCatalogGhostMatch(value, {
        mode: searchMode,
        apiCatalog,
        catalogValues: catalogSuggestionValues,
        placeholderValues: getPlaceholderValues(),
        model,
      }),
  });
  const updateContextualPlaceholder = () => mainSearchMotion.updateGhost();
  const resetAnimation = () => mainSearchMotion.reset();
  const syncState = () => mainSearchMotion.sync();

  const escapeHtml = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[char]
    );
  const openDetailModal = mountEmbeddedSearchDialog({
    detailModal,
    input,
    applicabilityData,
    localCatalogProducts,
    localProductsBySku,
    apiCatalog,
    compatLabels,
    displayCompatibilityRow,
    createSearchFieldMotion,
    escapeHtml,
    updateMachineSuggestionFades: () => updateMachineSuggestionFades(),
    activatePartsResults: (url) => activatePartsResults(url),
  });
  const { getSuggestionGroup, getDisplaySuggestionItems } = model;
  const suggestionMinimum = () => (searchMode === 'engine' ? 1 : 3);
  const formatSuggestionCount = () => {
    const count = catalogSuggestionCount;
    const isGroupBrowse =
      searchMode === 'part' &&
      input.value.trim().length === 3 &&
      catalogSuggestionItems.some((item) => item.type === 'groupPrefix' && item.group);
    if (isGroupBrowse) {
      if (count === 1) return 'Найдена 1 товарная группа';
      return `Найдено ${count} товарных групп`;
    }
    if (searchMode === 'part') {
      if (count >= 5) return 'Найдено 5+ деталей';
      if (count === 1) return 'Найдена 1 деталь';
      if (count > 1) return `Найдено ${count} деталей`;
      return 'Детали не найдены';
    }
    if (searchMode === 'engine')
      return count === 1 ? 'Найден 1 код двигателя' : `Найдено ${count} кодов двигателя`;
    return count === 1 ? 'Найдена 1 модель автомобиля' : `Найдено ${count} моделей автомобилей`;
  };
  const machineSuggestionButton = (label, action, selected = false, value = label) =>
    `<button class="machine-suggestion-option mk-vehicle-picker__option${selected ? ' is-selected' : ''}" type="button" data-machine-${action}="${escapeHtml(value)}">${escapeHtml(label)}</button>`;
  const machineSuggestionScrollMarkup =
    '<div class="mk-scroll-indicator mk-scroll-indicator--vertical machine-suggestion-scroll-control" aria-hidden="true"><span class="mk-scroll-indicator__track machine-suggestion-scroll-track"><span class="mk-scroll-indicator__thumb machine-suggestion-scroll-thumb"></span></span></div>';
  const updateMachineSuggestionFades = () => {
    const sync = () =>
      suggestions.querySelectorAll('.machine-suggestion-scroll-frame').forEach((frame) => {
        const list = frame.querySelector('.machine-suggestion-list');
        const shell = frame.parentElement;
        const thumb = shell?.querySelector('.machine-suggestion-scroll-thumb');
        if (!list || !thumb) {
          frame.classList.remove('is-fade-scroll');
          frame.classList.remove('is-scrollable');
          shell?.classList.remove('is-scrollable');
          return;
        }
        const label = frame.querySelector('.machine-suggestion-label');
        const optionCount = list.querySelectorAll('.machine-suggestion-option').length;
        const maxHeight = parseFloat(getComputedStyle(frame).maxHeight);
        const contentHeight = (label?.offsetHeight || 0) + list.scrollHeight;
        const maxScroll = Math.max(0, frame.scrollHeight - frame.clientHeight);
        const hasOverflow = optionCount > 2 && Number.isFinite(maxHeight) && contentHeight > maxHeight + 1;
        frame.classList.toggle(
          'is-fade-scroll',
          optionCount > 2 && Number.isFinite(maxHeight) && contentHeight > maxHeight + 1
        );
        frame.classList.toggle('is-scrollable', hasOverflow);
        shell?.classList.toggle('is-scrollable', hasOverflow);
        if (hasOverflow) {
          const control = shell?.querySelector('.machine-suggestion-scroll-control');
          const controlStyle = control ? getComputedStyle(control) : null;
          const topOffset = parseFloat(controlStyle?.top || '0') || 0;
          const bottomOffset = parseFloat(controlStyle?.bottom || '0') || 0;
          const trackHeight = Math.max(0, frame.clientHeight - topOffset - bottomOffset);
          const thumbHeight = Math.min(100, (trackHeight / frame.scrollHeight) * 100);
          const thumbOffset = maxScroll ? (frame.scrollTop / maxScroll) * (100 - thumbHeight) : 0;
          thumb.style.setProperty('--mk-machine-suggestion-scroll-thumb-height', `${thumbHeight}%`);
          thumb.style.setProperty('--mk-machine-suggestion-scroll-thumb-offset', `${thumbOffset}%`);
        }
        if (frame.dataset.machineScrollBound !== 'true') {
          frame.addEventListener('scroll', sync, { passive: true });
          frame.dataset.machineScrollBound = 'true';
        }
      });
    sync();
    requestAnimationFrame(sync);
  };
  const updateMachineSuggestionLayout = (preserveBrandScrollTop = null, animateSelectedBrand = false) => {
    if (Number.isFinite(preserveBrandScrollTop)) {
      const frame = suggestions.querySelector(
        '.machine-suggestion-layout.has-selected-brand .machine-suggestion-scroll-frame'
      );
      if (frame)
        frame.scrollTop = Math.max(
          0,
          Math.min(preserveBrandScrollTop, frame.scrollHeight - frame.clientHeight)
        );
    }
    updateMachineSuggestionFades();
    if (animateSelectedBrand) {
      const selected = suggestions.querySelector(
        '.machine-suggestion-layout.has-selected-brand .machine-suggestion-option.is-selected'
      );
      if (selected) {
        selected.classList.add('is-color-entering');
        selected.offsetWidth;
        requestAnimationFrame(() => selected.classList.remove('is-color-entering'));
      }
    }
  };
  const renderMachineConfigurations = () => {
    const configurations = getMachineConfigurations(selectedMachineBrand, selectedMachineModel);
    visibleMachineConfigurations = configurations;
    suggestions.hidden = false;
    if (window.matchMedia('(max-width:650px)').matches && configurations.length) {
      renderSuggestionContent(
        window.MasterKitComponents.renderMobileVehicleConfigurations(
          renderCompatibilityModel(selectedMachineModel, escapeHtml),
          configurations,
          escapeHtml
        )
      );
      return;
    }
    const rows = configurations
      .map((configuration, index) => {
        const repeatedModification =
          index > 0 && configurations[index - 1].modification === configuration.modification;
        const hasFollowingModification =
          index < configurations.length - 1 &&
          configurations[index + 1].modification === configuration.modification;
        const modificationCell = repeatedModification
          ? '<span class="machine-configurations-cell machine-configurations-modification" role="cell" aria-hidden="true"></span>'
          : `<span class="machine-configurations-cell machine-configurations-modification" role="cell">${escapeHtml(configuration.modification)}</span>`;
        return `<button class="machine-configurations-row mk-machine-row mk-machine-row--configuration mk-search-configurations__row${repeatedModification ? ' is-modification-continuation' : ''}${hasFollowingModification ? ' is-modification-group-start' : ''}" role="row" type="button" data-machine-configuration="${index}">${modificationCell}<span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.bodyStyle || '—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.dates || '—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.displacement || '—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.engineCode || '—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.power || '—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.fuel || '—')}</span></button>`;
      })
      .join('');
    renderSuggestionContent(
      `<section class="machine-configurations mk-search-configurations"><div class="machine-configurations-table mk-search-configurations__table" role="table" aria-label="Конфигурации автомобиля"><div class="machine-configurations-row mk-search-configurations__row is-header" role="row"><span class="machine-configurations-cell mk-search-configurations__cell" role="columnheader">Модификация</span><span class="machine-configurations-cell mk-search-configurations__cell" role="columnheader">Кузов</span><span class="machine-configurations-cell mk-search-configurations__cell" role="columnheader">Годы</span><span class="machine-configurations-cell mk-search-configurations__cell machine-configurations-engine-header" role="columnheader">Двигатель: объем, код, мощность</span><span class="machine-configurations-cell mk-search-configurations__cell" role="columnheader">Топливо</span></div>${rows || '<p class="search-suggestion-empty mk-search-suggestion__empty">Конфигурации не найдены</p>'}</div></section>`,
      true
    );
  };
  let suggestionContentSwapToken = 0;
  const clearSuggestions = () => {
    suggestionContentSwapToken += 1;
    suggestions.hidden = true;
    suggestions.innerHTML = '';
  };
  const hideMachineSuggestions = clearSuggestions;
  const getSuggestionStateDuration = () => {
    const seconds = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-search-state')
    );
    return Number.isFinite(seconds) ? seconds * 1000 : 360;
  };
  const renderSuggestionContent = (markup, animate = false, onRendered) => {
    const token = ++suggestionContentSwapToken;
    const nextMarkup = `<div class="search-suggestions-content">${markup}</div>`;
    const current = suggestions.querySelector('.search-suggestions-content');
    if (!animate || !current) {
      suggestions.innerHTML = nextMarkup;
      onRendered?.();
      return;
    }
    current.classList.add('is-leaving');
    window.setTimeout(() => {
      if (token !== suggestionContentSwapToken) return;
      suggestions.innerHTML = nextMarkup;
      const next = suggestions.querySelector('.search-suggestions-content');
      if (!next) return;
      next.classList.add('is-entering');
      onRendered?.();
      requestAnimationFrame(() => {
        if (token !== suggestionContentSwapToken) return;
        next.classList.add('is-visible');
      });
    }, getSuggestionStateDuration());
  };
  const suggestionLoader = () =>
    `<div class="search-suggestions-content"><div class="search-suggestions-loader" role="status" aria-live="polite"><span class="sr-only">Подбираем варианты</span><div class="search-suggestions-skeleton" aria-hidden="true"><div class="search-suggestions-skeleton-row"><i class="search-suggestions-skeleton-thumb"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--title"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--code"></i></div><div class="search-suggestions-skeleton-row"><i class="search-suggestions-skeleton-thumb"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--title"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--code"></i></div><div class="search-suggestions-skeleton-row"><i class="search-suggestions-skeleton-thumb"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--title"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--code"></i></div></div></div></div>`;
  const { renderMachineSuggestions, renderEngineSuggestions } = createVehicleSuggestionViews({
    suggestions,
    input,
    model,
    machineBrands,
    machineModelsByBrand,
    getMachineBrandLabel,
    apiCatalog,
    machineSuggestionButton,
    machineSuggestionScrollMarkup,
    escapeHtml,
    renderSuggestionContent,
    updateMachineSuggestionLayout,
    renderMachineConfigurations,
    getVehicleSelection: () => ({ brand: selectedMachineBrand, model: selectedMachineModel }),
    selectBrand: (brand) => {
      selectedMachineBrand = brand;
    },
    isLoading: () => suggestionLoading,
    invalidatePendingRender: () => {
      suggestionContentSwapToken += 1;
    },
    getCatalogSuggestionItems: () => catalogSuggestionItems,
  });
  const getSearchLoadingDuration = () => {
    const seconds = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-search-loading')
    );
    return Number.isFinite(seconds) ? seconds * 1000 : 360;
  };
  const setSuggestionLoading = (isLoading) => {
    if (isLoading) {
      suggestionLoading = true;
      suggestionLoadingStartedAt = performance.now();
      suggestionLoadingToken += 1;
      renderSuggestions();
      return;
    }
    const token = suggestionLoadingToken;
    const delay = Math.max(0, getSearchLoadingDuration() - (performance.now() - suggestionLoadingStartedAt));
    window.setTimeout(() => {
      if (token !== suggestionLoadingToken) return;
      suggestionLoading = false;
      renderSuggestions({ animate: true });
    }, delay);
  };
  const renderSuggestions = ({ animate = false } = {}) => {
    if (searchMode === 'machine') {
      renderMachineSuggestions({ animate });
      return;
    }
    if (searchMode === 'engine') {
      renderEngineSuggestions({ animate });
      return;
    }
    suggestions.classList.remove('is-machine-suggestions');
    const query = input.value.trim();
    const shouldShow = query.length >= suggestionMinimum();
    suggestions.hidden = !shouldShow;
    if (!shouldShow) {
      suggestionContentSwapToken += 1;
      suggestions.innerHTML = '';
      return;
    }

    if (suggestionLoading) {
      suggestions.innerHTML = suggestionLoader();
      return;
    }

    if (suggestionError) {
      renderSuggestionContent(
        '<p class="search-suggestion-empty" role="status">Не удалось загрузить подсказки</p>',
        animate
      );
      return;
    }
    if (!catalogSuggestionItems.length) {
      renderSuggestionContent('<p class="search-suggestion-empty">Ничего не найдено</p>', animate);
      return;
    }

    const displayItems = getDisplaySuggestionItems(catalogSuggestionItems);
    const groups = groupSuggestionRows(displayItems, searchMode, getSuggestionGroup);
    renderSuggestionContent(renderSuggestionResults(formatSuggestionCount(), groups), animate);
  };
  const getEnterSuggestion = () => {
    const normalizedQuery = input.value.trim().toLocaleUpperCase('ru');
    if (!normalizedQuery) return null;
    if (searchMode === 'engine') return catalogSuggestionItems[0] ?? null;
    const ghostValue = `${normalizedQuery}${contextualPlaceholder.textContent || ''}`;
    if (
      contextualPlaceholder.classList.contains('is-visible') &&
      ghostValue.length > normalizedQuery.length
    ) {
      const product = localProductsBySku.get(ghostValue);
      return product
        ? getLocalProductSuggestion(product, getCatalogGroupByPrefix(ghostValue))
        : { value: ghostValue, type: 'article', sku: ghostValue };
    }
    const displayItems = getDisplaySuggestionItems(catalogSuggestionItems);
    const exactMatch = displayItems.find((item) => {
      const value = String(item?.value || '').toLocaleUpperCase('ru');
      return item?.type !== 'groupPrefix' && value === normalizedQuery;
    });
    if (exactMatch) return exactMatch;
    const match = displayItems.find((item) => {
      const value = String(item?.value || '').toLocaleUpperCase('ru');
      return item?.type !== 'groupPrefix' && value.startsWith(normalizedQuery);
    });
    if (match) return match;
    return null;
  };
  const openVehicleSearchSuggestion = (suggestion) => {
    const value = String(suggestion?.value || '').trim();
    if (!value) return false;
    const row = machineSuggestionRows.find(
      (item) => item.value.toLocaleUpperCase('ru') === value.toLocaleUpperCase('ru')
    );
    if (row) {
      selectedMachineBrand = row.group;
      selectedMachineModel = row.label;
      input.value = row.value;
    }
    syncState();
    renderMachineConfigurations();
    return true;
  };
  const openEngineSearchSuggestion = (suggestion) => {
    const value = String(suggestion?.value || '')
      .trim()
      .toLocaleUpperCase('ru');
    if (!value) return false;
    const url = `masterkit-parts-catalog.html?mode=engine&engine=${encodeURIComponent(value)}`;
    if (isMenuSearch) {
      sendMenuMessage('mk-menu-search-navigate', { url });
      return true;
    }
    window.location.assign(url);
    return true;
  };
  let partsResultsActivationPromise = null;
  let partsResultsStylesPromise = null;
  const activatePartsResults = async (url) => {
    if (document.body.classList.contains('parts-catalog-page')) {
      window.location.href = url;
      return;
    }
    try {
      history.pushState({ partsResults: true }, '', url);
    } catch (error) {
      window.location.href = url;
      return;
    }
    const resultShell = document.querySelector('#parts-results-shell');
    if (!resultShell) {
      window.location.href = url;
      return;
    }
    const resultTabs = resultShell.querySelector('.tabs');
    const searchModeTags = document.querySelector('#search-main .search-static-tags');
    const preparePartsResults = async () => {
      document.body.classList.add(
        'parts-catalog-page',
        'standalone-parts-results-page',
        'parts-results-pending'
      );
      document.querySelector('#search-main')?.classList.add('parts-results-search');
      const resultsEyebrow = document.querySelector('#search-main .search-eyebrow');
      if (resultsEyebrow) resultsEyebrow.textContent = 'Результаты поиска';
      suggestions.hidden = true;
      suggestions.innerHTML = '';
      if (!document.querySelector('.parts-results-sticky-region')) {
        const stickyRegion = document.createElement('div');
        stickyRegion.className = 'parts-results-sticky-region';
        resultShell.parentNode.insertBefore(stickyRegion, resultShell);
        stickyRegion.append(form);
        searchModeTags?.remove();
        if (resultTabs) stickyRegion.append(resultTabs);
      }
      if (!partsResultsStylesPromise) {
        partsResultsStylesPromise = new Promise((resolve, reject) => {
          const styles = document.createElement('link');
          styles.rel = 'stylesheet';
          styles.href = 'masterkit-catalog-results.css?v=results-layout-2';
          styles.onload = resolve;
          styles.onerror = reject;
          document.head.append(styles);
        });
      }
      await partsResultsStylesPromise;
      resultShell.hidden = false;
      if (!partsResultsActivationPromise) {
        partsResultsActivationPromise = new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'masterkit-catalog.js?v=category-filter-5';
          script.onload = () => Promise.resolve(window.masterkitInlineCatalogReady).then(resolve, reject);
          script.onerror = reject;
          document.body.append(script);
        });
      }
      await partsResultsActivationPromise;
      document.body.classList.remove('parts-results-pending');
      document.body.classList.add('parts-results-ready');
    };
    try {
      if (document.startViewTransition) {
        await document.startViewTransition(preparePartsResults).finished;
      } else {
        await preparePartsResults();
      }
    } catch (error) {
      window.location.href = url;
    }
  };
  const openMachineConfiguration = (configuration) => {
    if (!configuration) return;
    const vehicleId =
      configuration.vehicleId ||
      [selectedMachineBrand, selectedMachineModel, configuration.modification]
        .join(' ')
        .toLocaleLowerCase('ru')
        .replace(/[^a-zа-яё0-9]+/gi, '-')
        .replace(/^-|-$/g, '');
    const params = new URLSearchParams({
      vehicleId,
      make: selectedMachineBrand,
      model: selectedMachineModel,
      modification: configuration.modification,
      dates: configuration.dates,
      engine: configuration.engineCode,
      power: configuration.power,
      fuel: configuration.fuel,
    });
    const url = `masterkit-parts-catalog.html?${params.toString()}`;
    if (isMenuSearch) {
      sendMenuMessage('mk-menu-search-navigate', { url });
      return;
    }
    if (window.matchMedia('(max-width:650px)').matches) window.location.assign(url);
    else activatePartsResults(url);
  };
  window.addEventListener('popstate', () => {
    if (
      document.body.classList.contains('parts-catalog-page') &&
      !new URLSearchParams(window.location.search).has('vehicleId')
    ) {
      window.location.reload();
    }
  });
  const openEnterSuggestion = () => {
    const suggestion = getEnterSuggestion();
    if (!suggestion) return false;
    const value = String(suggestion.value || '').toLocaleUpperCase('ru');
    if (searchMode === 'machine') return openVehicleSearchSuggestion(suggestion);
    if (searchMode === 'engine') return openEngineSearchSuggestion(suggestion);
    input.value = value;
    syncState();
    suggestions.hidden = true;
    suggestions.innerHTML = '';
    openDetailModal(value, getSuggestionGroup(suggestion), suggestion.image || '', input);
    return true;
  };

  const setSuggestionItems = (items) => {
    const prepared = prepareSuggestions(
      items,
      input.value,
      searchMode,
      model,
      apiCatalog ? [] : partSuggestionRows
    );
    catalogSuggestionItems = prepared.items;
    catalogSuggestionValues = prepared.values;
    catalogSuggestionCount = prepared.count;
    updateContextualPlaceholder();
    renderSuggestions();
  };

  const requestCatalogSuggestions = bindSuggestionRequests({
    input,
    getMode: () => searchMode,
    suggest: async (request) =>
      apiCatalog && request.mode === 'machine'
        ? model.getMachineSuggestionItems(request.query)
        : searchService.suggest(request),
    setLoading: setSuggestionLoading,
    setItems: setSuggestionItems,
    onError: apiCatalog
      ? (error) => {
          suggestionError = error;
        }
      : undefined,
  });

  const normalizeInput = () => {
    const value = input.value;
    const normalized = value.toLocaleUpperCase('ru');
    const trimmed = normalized.trim();
    const alias = russianBrandAliases.get(trimmed);
    const nextValue = alias ? normalized.replace(trimmed, alias) : normalized;
    if (value === nextValue) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = nextValue;
    if (start !== null && end !== null) {
      const nextCaret = alias ? nextValue.length : start;
      input.setSelectionRange(nextCaret, nextCaret + (end - start));
    }
  };

  suggestions.addEventListener('mousedown', (event) => {
    if (
      searchMode === 'machine' &&
      event.target.closest(
        '[data-machine-brand],[data-machine-model],[data-machine-configuration],[data-machine-config-toggle]'
      )
    )
      event.preventDefault();
  });
  suggestions.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-machine-config-toggle]');
    if (toggle) {
      window.MasterKitComponents.toggleMobileVehicleConfigurations(toggle);
      return;
    }
    const configuration = event.target.closest('[data-machine-configuration]');
    if (configuration) {
      const configurationIndex = Number(configuration.dataset.machineConfiguration);
      const currentConfigurations = visibleMachineConfigurations.length
        ? visibleMachineConfigurations
        : getMachineConfigurations(selectedMachineBrand, selectedMachineModel);
      const selectedConfiguration = currentConfigurations[configurationIndex];
      if (selectedConfiguration) {
        openMachineConfiguration(selectedConfiguration);
        return;
      }
    }
    const brand = event.target.closest('[data-machine-brand]');
    if (brand && searchMode === 'machine') {
      const brandScrollFrame = suggestions.querySelector('.machine-suggestion-scroll-frame');
      const preserveBrandScrollTop = brandScrollFrame?.scrollTop || 0;
      selectedMachineBrand = brand.dataset.machineBrand || '';
      selectedMachineModel = '';
      input.value = selectedMachineBrand;
      syncState();
      renderMachineSuggestions({ preserveBrandScrollTop, animateSelectedBrand: true });
      window.setTimeout(() => input.focus({ preventScroll: true }), 0);
      return;
    }
    const model = event.target.closest('[data-machine-model]');
    if (model && searchMode === 'machine') {
      const value = [selectedMachineBrand, model.dataset.machineModel || ''].filter(Boolean).join(' ');
      openVehicleSearchSuggestion({ value });
      return;
    }
    const suggestion = event.target.closest('[data-suggestion-value]');
    if (!suggestion) return;
    if (searchMode === 'machine') {
      openVehicleSearchSuggestion({ value: suggestion.dataset.suggestionValue || '' });
      return;
    }
    if (searchMode === 'engine') {
      openEngineSearchSuggestion({ value: suggestion.dataset.suggestionValue || '' });
      return;
    }
    openDetailModal(
      suggestion.dataset.suggestionValue || '',
      suggestion.dataset.suggestionTitle || '',
      suggestion.dataset.suggestionImage || '',
      suggestion
    );
  });
  modeTags.forEach((tag) =>
    tag.addEventListener('click', () => {
      const nextMode = tag.dataset.searchMode;
      searchModeLocked = true;
      if (nextMode !== searchMode) requestCatalogSuggestions.cancel();
      if (nextMode !== searchMode) clearSuggestions();
      const previousMode = searchMode;
      setSearchMode(nextMode);
      if (previousMode !== nextMode) {
        input.value = '';
        syncState();
      }
      if (nextMode === 'machine') {
        selectedMachineBrand = '';
        selectedMachineModel = '';
        renderMachineSuggestions();
        return;
      }
      if (nextMode === 'engine') {
        renderEngineSuggestions();
        return;
      }
      if (input.value) requestCatalogSuggestions(input.value);
      else resetAnimation();
    })
  );
  input.addEventListener('input', () => {
    normalizeInput();
    selectedMachineModel = '';
    const normalized = input.value.trim().toLocaleUpperCase('ru');
    if (!searchModeLocked) {
      const detectedMode = detectSearchMode(input.value, searchMode);
      if (detectedMode !== searchMode) {
        searchModeLocked = true;
        setSearchMode(detectedMode);
      }
    }
    if (searchMode === 'machine') {
      const exactBrand = machineBrands.find((brand) => brand === normalized);
      if (exactBrand) {
        selectedMachineBrand = exactBrand;
      } else if (
        selectedMachineBrand &&
        normalized !== selectedMachineBrand &&
        !normalized.startsWith(`${selectedMachineBrand} `)
      ) {
        selectedMachineBrand = '';
      }
    }
    syncState();
    requestCatalogSuggestions(input.value);
  });
  input.addEventListener('focus', () => {
    if (searchMode === 'machine') renderMachineSuggestions();
    else if (searchMode === 'engine') renderEngineSuggestions();
  });
  input.addEventListener('blur', (event) => {
    if (
      searchMode === 'machine' &&
      !window.matchMedia('(max-width:650px)').matches &&
      !suggestions.contains(event.relatedTarget)
    )
      hideMachineSuggestions();
  });
  suggestions.addEventListener('focusout', (event) => {
    if (
      searchMode === 'machine' &&
      !window.matchMedia('(max-width:650px)').matches &&
      event.relatedTarget !== input &&
      !suggestions.contains(event.relatedTarget)
    )
      hideMachineSuggestions();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && openEnterSuggestion()) {
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape') {
      input.value = '';
      syncState();
      requestCatalogSuggestions.cancel();
      input.blur();
    }
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isMenuSearch && input.value.trim()) {
      const query = new URLSearchParams({ q: input.value.trim(), mode: searchMode });
      sendMenuMessage('mk-menu-search-navigate', { url: `catalog-groups.third.html?${query}` });
    }
  });
  const initialQuery = initialSearchParams.get('q')?.trim() || '';
  if (initialSearchParams.has('vehicleId')) {
    activatePartsResults(window.location.href);
  } else if (initialQuery) {
    input.value = initialQuery;
    if (!hasExplicitSearchMode) {
      const detectedMode = detectSearchMode(initialQuery, searchMode);
      if (detectedMode !== searchMode) {
        searchMode = detectedMode;
        searchModeLocked = true;
      }
    }
    setSearchMode(searchMode);
    syncState();
    requestCatalogSuggestions(initialQuery);
  } else {
    setSearchMode(searchMode);
    syncState();
    if (apiCatalog && input.value.trim()) input.dispatchEvent(new Event('input'));
    else if (document.activeElement === input && searchMode === 'machine') renderMachineSuggestions();
    else if (searchMode === 'engine') renderEngineSuggestions();
  }
}
