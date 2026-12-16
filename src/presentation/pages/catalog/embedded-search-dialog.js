import { apiVehicleUrl, compatibilitySearchText } from '../../view-models/compatibility.js';
import { renderCompatibilityEngineCodes } from '../../components/compatibility-markup.js';

export function mountEmbeddedSearchDialog({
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
  updateMachineSuggestionFades,
  activatePartsResults,
}) {
  const compatQuery = document.querySelector('#compat-query');
  const compatModal = detailModal.querySelector('.compat-modal');
  const compatQueryPlaceholder = document.querySelector('#compat-query-placeholder');
  const compatQueryGhost = document.querySelector('#compat-query-ghost');
  const compatBody = document.querySelector('#compat-table-body');
  const compatEmpty = document.querySelector('#compat-empty');
  const compatResults = document.querySelector('#compat-results');
  const compatScrollContainer = compatModal;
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
  const compatHeadingCopy = document.querySelector('.compat-heading-copy');
  const compatProductPhotoFrame = document
    .querySelector('#compat-product-photo')
    ?.closest('.compat-photo-frame');
  const compatHoverBand = document.querySelector('#compat-hover-band');
  const compatHoverLabels = [...compatHoverBand.querySelectorAll('span')];

  const compatibilityData = { ...applicabilityData };
  let compatPointerY = null;
  let hoveredCompatibilityRow = null;
  const hideCompatibilityHover = () => {
    hoveredCompatibilityRow?.classList.remove('is-hovered');
    hoveredCompatibilityRow = null;
    compatTableWrap.classList.remove('is-hovered');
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
    const tableRows = [...compatBody.rows].filter((row) => row.dataset.compatGroup !== undefined);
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
      compatTableWrap.classList.add('is-hovered');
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
  let compatCollapsed = false;
  const compatExpandedGroups = new Set();
  const compatModelMarkup = (value) =>
    escapeHtml(value).replace(/(\([^)]*\))/g, '<span class="compat-model-code">$1</span>');
  const compatEngineMarkup = (value) => renderCompatibilityEngineCodes(value, escapeHtml);
  const compatKey = (...parts) => JSON.stringify(parts);
  const compatGroupKey = (brand, model) => compatKey(brand, model);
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
    const [brand, model, modification, bodyStyle, dates, , engineCode, power, fuel] = row;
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
  const syncCompatibilityStickyOffset = () => {
    const searchLine = compatSearch?.querySelector('.compat-search-line');
    const height = searchLine?.getBoundingClientRect().height;
    const tableHeaderHeight = compatTableWrap?.querySelector('thead')?.getBoundingClientRect().height;
    if (Number.isFinite(height) && height > 0)
      compatModal.style.setProperty('--compat-search-sticky-height', `${height}px`);
    if (Number.isFinite(tableHeaderHeight) && tableHeaderHeight > 0)
      compatModal.style.setProperty('--compat-table-header-height', `${tableHeaderHeight}px`);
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
    requestAnimationFrame(() => {
      syncCompatibilityHeaderPhoto();
      syncCompatibilityStickyOffset();
    });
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
            `<section class="compat-summary-group" aria-label="${escapeHtml(brand)}">${compatAnchor(compatKey(brand), brand, 'compat-summary-brand')}<div class="compat-summary-models">${[...models].map(([model, modifications]) => `<div class="compat-summary-model-row mk-machine-row mk-machine-row--summary">${compatAnchor(compatKey(brand, model), model, 'compat-summary-model mk-machine-row__model')}<span class="compat-summary-modifications mk-machine-row__modifications">${[...modifications].map((modification) => compatAnchor(compatKey(brand, model, modification), modification, 'compat-summary-modification mk-machine-row__modification')).join('')}</span></div>`).join('')}</div></section>`
        )
        .join('');
  };
  const renderCompatibility = (resetScroll = true) => {
    const rows = activeCompatibilityRows()
      .filter((row) =>
        compatibilitySearchText(row).includes(compatQuery.value.trim().toLocaleLowerCase('ru'))
      )
      .map(displayCompatibilityRow);
    if (compatFitCount) {
      const totalMatches = activeCompatibilityRows().length;
      compatFitCount.hidden = false;
      compatFitCount.textContent = totalMatches
        ? `Подходит для ${totalMatches} ${totalMatches === 1 ? 'автомобиля' : 'автомобилей'}`
        : 'Совместимость не найдена';
    }
    compatSummary.hidden = !compatCollapsed;
    compatTableWrap.hidden = compatCollapsed;
    compatViewToggle.textContent = compatCollapsed ? 'Развернуть' : 'Свернуть';
    compatViewToggle.setAttribute('aria-expanded', String(!compatCollapsed));
    renderCompatibilitySummary(rows);
    compatTableWrap.classList.remove('is-years-wrapped');
    const cellContent = (value, column) => {
      const dateParts = String(value ?? '').split(/\s+-\s+/);
      return column === 4
        ? `<span class="compat-years-value${dateParts.length > 1 ? ' has-range' : ''}"><span>${escapeHtml(dateParts[0] || '')}</span><span>${escapeHtml(dateParts.slice(1).join(' - ') || '')}</span></span>`
        : column === 5
          ? compatEngineMarkup(value)
          : escapeHtml(value);
    };
    const spanFor = (visibleRows, start, columns) => {
      let end = start + 1;
      while (
        end < visibleRows.length &&
        visibleRows[start].row
          .slice(0, columns)
          .every((value, column) => value === visibleRows[end].row[column])
      )
        end++;
      return end - start;
    };
    const visibleRows = [];
    const visibleGroupKeys = new Set();
    rows.forEach((row, index) => {
      const key = compatGroupKey(row[0], row[1]);
      if (!visibleGroupKeys.has(key) || compatExpandedGroups.has(key)) {
        visibleRows.push({ row, index, key });
        visibleGroupKeys.add(key);
      }
    });
    [...compatExpandedGroups].forEach((key) => {
      if (!visibleGroupKeys.has(key)) compatExpandedGroups.delete(key);
    });
    compatBody.innerHTML = visibleRows
      .map((entry, index) => {
        const { row } = entry;
        const previous = visibleRows[index - 1]?.row;
        const sameBrand = previous && row[0] === previous[0];
        const sameModel = sameBrand && row[1] === previous[1];
        const sameModification = sameModel && row[2] === previous[2];
        const isGroupStart = !sameModel;
        const isExpanded = compatExpandedGroups.has(entry.key);
        const groupClass =
          `${!sameBrand ? 'brand-start' : !sameModel ? 'model-start' : !sameModification ? 'modification-start' : ''}${isGroupStart && isExpanded ? ' compat-group-open' : ''}`.trim();
        const groupCell = (column, first) => {
          if (!first) return '';
          const value = column === 1 ? compatModelMarkup(row[column]) : escapeHtml(row[column]);
          const label = `<span class="compat-sticky-label" data-compat-key="${escapeHtml(compatKey(...row.slice(0, column + 1)))}">${value}</span>`;
          return `<td class="compat-group compat-group-${column}" rowspan="${spanFor(visibleRows, index, column + 1)}" data-label="${compatLabels[column]}">${label}</td>`;
        };
        const dataCells = row
          .slice(2, 8)
          .map((value, offset) => {
            const column = offset + 2;
            const toggle =
              isGroupStart && column === 7
                ? `<button class="compat-group-toggle" type="button" data-compat-group-toggle="${escapeHtml(entry.key)}" aria-expanded="${isExpanded}" aria-label="${isExpanded ? 'Свернуть' : 'Раскрыть'} ${escapeHtml(row[0])} ${escapeHtml(row[1])}"><span class="compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button>`
                : '';
            return `<td class="compat-data" data-col="${column}" data-label="${compatLabels[column]}">${isExpanded ? cellContent(value, column) : ''}${toggle}</td>`;
          })
          .join('');
        const catalogUrl = compatibilityCatalogUrl(row);
        const rowLabel = [row[0], row[1], row[2]].filter(Boolean).join(' ');
        return `<tr class="mk-machine-row mk-machine-row--detail ${groupClass}" data-compat-group="${escapeHtml(entry.key)}" data-brand="${escapeHtml(row[0])}" data-model="${escapeHtml(row[1])}" data-modification="${escapeHtml(row[2])}" data-catalog-url="${escapeHtml(catalogUrl)}" tabindex="0" role="link" aria-label="Открыть каталог деталей для ${escapeHtml(rowLabel)}">${groupCell(0, !sameBrand)}${groupCell(1, !sameModel)}${dataCells}</tr>`;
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
  createSearchFieldMotion({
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
    // Детальный поиск всегда использует тот же popup, что и каталог деталей.
    // Это сохраняет единый layout, motion и состояния на desktop и mobile.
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
  const animateCompatibilityView = () => {
    compatCollapsed = !compatCollapsed;
    setCompatibilityViewVisibility(compatCollapsed);
    if (!compatCollapsed) syncCompatibilityYearsLayout();
    compatScrollContainer.scrollTop = 0;
  };
  compatViewToggle.addEventListener('click', animateCompatibilityView);
  const openCompatibilityCatalogRow = (row) => {
    const url = row?.dataset.catalogUrl;
    if (url) window.location.href = url;
  };
  compatBody.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-compat-group-toggle]');
    if (toggle) {
      const key = toggle.dataset.compatGroupToggle;
      if (toggle.getAttribute('aria-expanded') === 'true') compatExpandedGroups.delete(key);
      else compatExpandedGroups.add(key);
      renderCompatibility(false);
      return;
    }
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
  compatResults.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    compatPointerY = event.clientY;
    scheduleCompatibilityHover();
  });
  compatResults.addEventListener('pointerleave', () => {
    compatPointerY = null;
    hideCompatibilityHover();
  });
  compatScrollContainer.addEventListener(
    'scroll',
    () => {
      scheduleCompatibilityHover();
    },
    { passive: true }
  );
  window.addEventListener('resize', () => {
    hideCompatibilityHover();
    syncCompatibilityHeaderPhoto();
    syncCompatibilityStickyOffset();
    syncCompatibilityYearsLayout();
    updateMachineSuggestionFades();
    if (detailModal.open) renderCompatibility(false);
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
