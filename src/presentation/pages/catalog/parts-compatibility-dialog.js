import {
  compatibilityVehicleLabel,
  compatibilitySearchText,
  resultCompatibilityCells as displayCompatibilityRow,
} from '../../view-models/compatibility.js';
import { escapeResultHtml as escapeHtml, productImagePath } from '../../components/catalog-result-markup.js';
import { sectionDefinitions } from '../../../config/catalog.js';
import { renderCompatibilityEngineCodes } from '../../components/compatibility-markup.js';
import { createCompatibilitySurface } from '../../components/compatibility-surface.js';

import { createCompatibilityTableMotion } from './compatibility-table-motion.js';

export function mountPartsCompatibilityDialog({
  catalogData,
  applicabilityData,
  sourceMode,
  products,
  resultMarkup,
  createSearchFieldMotion,
  motionSeconds,
  accordionDuration,
  accordionCloseDuration,
  accordionCloseLeadDuration,
}) {
  const { compact, expanded } = resultMarkup;
  if (!applicabilityData) throw new Error('MasterKit applicability data is missing');
  const compatDialog = document.querySelector('#compat-dialog');
  const compatModal = compatDialog.querySelector('.compat-modal');
  const compatTop = compatModal.querySelector('.compat-top');
  const compatClose = compatDialog.querySelector('.compat-close');
  const compatMobileTabs = window.matchMedia('(max-width:650px)');
  const compatStickySku = compatModal.querySelector('#compat-sticky-sku');
  const compatQuery = document.querySelector('#compat-query');
  const compatBody = document.querySelector('#compat-table-body');
  const compatEmpty = document.querySelector('#compat-empty');
  const compatResults = document.querySelector('#compat-results');
  const compatTableWrap = document.querySelector('#compat-table-wrap');
  const compatSummary = document.querySelector('#compat-summary');
  const compatMachineRowSurface = document.querySelector('#compat-machine-row-surface');
  const compatSearchLoader = document.createElement('div');
  compatSearchLoader.className = 'search-suggestions-content compat-search-loading';
  compatSearchLoader.setAttribute('role', 'status');
  compatSearchLoader.setAttribute('aria-live', 'polite');
  const compatibilitySkeletonRow = () =>
    '<div class="compat-table-skeleton__row">' +
    Array.from(
      { length: 9 },
      (_, index) => `<i class="compat-table-skeleton__cell compat-table-skeleton__cell--${index + 1}"></i>`
    ).join('') +
    '</div>';
  compatSearchLoader.innerHTML = `<span class="sr-only">Подбираем варианты</span><div class="compat-table-skeleton" aria-hidden="true">${Array.from({ length: 5 }, compatibilitySkeletonRow).join('')}</div>`;
  compatSearchLoader.hidden = true;
  compatResults.prepend(compatSearchLoader);
  const compatViewToggle = document.querySelector('#compat-view-toggle');
  const compatFitCount = document.querySelector('#compat-fit-count');
  const compatSearch = document.querySelector('.compat-search');
  const compatScrollContainer = compatModal;
  const compatViewTabButtons = [...document.querySelectorAll('[data-compat-view-tab]')];
  const classicHeader = document.querySelector('.compat-header--classic');
  const productHeader = document.querySelector('.compat-header--product');
  const compatHeaderSwitchButtons = [...document.querySelectorAll('[data-compat-header]')];
  const compatPhoto = document.querySelector('#compat-photo');
  const compatPhotoFrame = compatPhoto?.closest('.compat-photo-frame');
  const compatHeadingCopy = document.querySelector('.compat-header--classic .compat-heading-copy');
  const compatProductCard = document.querySelector('#compat-product-card');
  const compatHoverBand = document.querySelector('#compat-hover-band');
  const compatLabels = [
    'Марка',
    'Модель',
    'Модификация',
    'Кузов',
    'Годы',
    'Код двигателя',
    'Мощность, л.с.',
    'Топливо',
  ];
  let activeCompatibilityIndex = -1;
  let compatTrigger = null;
  let compatPointerY = null;
  let hoveredCompatibilityRow = null;
  let compatCollapsed = false;
  const compatExpandedGroups = new Set();
  let compatibilitySearchLoadingToken = 0;
  let activeHeaderVariant = 'product';
  let activeCompatibilityTab = 'description';
  const syncCompatibilityTabState = () => {
    const isMobile = compatMobileTabs.matches;
    const isDescription = isMobile && activeCompatibilityTab === 'description';
    compatModal.classList.toggle('is-description-tab', isDescription);
    compatModal.classList.toggle('is-compatibility-tab', isMobile && !isDescription);
    compatViewTabButtons.forEach((button) => {
      const isActive = button.dataset.compatViewTab === activeCompatibilityTab;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-selected', String(isActive));
    });
    compatSearch.hidden = isDescription;
    compatResults.hidden = isDescription;
    compatFitCount.hidden = isDescription;
  };
  const syncCompatibilityLayout = (product) => {
    renderCompatibilityHeader(product);
    if (compatMobileTabs.matches) {
      compatModal.prepend(compatClose);
      compatResults.before(compatFitCount, compatSearch);
    } else {
      compatDialog.append(compatClose);
      compatTop.append(compatFitCount, compatSearch);
    }
    syncCompatibilityTabState();
  };
  const setCompatibilityTab = (tab) => {
    activeCompatibilityTab = tab === 'compatibility' ? 'compatibility' : 'description';
    syncCompatibilityTabState();
    compatScrollContainer.scrollTop = 0;
    if (!compatResults.hidden) {
      renderCompatibility();
      requestAnimationFrame(syncCompatibilityStickyOffset);
    }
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
      return;
    }
    if (!compatPhotoFrame || !compatHeadingCopy) return;
    compatPhotoFrame.style.height = window.matchMedia('(max-width:650px)').matches
      ? '50px'
      : `${compatHeadingCopy.scrollHeight}px`;
  };
  const syncCompatibilityStickyOffset = () => {
    const searchLine = compatSearch?.querySelector('.compat-search-line');
    const height = searchLine?.getBoundingClientRect().height;
    if (Number.isFinite(height) && height > 0)
      compatModal.style.setProperty('--compat-search-sticky-height', `${height}px`);
  };
  const applyCompatibilityHeaderVariant = (variant, { preserveVisibility = false } = {}) => {
    activeHeaderVariant = variant === 'classic' ? 'classic' : 'product';
    compatModal.classList.toggle('is-product-header', activeHeaderVariant === 'product');
    classicHeader.hidden = preserveVisibility ? false : activeHeaderVariant === 'product';
    productHeader.hidden = preserveVisibility ? false : activeHeaderVariant !== 'product';
    compatHeaderSwitchButtons.forEach((button) => {
      const isActive = button.dataset.compatHeader === activeHeaderVariant;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
    requestAnimationFrame(() => {
      syncCompatibilityHeaderPhoto();
      syncCompatibilityStickyOffset();
    });
  };
  const renderCompatibilityHeader = (product) => {
    const viewTabs = compatModal.querySelector('.compat-view-tabs');
    if (viewTabs) productHeader.after(viewTabs);
    compatProductCard.innerHTML = `<article class="item mk-catalog-result mk-catalog-result--open" data-index="compat" aria-hidden="true">${compact('compat', product)}${expanded('compat', product)}</article>`;
    const card = compatProductCard.querySelector('.mk-catalog-result');
    card?.removeAttribute('aria-hidden');
    const trigger = card?.querySelector('.mk-catalog-result__trigger');
    const details = card?.querySelector('.mk-catalog-result__details-shell');
    const summary = card?.querySelector('.mk-catalog-result__summary');
    const specs = card?.querySelector('.mk-catalog-result__specs');
    const title = card?.querySelector('.mk-catalog-result__title');
    const media = title?.querySelector('.mk-catalog-result__media');
    const name = title?.querySelector('.mk-catalog-result__name');
    const main = card?.querySelector('.mk-catalog-result__main');
    if (summary && specs) {
      summary.classList.add('mk-parts-mobile-summary');
      [...summary.children].forEach((line) => {
        const parts = line.textContent.split(/:\s*(.*)/s);
        if (parts.length < 3 || !parts[1]) return;
        const label = document.createElement('span');
        label.className = 'mk-parts-mobile-summary-label';
        label.textContent = parts[0];
        const value = document.createElement('span');
        value.className = 'mk-parts-mobile-summary-value';
        value.textContent = parts[1];
        line.classList.add('mk-parts-mobile-summary-line');
        line.replaceChildren(label, value);
      });
      specs.prepend(summary);
    }
    if (title && media && name && main) {
      title.replaceChildren(media);
      name.classList.add('heading-2');
      main.prepend(name);
      if (window.matchMedia('(max-width:650px)').matches) main.prepend(media);
    }
    if (window.matchMedia('(max-width:650px)').matches && main) {
      const article = document.createElement('div');
      article.className = 'compat-product-sku heading-2';
      const value = document.createElement('span');
      value.textContent = product.sku;
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'compat-product-sku-copy';
      copy.setAttribute('aria-label', 'Скопировать артикул');
      copy.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/></svg>';
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(product.sku);
          copy.setAttribute('aria-label', 'Артикул скопирован');
        } catch (error) {
          copy.setAttribute('aria-label', 'Не удалось скопировать артикул');
        }
      });
      article.append(value, copy);
      name.after(article);
      const tabs = compatModal.querySelector('.compat-view-tabs');
      if (tabs) article.after(tabs);
    }
    trigger?.setAttribute('aria-expanded', 'true');
    trigger?.setAttribute('aria-disabled', 'true');
    if (window.matchMedia('(max-width:650px)').matches) trigger?.remove();
    details?.setAttribute('aria-hidden', 'false');
    renderProductSectionIdentity(product, card).catch((error) =>
      console.warn('Product section branding could not be loaded', error)
    );
  };
  let catalogSectionDocument;
  async function renderProductSectionIdentity(product, card) {
    if (!window.matchMedia('(max-width:650px)').matches) return;
    const category = catalogData.groups.find((group) =>
      group.products.some((item) => item.sku === product.sku)
    );
    let section =
      category?.sectionId ||
      sectionDefinitions.find((definition) => definition.categoryIds.includes(category?.id))?.id;
    const sectionIds = {
      brakes: 'braking',
      electrics: 'electro',
      ignition: 'electro',
      'suspension-transmission': 'suspension',
    };
    section = sectionIds[section] || section;
    if (!section) {
      if (!catalogSectionDocument)
        catalogSectionDocument = fetch('catalog-groups.third.html')
          .then((response) => response.text())
          .then((html) => new DOMParser().parseFromString(html, 'text/html'));
      const source = await catalogSectionDocument;
      const title = product.description.trim().toLocaleLowerCase('ru');
      section = [...source.querySelectorAll('.catalog-section[id]')].find((element) =>
        [...element.querySelectorAll('.tile-name, .mk-table__values li')].some(
          (label) => label.textContent.trim().toLocaleLowerCase('ru') === title
        )
      )?.id;
    }
    if (!section || !card.isConnected) return;
    if (section === 'engine-parts') section = 'engine';
    const image = document.createElement('img');
    image.className = 'compat-section-logo';
    image.src = `assets/figma/section-brands/${section}.png`;
    image.alt =
      sectionDefinitions.find((item) => (sectionIds[item.id] || item.id) === section)?.name ||
      product.description;
    card.querySelector('.mk-catalog-result__details-inner').append(image);
    const line = document.createElement('div');
    line.className = 'compat-section-color';
    line.style.backgroundColor = `var(--mk-catalog-section-color-${section})`;
    card.append(line);
  }
  const hideCompatibilityHover = () => {
    hoveredCompatibilityRow?.classList.remove('is-hovered');
    hoveredCompatibilityRow = null;
    compatTableWrap.classList.remove('is-hovered');
    compatHoverBand.classList.remove('is-visible');
    const summaryBand = compatSummary.querySelector('.compat-summary-hover-band');
    if (summaryBand) summaryBand.style.display = 'none';
  };
  const { animateCompatibilityTableChange, cancel: cancelTableMotion } = createCompatibilityTableMotion({
    compatBody,
    compatMachineRowSurface,
    accordionDuration,
    accordionCloseDuration,
    accordionCloseLeadDuration,
  });
  const mobilePanelAnimator = window.MasterKitMachineRowSurface.createAnimator({
    surface: compatMachineRowSurface,
    motionSeconds,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)'),
  });
  const updateCompatibilitySummaryHover = (clientY) => {
    const band = compatSummary.querySelector('.compat-summary-hover-band');
    if (!compatCollapsed || !band) return;
    const summary = compatSummary.getBoundingClientRect();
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
    const row = target.getBoundingClientRect();
    band.style.top = `${row.top - summary.top}px`;
    band.style.height = `${row.height}px`;
    band.style.display = 'block';
  };
  const updateCompatibilityHover = (clientY) => {
    const tableRows = [...compatBody.rows].filter((row) => row.dataset.compatGroup !== undefined);
    if (compatCollapsed || !tableRows.length || window.matchMedia('(max-width:650px)').matches) {
      hideCompatibilityHover();
      return;
    }
    const row = tableRows.find((candidate) => {
      const rect = candidate.getBoundingClientRect();
      return clientY >= rect.top && clientY <= rect.bottom;
    });
    if (!row) {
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
    compatHoverBand.style.insetInlineStart = '0';
    compatHoverBand.style.insetInlineEnd = '0';
    compatHoverBand.style.top = `${rowRect.top - compatTableWrap.getBoundingClientRect().top}px`;
    compatHoverBand.style.height = `${rowRect.height}px`;
    compatHoverBand.classList.add('is-visible');
  };
  const compatKey = (...parts) => JSON.stringify(parts);
  const compatGroupKey = (brand, model) => compatKey(brand, model);
  const compatModelMarkup = (value) =>
    escapeHtml(value).replace(/(\([^)]*\))/g, '<span class="compat-model-code">$1</span>');
  const compatEngineMarkup = (value) => renderCompatibilityEngineCodes(value, escapeHtml);
  const compatAnchor = (key, value, className) =>
    `<span class="${className}" data-compat-key="${escapeHtml(key)}">${className === 'compat-summary-model' ? compatModelMarkup(value) : escapeHtml(value)}</span>`;

  const renderCompatibilitySurface = createCompatibilitySurface({
    compatMachineRowSurface,
    compatGroupKey,
    compatExpandedGroups,
    compatModelMarkup,
    compatEngineMarkup,
    escapeHtml,
    isCollapsed: () => compatCollapsed,
  });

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
  const syncCompatibilitySurfaces = () => {
    const isSurface = window.matchMedia('(max-width:1023px)').matches;
    const surfaces = [
      [compatMachineRowSurface, isSurface],
      [compatSummary, !isSurface && compatCollapsed],
      [compatTableWrap, !isSurface && !compatCollapsed],
    ];
    surfaces.forEach(([element, isActive]) => {
      if (!element) return;
      element.hidden = !isActive;
      element.setAttribute('aria-hidden', String(!isActive));
    });
  };
  const renderCompatibility = (resetScroll = true) => {
    const product = products[activeCompatibilityIndex];
    if (!product) return;
    const query = compatQuery.value.trim().toLocaleLowerCase('ru');
    const matches = (applicabilityData[product.sku] || [])
      .filter((row) => compatibilitySearchText(row).includes(query))
      .map(displayCompatibilityRow);
    syncCompatibilitySurfaces();
    compatViewToggle.textContent = compatCollapsed ? 'Развернуть' : 'Свернуть';
    compatViewToggle.setAttribute('aria-expanded', String(!compatCollapsed));
    renderCompatibilitySummary(matches);
    const cellContent = (value, column) => {
      const dateParts = String(value ?? '').split(/\s+-\s+/);
      return column === 2
        ? `<span class="compat-modification-value">${escapeHtml(value)}</span>`
        : column === 4
          ? `<span class="compat-years-value${dateParts.length > 1 ? ' has-range' : ''}"><span>${escapeHtml(dateParts[0] || '')}</span><span>${escapeHtml(dateParts.slice(1).join(' - ') || '')}</span></span>`
          : column === 5
            ? compatEngineMarkup(value)
            : escapeHtml(value);
    };
    const spanFor = (rows, start, columns) => {
      let end = start + 1;
      while (
        end < rows.length &&
        rows[start].row.slice(0, columns).every((value, column) => value === rows[end].row[column])
      )
        end++;
      return end - start;
    };
    const visibleRows = [];
    const visibleGroupKeys = new Set();
    const modificationPreviews = new Map();
    matches.forEach((row) => {
      const key = compatGroupKey(row[0], row[1]);
      const values = modificationPreviews.get(key) || [];
      if (!values.includes(row[2])) values.push(row[2]);
      modificationPreviews.set(key, values);
    });
    matches.forEach((row, index) => {
      const key = compatGroupKey(row[0], row[1]);
      if (!visibleGroupKeys.has(key) || compatExpandedGroups.has(key)) {
        visibleRows.push({ row, index, key });
        visibleGroupKeys.add(key);
      }
    });
    [...compatExpandedGroups].forEach((key) => {
      if (!visibleGroupKeys.has(key)) compatExpandedGroups.delete(key);
    });
    if (window.matchMedia('(max-width:1023px)').matches) renderCompatibilitySurface(matches);
    else if (compatMachineRowSurface) compatMachineRowSurface.replaceChildren();
    const renderedRows = visibleRows.map((entry, index) => {
      const { row } = entry;
      const previous = visibleRows[index - 1]?.row;
      const sameBrand = previous && row[0] === previous[0];
      const sameModel = sameBrand && row[1] === previous[1];
      const sameModification = sameModel && row[2] === previous[2];
      const isGroupStart = !sameModel;
      const isExpanded = compatExpandedGroups.has(entry.key);
      const groupClass = [
        !sameBrand
          ? 'brand-start'
          : !sameModel
            ? 'model-start'
            : !sameModification
              ? 'modification-start'
              : '',
        isGroupStart
          ? isExpanded
            ? 'compat-group-open compat-group-open-row'
            : 'compat-group-collapsed'
          : isExpanded
            ? 'compat-group-open-row'
            : '',
        isGroupStart && index > 0 && visibleRows[index - 1]?.key !== entry.key ? 'compat-after-open' : '',
        isExpanded && visibleRows[index + 1]?.key !== entry.key ? 'compat-group-end' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const toggle =
        isGroupStart || isExpanded
          ? `<button class="mk-machine-row__toggle compat-group-toggle" type="button" data-compat-group-toggle="${escapeHtml(entry.key)}" aria-expanded="${isExpanded}" aria-label="${isExpanded ? 'Свернуть' : 'Раскрыть'} ${escapeHtml(row[0])} ${escapeHtml(row[1])}"><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button>`
          : '';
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
          const sourceColumn = column === 5 ? 7 : column === 7 ? 5 : column;
          const displayValue = row[sourceColumn];
          const collapsedContent =
            column === 2
              ? `<span class="mk-machine-row__modifications">${(modificationPreviews.get(entry.key) || []).map((modification) => `<span class="mk-machine-row__modification">${escapeHtml(modification)}</span>`).join('')}</span>`
              : '';
          return `<td class="compat-data${isExpanded && displayValue ? '' : ' compat-data-empty'}" data-col="${column}" data-label="${compatLabels[sourceColumn]}">${isExpanded ? cellContent(displayValue, sourceColumn) : collapsedContent}</td>`;
        })
        .join('');
      return `<tr tabindex="0" class="mk-machine-row mk-machine-row--detail ${groupClass}" data-showcase-group="${escapeHtml(entry.key)}" data-compat-group="${escapeHtml(entry.key)}" data-brand="${escapeHtml(row[0])}" data-model="${escapeHtml(row[1])}" data-modification="${escapeHtml(row[2])}">${groupCell(0, !sameBrand)}${groupCell(1, !sameModel)}${dataCells}<td class="compat-data" data-col="9">${toggle}</td></tr>`;
    });
    const renderedBrands = [];
    renderedRows.forEach((row, index) => {
      const brand = visibleRows[index].row[0];
      const block = renderedBrands.at(-1);
      if (block?.brand === brand) block.rows.push(row);
      else renderedBrands.push({ brand, rows: [row] });
    });
    compatBody.querySelectorAll('tbody').forEach((body) => body.remove());
    compatBody.insertAdjacentHTML(
      'beforeend',
      renderedBrands
        .map(
          ({ brand, rows }, index) =>
            `${index ? '<tbody class="compat-brand-gap" aria-hidden="true"><tr><td colspan="9"></td></tr></tbody>' : ''}<tbody class="compat-brand-block" data-brand="${escapeHtml(brand)}">${rows.join('')}</tbody>`
        )
        .join('')
    );
    compatTableWrap.classList.remove('is-years-wrapped');
    if (!compatCollapsed) syncCompatibilityYearsLayout();
    compatFitCount.textContent = matches.length
      ? `Подходит для ${matches.length} ${matches.length === 1 ? 'автомобиля' : 'автомобилей'}`
      : 'Совместимость не найдена';
    compatEmpty.classList.toggle('is-visible', matches.length === 0);
    if (resetScroll) compatScrollContainer.scrollTop = 0;
    compatPointerY = null;
    hideCompatibilityHover();
  };
  const setCompatibilitySearchLoading = (isLoading) => {
    compatSearchLoader.hidden = !isLoading;
    [compatSummary, compatTableWrap, compatMachineRowSurface, compatEmpty].forEach((element) => {
      if (element) element.hidden = isLoading;
    });
    if (!isLoading) syncCompatibilitySurfaces();
  };
  const getCompatibilitySearchLoadingDuration = () => {
    const seconds = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-search-loading')
    );
    return Number.isFinite(seconds) ? seconds * 1000 : 360;
  };
  const renderCompatibilityWithLoading = () => {
    const token = ++compatibilitySearchLoadingToken;
    setCompatibilitySearchLoading(true);
    window.setTimeout(() => {
      if (token !== compatibilitySearchLoadingToken) return;
      renderCompatibility();
      setCompatibilitySearchLoading(false);
    }, getCompatibilitySearchLoadingDuration());
  };
  const compatSearchMotion = createSearchFieldMotion({
    field: compatQuery,
    container: compatQuery.closest('.compat-search'),
    placeholderNode: document.querySelector('#compat-query-placeholder'),
    ghostNode: document.querySelector('#compat-query-ghost'),
    getAnimatedValues: () => {
      const product = products[activeCompatibilityIndex];
      return (product ? applicabilityData[product.sku] || [] : []).map(compatibilityVehicleLabel).slice(0, 8);
    },
    getGhostMatch: (value) => {
      const normalized = value.toLocaleUpperCase('ru');
      if (normalized.length < 2) return '';
      const product = products[activeCompatibilityIndex];
      return (
        (product ? applicabilityData[product.sku] || [] : [])
          .map(compatibilityVehicleLabel)
          .find(
            (example) =>
              example.toLocaleUpperCase('ru').startsWith(normalized) && example.length > value.length
          ) || ''
      );
    },
    animate: false,
    placeholderText: 'Поиск по машине',
    hidePlaceholderOnFocus: false,
    onInput: renderCompatibilityWithLoading,
  });
  const setCompatibilityViewVisibility = (collapsed) => {
    syncCompatibilitySurfaces();
    compatMachineRowSurface?.classList.toggle('is-compact', collapsed);
    compatViewToggle.textContent = collapsed ? 'Развернуть' : 'Свернуть';
    compatViewToggle.setAttribute('aria-expanded', String(!collapsed));
    if (!collapsed) syncCompatibilityYearsLayout();
    compatPointerY = null;
    hideCompatibilityHover();
  };
  const openCompatibility = (index, trigger) => {
    const product = products[index];
    if (!product) return;
    activeCompatibilityIndex = index;
    const hasCompatibility = (applicabilityData[product.sku] || []).length > 0;
    compatViewTabButtons.forEach((button) => {
      if (button.dataset.compatViewTab === 'compatibility') button.hidden = !hasCompatibility;
    });
    compatTrigger = trigger;
    compatStickySku.textContent = product.sku;
    compatStickySku.hidden = false;
    compatPhoto.src = productImagePath(product, sourceMode);
    document.querySelector('#compat-title').textContent = product.sku;
    document.querySelector('#compat-description').textContent = product.description;
    activeCompatibilityTab = compatMobileTabs.matches ? 'description' : 'compatibility';
    syncCompatibilityLayout(product);
    applyCompatibilityHeaderVariant('product');
    compatCollapsed = false;
    compatExpandedGroups.clear();
    compatQuery.value = '';
    compatSearchMotion.reset();
    renderCompatibility();
    compatScrollContainer.scrollTop = 0;
    compatDialog.showModal();
    document.body.classList.add('compat-open');
    requestAnimationFrame(syncCompatibilityStickyOffset);
    compatQuery.focus({ preventScroll: true });
  };
  window.masterkitOpenProductPopup = (sku, trigger, selection) => {
    let index = products.findIndex((product) => product.sku === sku);
    if (index < 0) {
      const product =
        catalogData.groups.flatMap((group) => group.products).find((product) => product.sku === sku) ||
        selection;
      if (!product) return false;
      index = products.push(product) - 1;
    }
    openCompatibility(index, trigger);
    return true;
  };
  const closeCompatibility = async () => {
    if (!compatDialog.open || compatDialog.classList.contains('is-closing')) return;
    compatDialog.classList.add('is-closing');
    // Keep the dialog modal and its contents mounted until the slide finishes.
    const slide = compatDialog
      .getAnimations()
      .find((animation) => animation.transitionProperty === 'transform');
    if (slide) await Promise.allSettled([slide.finished]);
    if (compatDialog.open) compatDialog.close();
  };

  compatClose.addEventListener('click', closeCompatibility);
  compatHeaderSwitchButtons.forEach((button) =>
    button.addEventListener('click', () => applyCompatibilityHeaderVariant(button.dataset.compatHeader))
  );
  compatViewTabButtons.forEach((button) =>
    button.addEventListener('click', () => setCompatibilityTab(button.dataset.compatViewTab))
  );
  compatMobileTabs.addEventListener('change', () => {
    const product = products[activeCompatibilityIndex];
    if (!compatDialog.open || !product) return;
    syncCompatibilityLayout(product);
    renderCompatibility(false);
    requestAnimationFrame(syncCompatibilityStickyOffset);
  });
  compatDialog.addEventListener('click', (event) => {
    if (event.target === compatDialog) closeCompatibility();
  });
  compatDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeCompatibility();
  });
  compatDialog.addEventListener('close', () => {
    compatDialog.classList.remove('is-closing');
    compatStickySku.hidden = true;
    compatStickySku.textContent = '';
    cancelTableMotion();
    document.body.classList.remove('compat-open');
    compatPointerY = null;
    hideCompatibilityHover();
    compatBody.querySelectorAll('tbody').forEach((body) => body.remove());
    compatSummary.replaceChildren();
    compatMachineRowSurface?.replaceChildren();
    compatTrigger?.focus({ preventScroll: true });
    compatTrigger = null;
    activeCompatibilityIndex = -1;
  });
  compatQuery.addEventListener('input', renderCompatibilityWithLoading);
  const animateCompatibilityView = () => {
    compatCollapsed = !compatCollapsed;
    setCompatibilityViewVisibility(compatCollapsed);
    if (!compatCollapsed) syncCompatibilityYearsLayout();
    compatScrollContainer.scrollTop = 0;
  };
  compatViewToggle.addEventListener('click', animateCompatibilityView);
  const toggleCompatibilityGroup = (key) => {
    if (!key) return;
    const toggle = [...compatBody.querySelectorAll('[data-compat-group-toggle]')].find(
      (candidate) => candidate.dataset.compatGroupToggle === key
    );
    const surfaceTrigger = compatMachineRowSurface?.querySelector(
      `[data-compat-surface-group-toggle="${CSS.escape(key)}"]`
    );
    if (!toggle && !surfaceTrigger) return;
    const opening = !compatExpandedGroups.has(key);
    const change = () => {
      if (compatExpandedGroups.has(key)) compatExpandedGroups.delete(key);
      else compatExpandedGroups.add(key);
      renderCompatibility(false);
    };
    if (compatCollapsed) return;
    if (window.matchMedia('(max-width:1023px)').matches) {
      if (opening) {
        [...compatExpandedGroups]
          .filter((expandedKey) => expandedKey !== key)
          .forEach((expandedKey) => {
            mobilePanelAnimator.animateMobilePanel(expandedKey, false);
          });
        compatExpandedGroups.clear();
        compatExpandedGroups.add(key);
      } else compatExpandedGroups.delete(key);
      mobilePanelAnimator.animateMobilePanel(key, opening);
      return;
    }
    animateCompatibilityTableChange(change, key, opening);
  };
  compatBody.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-compat-group-toggle]');
    if (toggle) {
      toggleCompatibilityGroup(toggle.dataset.compatGroupToggle);
      return;
    }
    const row = event.target.closest('tr[data-compat-group]');
    if (row) toggleCompatibilityGroup(row.dataset.compatGroup);
  });
  compatMachineRowSurface?.addEventListener('click', (event) => {
    if (event.target.closest('[data-compat-select]')) return;
    const card = event.target.closest('[data-compat-surface-group]');
    if (card) toggleCompatibilityGroup(card.dataset.compatSurfaceGroup);
  });
  compatResults.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    compatPointerY = event.clientY;
    if (compatCollapsed) updateCompatibilitySummaryHover(compatPointerY);
    else {
      const row = event.target.closest?.('tr[data-compat-group]');
      if (row && compatTableWrap.contains(row)) {
        const rowRect = row.getBoundingClientRect();
        if (hoveredCompatibilityRow !== row) {
          hoveredCompatibilityRow?.classList.remove('is-hovered');
          row.classList.add('is-hovered');
          compatTableWrap.classList.add('is-hovered');
          hoveredCompatibilityRow = row;
        }
        compatHoverBand.style.insetInlineStart = '0';
        compatHoverBand.style.insetInlineEnd = '0';
        compatHoverBand.style.top = `${rowRect.top - compatTableWrap.getBoundingClientRect().top}px`;
        compatHoverBand.style.height = `${rowRect.height}px`;
        compatHoverBand.classList.add('is-visible');
      } else updateCompatibilityHover(compatPointerY);
    }
  });
  compatResults.addEventListener('pointerleave', () => {
    compatPointerY = null;
    hideCompatibilityHover();
  });
  compatModal.addEventListener(
    'scroll',
    () => {
      if (compatPointerY !== null) {
        if (compatCollapsed) updateCompatibilitySummaryHover(compatPointerY);
        else updateCompatibilityHover(compatPointerY);
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', () => {
    hideCompatibilityHover();
    syncCompatibilityHeaderPhoto();
    syncCompatibilityStickyOffset();
    syncCompatibilityYearsLayout();
    if (compatDialog.open && activeCompatibilityIndex >= 0) renderCompatibility(false);
  });
  return openCompatibility;
}
