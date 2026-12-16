import { apiVehicleUrl, compatibilitySearchText } from '../../view-models/compatibility.js';
import { renderCompatibilityEngineCodes } from '../../components/compatibility-markup.js';

export function mountGroupSearchDialog({
  detailModal,
  input,
  applicabilityData,
  localCatalogProducts,
  localProductsBySku,
  apiCatalog,
  compatLabels,
  displayCompatibilityRow,
  createCatalogSearchField,
  escapeHtml,
  updateMachineSuggestionFades,
  activatePartsResults,
}) {
  const compatQuery = document.querySelector('#compat-query');
  const compatModal = detailModal.querySelector('.compat-modal');
  const compatTop = compatModal?.querySelector('.compat-top');
  const compatQueryPlaceholder = document.querySelector('#compat-query-placeholder');
  const compatQueryGhost = document.querySelector('#compat-query-ghost');
  const compatBody = document.querySelector('#compat-table-body');
  const compatEmpty = document.querySelector('#compat-empty');
  const compatResults = document.querySelector('#compat-results');
  const compatScrollContainer = compatResults;
  const compatTableWrap = document.querySelector('#compat-table-wrap');
  const compatSummary = document.querySelector('#compat-summary');
  const compatViewToggle = document.querySelector('#compat-view-toggle');
  const compatFitCount = document.querySelector('#compat-fit-count');
  const compatSearch = document.querySelector('.compat-search');
  const initialProductHeader = new URLSearchParams(window.location.search).get('header') !== 'classic';
  let activeHeaderVariant = initialProductHeader ? 'product' : 'classic';
  const classicHeader = document.querySelector('.compat-header--classic');
  const productHeader = document.querySelector('.compat-header--product');
  const headerSwitchButtons = [...document.querySelectorAll('[data-compat-header]')];
  if (classicHeader) classicHeader.hidden = initialProductHeader;
  if (productHeader) productHeader.hidden = !initialProductHeader;
  const compatPhoto = document.querySelector('#compat-photo');
  const compatPhotoFrame = compatPhoto?.closest('.compat-photo-frame');
  const compatProductPhotoFrame = document
    .querySelector('#compat-product-photo')
    ?.closest('.compat-photo-frame');
  const compatHeadingCopy = document.querySelector('.compat-heading-copy');
  const compatHoverBand = document.querySelector('#compat-hover-band');
  const compatHoverLabels = [...compatHoverBand.querySelectorAll('span')];

  const compatibilityData = { ...applicabilityData };
  let compatPointerY = null;
  let hoveredCompatibilityRow = null;
  const hideCompatibilityHover = () => {
    hoveredCompatibilityRow?.classList.remove('is-hovered');
    hoveredCompatibilityRow = null;
    compatHoverBand.classList.remove('is-visible');
    const summaryBand = compatSummary.querySelector('.compat-summary-hover-band');
    if (summaryBand) summaryBand.style.display = 'none';
  };
  const updateCompatibilitySummaryHover = (clientY) => {
    const band = compatSummary.querySelector('.compat-summary-hover-band');
    if (!compatCollapsed || !band) return;
    const modificationColumn = compatSummary
      .querySelector('.compat-summary-modifications')
      ?.getBoundingClientRect();
    const target =
      modificationColumn &&
      document
        .elementFromPoint(modificationColumn.left + modificationColumn.width / 2, clientY)
        ?.closest('.compat-summary-modification');
    if (!target || !compatSummary.contains(target)) {
      band.style.display = 'none';
      return;
    }
    let top = 0;
    let element = target;
    while (element && element !== compatSummary) {
      top += element.offsetTop;
      element = element.offsetParent;
    }
    band.style.top = `${top}px`;
    band.style.height = `${target.offsetHeight}px`;
    band.style.display = 'block';
  };
  const updateCompatibilityHover = (clientY) => {
    const tableRows = compatBody.rows;
    if (compatCollapsed || !tableRows.length || window.matchMedia('(max-width:650px)').matches) {
      hideCompatibilityHover();
      return;
    }
    let low = 0;
    let high = tableRows.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (tableRows[middle].getBoundingClientRect().bottom <= clientY) low = middle + 1;
      else high = middle;
    }
    const row = tableRows[low];
    if (!row || row.getBoundingClientRect().top > clientY) {
      hideCompatibilityHover();
      return;
    }
    const rowRect = row.getBoundingClientRect();
    if (hoveredCompatibilityRow !== row) {
      hoveredCompatibilityRow?.classList.remove('is-hovered');
      row.classList.add('is-hovered');
      hoveredCompatibilityRow = row;
    }
    compatHoverBand.style.top = `${rowRect.top - compatTableWrap.getBoundingClientRect().top}px`;
    compatHoverBand.style.height = `${rowRect.height}px`;
    compatHoverLabels[0].textContent = row.querySelector('.compat-group-0') ? '' : row.dataset.brand;
    compatHoverLabels[1].textContent = row.querySelector('.compat-group-1') ? '' : row.dataset.model;
    compatHoverLabels[2].textContent = row.querySelector('.compat-group-2') ? '' : row.dataset.modification;
    compatHoverBand.classList.add('is-visible');
  };
  let compatibilityHoverFrame = null;
  const scheduleCompatibilityHover = () => {
    if (compatibilityHoverFrame !== null) return;
    compatibilityHoverFrame = requestAnimationFrame(() => {
      compatibilityHoverFrame = null;
      if (compatPointerY === null) return;
      if (compatCollapsed) updateCompatibilitySummaryHover(compatPointerY);
      else updateCompatibilityHover(compatPointerY);
    });
  };

  const parseFit = (fit) => {
    const parts = String(fit || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return null;
    const brand = parts.shift();
    const codeIndex = parts.findIndex((part) => part.startsWith('('));
    if (codeIndex < 0) return { make: brand, model: parts.shift() || '', modification: parts.join(' ') };
    const model = parts.splice(0, codeIndex + 1).join(' ');
    return { make: brand, model, modification: parts.join(' ') };
  };
  if (!apiCatalog)
    localCatalogProducts.forEach((product) => {
      const sku = String(product?.sku || '').toLocaleUpperCase('ru');
      if (!sku || compatibilityData[sku]?.length || !Array.isArray(product?.fits)) return;
      const rows = product.fits.map(parseFit).filter(Boolean);
      if (rows.length) compatibilityData[sku] = rows;
    });
  let activeDetailValue = '';
  const activeCompatibilityRows = () => {
    const rows = compatibilityData[activeDetailValue];
    return Array.isArray(rows) ? rows : [];
  };
  let compatCollapsed = true;
  const compatModelMarkup = (value) =>
    escapeHtml(value).replace(/(\([^)]*\))/g, '<span class="compat-model-code">$1</span>');
  const compatEngineMarkup = (value) => renderCompatibilityEngineCodes(value, escapeHtml);
  const compatKey = (...parts) => JSON.stringify(parts);
  const compatibilityVehicleId = (brand, model, modification) =>
    [brand, model, modification]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase('ru')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '');
  const compatibilityCatalogUrl = (row) => {
    if (apiCatalog) {
      const [make, model, modification, , dates, engineCode, powerHp, fuel, vehicleId] = row;
      return apiVehicleUrl({ vehicleId, make, model, modification, dates, engineCode, powerHp, fuel });
    }
    const [brand, model, modification, bodyStyle, dates, engineCode, power, fuel] = row;
    const params = new URLSearchParams({
      vehicleId: compatibilityVehicleId(String(brand ?? ''), String(model ?? ''), String(modification ?? '')),
      make: String(brand ?? ''),
      model: String(model ?? ''),
      modification: String(modification ?? ''),
      body: String(bodyStyle ?? ''),
      dates: String(dates ?? ''),
      engine: String(engineCode ?? ''),
      power: String(power ?? ''),
      fuel: String(fuel ?? ''),
    });
    return `masterkit-parts-catalog.html?${params.toString()}`;
  };
  const syncCompatibilityYearsLayout = () => {
    if (compatCollapsed || !compatTableWrap) return;
    const yearValues = [...compatBody.querySelectorAll('.compat-years-value')];
    compatTableWrap.classList.remove('is-years-wrapped');
    const shouldWrap = yearValues.some((value) => {
      const cell = value.closest('td');
      return cell && value.scrollWidth > cell.clientWidth - 14;
    });
    compatTableWrap.classList.toggle('is-years-wrapped', shouldWrap);
  };
  const syncCompatibilityHeaderPhoto = () => {
    if (activeHeaderVariant === 'product') {
      if (compatProductPhotoFrame)
        compatProductPhotoFrame.style.height = window.matchMedia('(max-width:650px)').matches
          ? '100px'
          : '140px';
      return;
    }
    if (!compatPhotoFrame || !compatHeadingCopy) return;
    if (window.matchMedia('(max-width:650px)').matches) {
      compatPhotoFrame.style.height = '50px';
      return;
    }
    compatPhotoFrame.style.height = `${compatHeadingCopy.scrollHeight}px`;
  };
  const applyCompatibilityHeaderVariant = (variant, { preserveVisibility = false } = {}) => {
    activeHeaderVariant = variant === 'product' ? 'product' : 'classic';
    compatModal?.classList.toggle('is-product-header', activeHeaderVariant === 'product');
    if (classicHeader) classicHeader.hidden = preserveVisibility ? false : activeHeaderVariant === 'product';
    if (productHeader) productHeader.hidden = preserveVisibility ? false : activeHeaderVariant !== 'product';
    headerSwitchButtons.forEach((button) => {
      const isActive = button.dataset.compatHeader === activeHeaderVariant;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
    requestAnimationFrame(syncCompatibilityHeaderPhoto);
  };
  const setCompatibilityHeaderVariant = (variant) => {
    applyCompatibilityHeaderVariant(variant);
  };
  setCompatibilityHeaderVariant(activeHeaderVariant);
  const compatAnchor = (key, value, className) =>
    `<span class="${className}" data-compat-key="${escapeHtml(key)}">${className === 'compat-summary-model' ? compatModelMarkup(value) : escapeHtml(value)}</span>`;
  const renderCompatibilitySummary = (matches) => {
    const brands = new Map();
    matches.forEach(([brand, model, modification]) => {
      if (!brands.has(brand)) brands.set(brand, new Map());
      const models = brands.get(brand);
      if (!models.has(model)) models.set(model, new Set());
      models.get(model).add(modification);
    });
    compatSummary.innerHTML =
      '<div class="compat-summary-hover-band" aria-hidden="true"></div>' +
      [...brands]
        .map(
          ([brand, models]) =>
            `<section class="compat-summary-group" aria-label="${escapeHtml(brand)}">${compatAnchor(compatKey(brand), brand, 'compat-summary-brand')}<div class="compat-summary-models">${[...models].map(([model, modifications]) => `<div class="compat-summary-model-row">${compatAnchor(compatKey(brand, model), model, 'compat-summary-model')}<span class="compat-summary-modifications">${[...modifications].map((modification) => compatAnchor(compatKey(brand, model, modification), modification, 'compat-summary-modification')).join('')}</span></div>`).join('')}</div></section>`
        )
        .join('');
  };
  const renderCompatibility = (resetScroll = true) => {
    const rows = activeCompatibilityRows()
      .filter((row) =>
        compatibilitySearchText(row).includes(compatQuery.value.trim().toLocaleLowerCase('ru'))
      )
      .map(displayCompatibilityRow);
    if (compatFitCount)
      compatFitCount.textContent = rows.length
        ? `Подходит для ${rows.length} ${rows.length === 1 ? 'автомобиля' : 'автомобилей'}`
        : 'Совместимость не найдена';
    compatSummary.hidden = !compatCollapsed;
    compatTableWrap.hidden = compatCollapsed;
    compatViewToggle.textContent = compatCollapsed ? 'Развернуть' : 'Свернуть';
    compatViewToggle.setAttribute('aria-expanded', String(!compatCollapsed));
    renderCompatibilitySummary(rows);
    compatTableWrap.classList.remove('is-years-wrapped');
    const spanFor = (start, columns) => {
      let end = start + 1;
      while (
        end < rows.length &&
        rows[start].slice(0, columns).every((value, column) => value === rows[end][column])
      )
        end++;
      return end - start;
    };
    compatBody.innerHTML = rows
      .map((row, index) => {
        const previous = rows[index - 1];
        const sameBrand = previous && row[0] === previous[0];
        const sameModel = sameBrand && row[1] === previous[1];
        const sameModification = sameModel && row[2] === previous[2];
        const groupClass = !sameBrand
          ? 'brand-start'
          : !sameModel
            ? 'model-start'
            : !sameModification
              ? 'modification-start'
              : '';
        const groupCell = (column, first) =>
          first
            ? `<td class="compat-group compat-group-${column}" rowspan="${spanFor(index, column + 1)}" data-label="${compatLabels[column]}"><span class="compat-sticky-label" data-compat-key="${escapeHtml(compatKey(...row.slice(0, column + 1)))}">${column === 1 ? compatModelMarkup(row[column]) : escapeHtml(row[column])}</span></td>`
            : '';
        const dataCells = row
          .slice(3, 8)
          .map((value, column) => {
            const dateParts = String(value).split(/\s+-\s+/);
            const content =
              column === 1
                ? `<span class="compat-years-value${dateParts.length > 1 ? ' has-range' : ''}"><span>${escapeHtml(dateParts[0] || '')}</span><span>${escapeHtml(dateParts.slice(1).join(' - ') || '')}</span></span>`
                : column === 2
                  ? compatEngineMarkup(value)
                  : escapeHtml(value);
            return `<td class="compat-data" data-col="${column + 3}" data-label="${compatLabels[column + 3]}">${content}</td>`;
          })
          .join('');
        const catalogUrl = compatibilityCatalogUrl(row);
        const rowLabel = [row[0], row[1], row[2]].filter(Boolean).join(' ');
        return `<tr class="${groupClass}" data-brand="${escapeHtml(row[0])}" data-model="${escapeHtml(row[1])}" data-modification="${escapeHtml(row[2])}" data-catalog-url="${escapeHtml(catalogUrl)}" tabindex="0" role="link" aria-label="Открыть каталог деталей для ${escapeHtml(rowLabel)}">${groupCell(0, !sameBrand)}${groupCell(1, !sameModel)}${groupCell(2, !sameModification)}${dataCells}</tr>`;
      })
      .join('');
    if (!compatCollapsed) syncCompatibilityYearsLayout();
    compatEmpty.classList.toggle('is-visible', rows.length === 0);
    if (resetScroll) compatScrollContainer.scrollTop = 0;
    compatPointerY = null;
    hideCompatibilityHover();
  };
  const setCompatibilityViewVisibility = (collapsed) => {
    compatSummary.hidden = !collapsed;
    compatTableWrap.hidden = collapsed;
    compatViewToggle.textContent = collapsed ? 'Развернуть' : 'Свернуть';
    compatViewToggle.setAttribute('aria-expanded', String(!collapsed));
    if (!collapsed) syncCompatibilityYearsLayout();
    compatPointerY = null;
    hideCompatibilityHover();
  };
  const compatibilitySearchValues = () => [
    ...new Set(
      activeCompatibilityRows()
        .map(displayCompatibilityRow)
        .map(([brand, model, modification]) => [brand, model, modification].filter(Boolean).join(' '))
    ),
  ];
  createCatalogSearchField({
    field: compatQuery,
    container: compatQuery.closest('.compat-search'),
    placeholderNode: compatQueryPlaceholder,
    ghostNode: compatQueryGhost,
    getAnimatedValues: () => compatibilitySearchValues().slice(0, 8),
    getGhostMatch: (value) => {
      const normalizedValue = value.toLocaleUpperCase('ru');
      if (normalizedValue.length < 2) return '';
      return (
        compatibilitySearchValues().find(
          (example) =>
            example.toLocaleUpperCase('ru').startsWith(normalizedValue) && example.length > value.length
        ) || ''
      );
    },
    animate: false,
    placeholderText: 'Поиск по машине',
    hidePlaceholderOnFocus: false,
    onInput: () => renderCompatibility(),
  });
  let compatTrigger = null;
  const openDetailModal = (value, title, image, trigger = null) => {
    const sku = String(value || '').toLocaleUpperCase('ru');
    const product = localProductsBySku.get(sku);
    if (apiCatalog && !product) return;
    const groupProducts = localCatalogProducts.filter((item) =>
      String(item.sku || '')
        .toLocaleUpperCase('ru')
        .startsWith(sku)
    );
    const selection = product || {
      sku,
      description: title,
      localImage: image,
      properties: [],
      specs: [],
      fits: [...new Set(groupProducts.flatMap((item) => item.fits || []))],
    };
    // Детальный поиск использует канонический продуктовый popup каталога
    // деталей, чтобы сохранять его карточку, характеристики и состояния.
    window.MasterKitComponents.openProductPopup(sku, trigger || input, selection).catch((error) =>
      console.error('Product popup failed', error)
    );
  };
  const closeDetailModal = () => {
    if (detailModal.open) detailModal.close();
  };
  detailModal
    .querySelectorAll('.compat-close')
    .forEach((button) => button.addEventListener('click', closeDetailModal));
  detailModal.addEventListener('click', (event) => {
    if (event.target === detailModal) closeDetailModal();
  });
  const visibleCompatibilityAnchor = () => {
    if (compatScrollContainer.scrollTop < 2) return null;
    const viewport = compatScrollContainer.getBoundingClientRect();
    let best = null;
    for (const element of compatResults.querySelectorAll('[data-compat-key]')) {
      const rect = element.getBoundingClientRect();
      if (rect.bottom <= viewport.top || rect.top >= viewport.bottom) continue;
      const depth = JSON.parse(element.dataset.compatKey).length;
      if (!best || depth > best.depth || (depth === best.depth && rect.top < best.top))
        best = { key: element.dataset.compatKey, depth, top: rect.top, offset: rect.top - viewport.top };
    }
    return best;
  };
  const restoreCompatibilityAnchor = (anchor) => {
    if (!anchor) {
      compatScrollContainer.scrollTop = 0;
      return;
    }
    const element = [...compatResults.querySelectorAll('[data-compat-key]')].find(
      (candidate) => candidate.dataset.compatKey === anchor.key
    );
    if (!element) return;
    const viewport = compatScrollContainer.getBoundingClientRect();
    compatScrollContainer.scrollTop += element.getBoundingClientRect().top - viewport.top - anchor.offset;
  };
  let compatLastScrollTop = 0;
  let compatScrollSwitchTimer = null;
  const compatScrollCollapseThreshold = 64;
  const compatScrollExpandThreshold = 8;
  let compatibilityViewSwitching = false;
  const compatibilityTopTransitionDuration = 520;
  const compatibilityTopTransitionEasing = 'cubic-bezier(.4,0,.2,1)';
  const scheduleCompatibilityScrollTransition = (headerVariant, collapsed) => {
    window.clearTimeout(compatScrollSwitchTimer);
    compatScrollSwitchTimer = window.setTimeout(() => {
      compatScrollSwitchTimer = null;
      const scrollTop = compatScrollContainer.scrollTop;
      const isValidTarget =
        headerVariant === 'classic'
          ? scrollTop >= compatScrollCollapseThreshold
          : scrollTop <= compatScrollExpandThreshold;
      if (isValidTarget) transitionCompatibilityState(headerVariant, collapsed, { crossfade: false });
    }, 110);
  };
  const transitionCompatibilityState = (headerVariant, collapsed, { crossfade = true } = {}) => {
    if (compatibilityViewSwitching) return;
    if (activeHeaderVariant === headerVariant && compatCollapsed === collapsed) return;
    compatibilityViewSwitching = true;
    compatViewToggle.disabled = true;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const currentTopHeight = compatTop?.getBoundingClientRect().height;
    const currentSearchHeight = compatSearch?.getBoundingClientRect().height;
    const anchor = visibleCompatibilityAnchor();
    const initialHeaderVariant = activeHeaderVariant;
    const applyState = (preserveHeader = false) => {
      compatCollapsed = collapsed;
      applyCompatibilityHeaderVariant(headerVariant, { preserveVisibility: preserveHeader });
      setCompatibilityViewVisibility(collapsed);
      restoreCompatibilityAnchor(anchor);
      compatLastScrollTop = compatScrollContainer.scrollTop;
    };
    const headerOpacityDuration = 360;
    let finishHeaderCrossfade = () => {};
    const startHeaderCrossfade = () => {
      const fromHeader = initialHeaderVariant === 'product' ? productHeader : classicHeader;
      const toHeader = headerVariant === 'product' ? productHeader : classicHeader;
      if (!fromHeader || !toHeader || fromHeader === toHeader) return;
      applyCompatibilityHeaderVariant(headerVariant, { preserveVisibility: true });
      fromHeader.hidden = false;
      toHeader.hidden = false;
      fromHeader.style.position = 'absolute';
      fromHeader.style.top = '0';
      fromHeader.style.left = '0';
      fromHeader.style.right = '0';
      fromHeader.style.bottom = 'auto';
      fromHeader.style.width = '100%';
      fromHeader.style.height = 'auto';
      fromHeader.style.zIndex = '1';
      fromHeader.style.opacity = '1';
      fromHeader.style.pointerEvents = 'none';
      fromHeader.style.willChange = 'opacity';
      toHeader.style.position = 'absolute';
      toHeader.style.top = '0';
      toHeader.style.left = '0';
      toHeader.style.right = '0';
      toHeader.style.bottom = 'auto';
      toHeader.style.width = '100%';
      toHeader.style.height = 'auto';
      toHeader.style.zIndex = '2';
      toHeader.style.opacity = '0';
      toHeader.style.pointerEvents = 'none';
      toHeader.style.willChange = 'opacity';
      toHeader.style.transition = 'none';
      fromHeader.style.transition = 'none';
      requestAnimationFrame(() => {
        const opacityTransition = `opacity ${headerOpacityDuration}ms ${compatibilityTopTransitionEasing}`;
        fromHeader.style.transition = opacityTransition;
        toHeader.style.transition = opacityTransition;
        fromHeader.style.opacity = '0';
        toHeader.style.opacity = '1';
      });
      finishHeaderCrossfade = () => {
        applyCompatibilityHeaderVariant(headerVariant);
        [fromHeader, toHeader].forEach((header) => {
          header.style.position = '';
          header.style.top = '';
          header.style.left = '';
          header.style.right = '';
          header.style.bottom = '';
          header.style.width = '';
          header.style.height = '';
          header.style.zIndex = '';
          header.style.opacity = '';
          header.style.pointerEvents = '';
          header.style.willChange = '';
          header.style.transition = '';
        });
      };
    };
    const finish = () => {
      compatViewToggle.disabled = false;
      compatibilityViewSwitching = false;
      if (compatSearch) compatSearch.style.marginTop = '';
      compatTop.style.background = '';
      compatTop.style.backgroundColor = '';
      scheduleCompatibilityHover();
    };
    if (!compatTop || reducedMotion || !Number.isFinite(currentTopHeight)) {
      applyState();
      finish();
      return;
    }

    compatTop.style.transition = 'none';
    compatTop.style.flex = `0 0 ${currentTopHeight}px`;
    compatTop.style.overflow = 'hidden';
    compatTop.style.willChange = 'flex-basis';
    compatTop.style.background = initialHeaderVariant === 'product' ? '#f4f4f4' : '#fff';
    if (compatSearch) compatSearch.style.marginTop = 'auto';
    void compatTop.offsetHeight;
    let targetTopHeight;
    let targetSearchHeight = currentSearchHeight;
    const keepProductHeaderDuringCollapse = headerVariant === 'classic' && initialHeaderVariant === 'product';
    if (keepProductHeaderDuringCollapse && crossfade) {
      compatCollapsed = collapsed;
      setCompatibilityViewVisibility(collapsed);
      restoreCompatibilityAnchor(anchor);
      compatLastScrollTop = compatScrollContainer.scrollTop;
      compatTop.style.flex = '';
      applyCompatibilityHeaderVariant('classic');
      targetTopHeight = compatTop.getBoundingClientRect().height;
      targetSearchHeight = compatSearch?.getBoundingClientRect().height || targetSearchHeight;
      applyCompatibilityHeaderVariant('product');
    } else {
      applyState(crossfade);
      compatTop.style.flex = '';
      targetTopHeight = compatTop.getBoundingClientRect().height;
      targetSearchHeight = compatSearch?.getBoundingClientRect().height || targetSearchHeight;
    }
    compatTop.style.flex = `0 0 ${currentTopHeight}px`;
    if (compatSearch && Number.isFinite(currentSearchHeight)) {
      compatSearch.style.flex = `0 0 ${currentSearchHeight}px`;
      compatSearch.style.transition = 'none';
    }
    if (compatFitCount) {
      compatFitCount.style.opacity = initialHeaderVariant === 'product' ? '1' : '0';
      compatFitCount.style.transition = 'none';
    }
    void compatTop.offsetHeight;
    if (crossfade) startHeaderCrossfade();
    compatTop.style.transition = `flex-basis ${compatibilityTopTransitionDuration}ms ${compatibilityTopTransitionEasing}, background-color ${compatibilityTopTransitionDuration}ms ${compatibilityTopTransitionEasing}`;
    if (compatSearch && Number.isFinite(targetSearchHeight)) {
      compatSearch.style.transition = `flex-basis ${compatibilityTopTransitionDuration}ms ${compatibilityTopTransitionEasing}`;
    }
    if (compatFitCount) {
      const countTransitionDelay = headerVariant === 'product' ? 220 : 0;
      compatFitCount.style.transition = `opacity ${headerOpacityDuration}ms ${compatibilityTopTransitionEasing} ${countTransitionDelay}ms`;
    }
    requestAnimationFrame(() => {
      compatTop.style.flexBasis = `${targetTopHeight}px`;
      compatTop.style.backgroundColor = headerVariant === 'product' ? '#f4f4f4' : '#fff';
      if (compatSearch && Number.isFinite(targetSearchHeight))
        compatSearch.style.flexBasis = `${targetSearchHeight}px`;
      if (compatFitCount) compatFitCount.style.opacity = headerVariant === 'product' ? '1' : '0';
    });
    window.setTimeout(() => {
      compatTop.style.transition = '';
      compatTop.style.flex = '';
      compatTop.style.overflow = '';
      compatTop.style.willChange = '';
      if (compatSearch) {
        compatSearch.style.flex = '';
        compatSearch.style.transition = '';
      }
      if (compatFitCount) {
        compatFitCount.style.opacity = '';
        compatFitCount.style.transition = '';
      }
      finishHeaderCrossfade();
      finish();
    }, compatibilityTopTransitionDuration + 40);
  };
  const animateCompatibilityView = () => {
    transitionCompatibilityState(activeHeaderVariant, !compatCollapsed);
  };
  compatViewToggle.addEventListener('click', animateCompatibilityView);
  const openCompatibilityCatalogRow = (row) => {
    const url = row?.dataset.catalogUrl;
    if (url) window.location.href = url;
  };
  compatBody.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-catalog-url]');
    if (row) openCompatibilityCatalogRow(row);
  });
  compatBody.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const row = event.target.closest('tr[data-catalog-url]');
    if (!row) return;
    event.preventDefault();
    openCompatibilityCatalogRow(row);
  });
  compatModal.addEventListener(
    'wheel',
    (event) => {
      if (compatResults.contains(event.target)) return;
      compatResults.scrollTop += event.deltaY;
      event.preventDefault();
    },
    { passive: false }
  );
  compatResults.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    compatPointerY = event.clientY;
    scheduleCompatibilityHover();
  });
  compatResults.addEventListener('pointerleave', () => {
    compatPointerY = null;
    hideCompatibilityHover();
  });
  compatScrollContainer.addEventListener('scroll', () => {
    const scrollTop = compatScrollContainer.scrollTop;
    const crossedDown =
      scrollTop > compatScrollCollapseThreshold && compatLastScrollTop <= compatScrollCollapseThreshold;
    const crossedUp =
      scrollTop < compatScrollExpandThreshold && compatLastScrollTop >= compatScrollExpandThreshold;
    compatLastScrollTop = scrollTop;
    if (!compatibilityViewSwitching) {
      if (crossedDown) scheduleCompatibilityScrollTransition('classic', false);
      else if (crossedUp) scheduleCompatibilityScrollTransition('product', true);
    }
    scheduleCompatibilityHover();
  });
  window.addEventListener('resize', () => {
    hideCompatibilityHover();
    syncCompatibilityHeaderPhoto();
    syncCompatibilityYearsLayout();
    updateMachineSuggestionFades();
  });
  detailModal.addEventListener('close', () => {
    document.body.classList.remove('compat-open');
    compatPointerY = null;
    hideCompatibilityHover();
    compatBody.replaceChildren();
    compatSummary.replaceChildren();
    const focusTarget = compatTrigger && document.contains(compatTrigger) ? compatTrigger : input;
    requestAnimationFrame(() => focusTarget?.focus({ preventScroll: true }));
    compatTrigger = null;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && detailModal.open) closeDetailModal();
  });
  headerSwitchButtons.forEach((button) =>
    button.addEventListener('click', () => setCompatibilityHeaderVariant(button.dataset.compatHeader, true))
  );
  return openDetailModal;
}
