import {
  compatibilitySearchText,
  resultCompatibilityCells as displayCompatibilityRow,
} from '../../view-models/compatibility.js';
import { escapeResultHtml as escapeHtml, productImagePath } from '../../components/catalog-result-markup.js';
import { renderCompatibilityEngineCodes } from '../../components/compatibility-markup.js';

export function mountInlineCompatibilityDialog({ applicabilityData, products, sourceMode }) {
  if (!applicabilityData) throw new Error('MasterKit applicability data is missing');
  const compatDialog = document.querySelector('#compat-dialog');
  const compatModal = compatDialog.querySelector('.compat-modal');
  const compatTop = compatModal.querySelector('.compat-top');
  const compatQuery = document.querySelector('#compat-query');
  const compatBody = document.querySelector('#compat-table-body');
  const compatEmpty = document.querySelector('#compat-empty');
  const compatResults = document.querySelector('#compat-results');
  const compatTableWrap = document.querySelector('#compat-table-wrap');
  const compatSummary = document.querySelector('#compat-summary');
  const compatViewToggle = document.querySelector('#compat-view-toggle');
  const compatFitCount = document.querySelector('#compat-fit-count');
  const compatSearch = document.querySelector('.compat-search');
  const compatScrollContainer = compatResults;
  const classicHeader = document.querySelector('.compat-header--classic');
  const productHeader = document.querySelector('.compat-header--product');
  const compatHeaderSwitchButtons = [...document.querySelectorAll('[data-compat-header]')];
  const compatPhoto = document.querySelector('#compat-photo');
  const compatProductPhoto = document.querySelector('#compat-product-photo');
  const compatPhotoFrame = compatPhoto?.closest('.compat-photo-frame');
  const compatProductPhotoFrame = compatProductPhoto?.closest('.compat-photo-frame');
  const compatHeadingCopy = document.querySelector('.compat-header--classic .compat-heading-copy');
  const compatProductTitle = document.querySelector('#compat-product-title');
  const compatProductDescription = document.querySelector('#compat-product-description');
  const compatProductTags = document.querySelector('#compat-product-tags');
  const compatSpecs = document.querySelector('#compat-specs');
  const compatHoverBand = document.querySelector('#compat-hover-band');
  const compatHoverLabels = [...compatHoverBand.querySelectorAll('span')];
  const compatLabels = [
    'Марка',
    'Модель',
    'Модификация',
    'Кузов',
    'Годы выпуска',
    'Код двигателя',
    'Мощность, л.с.',
    'Топливо',
  ];
  let activeCompatibilityIndex = -1;
  let compatTrigger = null;
  let compatPointerY = null;
  let hoveredCompatibilityRow = null;
  let compatCollapsed = true;
  let activeCompatTransition = null;
  let activeHeaderVariant = 'product';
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
    compatPhotoFrame.style.height = window.matchMedia('(max-width:650px)').matches
      ? '50px'
      : `${compatHeadingCopy.scrollHeight}px`;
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
    requestAnimationFrame(syncCompatibilityHeaderPhoto);
  };
  const renderCompatibilityHeader = (product) => {
    const tagSpecs = (Array.isArray(product?.specs) ? product.specs : [])
      .map((spec) => String(spec || '').split(/:\s*/))
      .filter((parts) => parts[0] && parts[1]);
    const productDescription = String(product?.description || '').trim();
    const relatedDescription = productDescription
      ? productDescription.replace(/^Ремкомплект/i, 'Ремкомплекты').toLocaleLowerCase('ru')
      : '';
    compatProductTags.innerHTML = [
      ...tagSpecs.map(
        ([label, value]) =>
          `<span class="compat-product-tag"><span class="compat-product-tag-label">${escapeHtml(`${label}:`)}</span><span>${escapeHtml(value)}</span></span>`
      ),
      relatedDescription
        ? `<a class="compat-product-tag compat-product-tag--link" href="masterkit-parts-catalog.html" aria-label="Открыть каталог всех запчастей"><span>Все ${escapeHtml(relatedDescription)}</span><img class="compat-product-tag-arrow" src="assets/figma/chevron.svg" alt=""></a>`
        : '',
    ].join('');
    const properties = new Map(
      (Array.isArray(product?.properties) ? product.properties : []).map(([label, value]) => [
        String(label || ''),
        String(value ?? ''),
      ])
    );
    const packageSize = ['Длина упаковки, мм', 'Ширина упаковки, мм', 'Высота упаковки, мм']
      .map((label) => properties.get(label))
      .filter(Boolean)
      .join('×');
    const specRows = [
      ['EAN-13', properties.get('EAN-13')],
      ['Размер упаковки, мм', packageSize],
      ['Масса, кг', properties.get('Масса, кг')],
    ].filter(([, value]) => value);
    compatSpecs.innerHTML = specRows
      .map(
        ([label, value]) =>
          `<div class="compat-spec-row"><span class="compat-spec-label">${escapeHtml(label)}</span><span class="compat-spec-value">${escapeHtml(value)}</span></div>`
      )
      .join('');
  };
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
  const compatKey = (...parts) => JSON.stringify(parts);
  const compatModelMarkup = (value) =>
    escapeHtml(value).replace(/(\([^)]*\))/g, '<span class="compat-model-code">$1</span>');
  const compatEngineMarkup = (value) => renderCompatibilityEngineCodes(value, escapeHtml);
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
    const product = products[activeCompatibilityIndex];
    if (!product) return;
    const query = compatQuery.value.trim().toLocaleLowerCase('ru');
    const matches = (applicabilityData[product.sku] || [])
      .filter((row) => compatibilitySearchText(row).includes(query))
      .map(displayCompatibilityRow);
    compatSummary.hidden = !compatCollapsed;
    compatTableWrap.hidden = compatCollapsed;
    compatViewToggle.textContent = compatCollapsed ? 'Развернуть' : 'Свернуть';
    compatViewToggle.setAttribute('aria-expanded', String(!compatCollapsed));
    renderCompatibilitySummary(matches);
    const spanFor = (start, columns) => {
      let end = start + 1;
      while (
        end < matches.length &&
        matches[start].slice(0, columns).every((value, column) => value === matches[end][column])
      )
        end++;
      return end - start;
    };
    compatBody.innerHTML = matches
      .map((row, index) => {
        const previous = matches[index - 1];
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
        return `<tr class="${groupClass}" data-brand="${escapeHtml(row[0])}" data-model="${escapeHtml(row[1])}" data-modification="${escapeHtml(row[2])}">${groupCell(0, !sameBrand)}${groupCell(1, !sameModel)}${groupCell(2, !sameModification)}${dataCells}</tr>`;
      })
      .join('');
    compatTableWrap.classList.remove('is-years-wrapped');
    if (!compatCollapsed) syncCompatibilityYearsLayout();
    compatFitCount.textContent = matches.length
      ? `Подходит для ${matches.length} ${matches.length === 1 ? 'автомобиля' : 'автомобилей'}`
      : 'Совместимость не найдена';
    compatEmpty.classList.toggle('is-visible', matches.length === 0);
    if (resetScroll) compatResults.scrollTop = 0;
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
  const openCompatibility = (index, trigger) => {
    const product = products[index];
    if (!product) return;
    activeCompatibilityIndex = index;
    compatTrigger = trigger;
    compatPhoto.src = productImagePath(product, sourceMode);
    compatProductPhoto.src = productImagePath(product, sourceMode);
    document.querySelector('#compat-title').textContent = product.sku;
    document.querySelector('#compat-description').textContent = product.description;
    compatProductTitle.textContent = product.sku;
    compatProductDescription.textContent = product.description;
    renderCompatibilityHeader(product);
    applyCompatibilityHeaderVariant('product');
    compatCollapsed = true;
    compatQuery.value = '';
    renderCompatibility();
    compatScrollContainer.scrollTop = 0;
    compatLastScrollTop = 0;
    compatDialog.showModal();
    document.body.classList.add('compat-open');
    compatQuery.focus({ preventScroll: true });
  };
  window.masterkitOpenProductPopup = (sku, trigger) => {
    const index = products.findIndex((product) => product.sku === sku);
    if (index >= 0) openCompatibility(index, trigger);
  };
  document.querySelector('.compat-close').addEventListener('click', () => compatDialog.close());
  compatHeaderSwitchButtons.forEach((button) =>
    button.addEventListener('click', () => applyCompatibilityHeaderVariant(button.dataset.compatHeader))
  );
  compatDialog.addEventListener('click', (event) => {
    if (event.target === compatDialog) compatDialog.close();
  });
  compatDialog.addEventListener('close', () => {
    activeCompatTransition?.skipTransition();
    document.body.classList.remove('compat-open');
    compatPointerY = null;
    hideCompatibilityHover();
    compatBody.replaceChildren();
    compatSummary.replaceChildren();
    compatTrigger?.focus({ preventScroll: true });
    compatTrigger = null;
    activeCompatibilityIndex = -1;
  });
  compatQuery.addEventListener('input', () => renderCompatibility());
  const visibleCompatibilityAnchor = () => {
    if (compatResults.scrollTop < 2) return null;
    const viewport = compatResults.getBoundingClientRect();
    let best = null;
    for (const element of compatResults.querySelectorAll('[data-compat-key]')) {
      const rect = element.getBoundingClientRect();
      if (rect.bottom <= viewport.top || rect.top >= viewport.bottom) continue;
      const depth = JSON.parse(element.dataset.compatKey).length;
      if (!best || depth > best.depth || (depth === best.depth && rect.top < best.top)) {
        best = { key: element.dataset.compatKey, depth, top: rect.top, offset: rect.top - viewport.top };
      }
    }
    return best;
  };
  const restoreCompatibilityAnchor = (anchor) => {
    if (!anchor) {
      compatResults.scrollTop = 0;
      return;
    }
    const element = [...compatResults.querySelectorAll('[data-compat-key]')].find(
      (candidate) => candidate.dataset.compatKey === anchor.key
    );
    if (!element) return;
    const viewport = compatResults.getBoundingClientRect();
    compatResults.scrollTop += element.getBoundingClientRect().top - viewport.top - anchor.offset;
  };
  let compatibilityViewSwitching = false;
  let compatLastScrollTop = 0;
  let compatScrollSwitchTimer = null;
  const compatScrollCollapseThreshold = 64;
  const compatScrollExpandThreshold = 8;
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
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const currentTopHeight = compatTop?.getBoundingClientRect().height;
    const currentSearchHeight = compatSearch?.getBoundingClientRect().height;
    const anchor = visibleCompatibilityAnchor();
    const initialHeaderVariant = activeHeaderVariant;
    const applyState = (preserveHeader) => {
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
      if (compatPointerY !== null) {
        if (compatCollapsed) updateCompatibilitySummaryHover(compatPointerY);
        else updateCompatibilityHover(compatPointerY);
      }
    };
    if (!compatTop || reducedMotion || !Number.isFinite(currentTopHeight)) {
      applyState(false);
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
    if (compatSearch && Number.isFinite(targetSearchHeight))
      compatSearch.style.transition = `flex-basis ${compatibilityTopTransitionDuration}ms ${compatibilityTopTransitionEasing}`;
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
  const animateCompatibilityView = () => transitionCompatibilityState(activeHeaderVariant, !compatCollapsed);
  compatViewToggle.addEventListener('click', animateCompatibilityView);
  compatResults.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    compatPointerY = event.clientY;
    if (compatCollapsed) updateCompatibilitySummaryHover(compatPointerY);
    else updateCompatibilityHover(compatPointerY);
  });
  compatResults.addEventListener('pointerleave', () => {
    compatPointerY = null;
    hideCompatibilityHover();
  });
  compatResults.addEventListener('scroll', () => {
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
    if (compatPointerY !== null) {
      if (compatCollapsed) updateCompatibilitySummaryHover(compatPointerY);
      else updateCompatibilityHover(compatPointerY);
    }
  });
  window.addEventListener('resize', () => {
    hideCompatibilityHover();
    syncCompatibilityHeaderPhoto();
    syncCompatibilityYearsLayout();
  });
  return openCompatibility;
}
