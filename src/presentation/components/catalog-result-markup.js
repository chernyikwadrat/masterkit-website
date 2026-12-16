import { catalogPresentation } from '../../config/catalog.js';
import { comparableName } from '../../domain/rules/products.js';

const { initialProductCount, loadMoreCount, productQualityNote, packageFields, groupPhotoByName } = catalogPresentation;
const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeResultHtml = value => String(value ?? '').replace(/[&<>"']/g, character => htmlEntities[character]);
const escapeHtml = escapeResultHtml;
export const loadMoreLabel = count => `Еще ${count}`;

function summarySpecs(product) {
  return product.specs
    .flatMap(spec => spec.split(/ (?=(?:Внешний диаметр|Высота),)/))
    .map(spec => spec.trim())
    .slice(0, 3);
}

function summarySpecWithLabel(spec) {
  const [label, ...valueParts] = String(spec).split(/:\s*/);
  const value = valueParts.join(': ').trim();
  return '<span class="mk-catalog-cell__value">'
    + `<span class="mk-catalog-cell__label">${escapeHtml(value ? `${label}:` : label)}</span>`
    + (value ? `<span class="mk-catalog-cell__value-text">${escapeHtml(value)}</span>` : '')
    + '</span>';
}

function displayProperties(product) {
  const properties = product.properties.filter(([label]) => label !== 'Товарная группа' && !/^Info[123]$/.test(label));
  const values = new Map(properties);
  if (!packageFields.every(label => values.has(label))) return properties;
  let sizeAdded = false;
  return properties.flatMap(([label, value]) => {
    if (!packageFields.includes(label)) return [[label, value]];
    if (sizeAdded) return [];
    sizeAdded = true;
    return [['Размер упаковки', `${packageFields.map(field => values.get(field)).join('×')} мм`]];
  });
}

export function productImagePath(product, sourceMode) {
  if (sourceMode === 'api') return product.localImage || product.image || '';
  const groupName = comparableName((product.properties || []).find(([label]) => label === 'Товарная группа')?.[1]);
  return groupPhotoByName[groupName] || product.localImage || 'demo-parts-photo.png';
}

function renderCompactResult(index, product, fitStatus, disclosureClass, sourceMode) {
  const image = productImagePath(product, sourceMode);
  const specs = summarySpecs(product).map(index === 'compat' ? summarySpecWithLabel :
    spec => `<span class="mk-catalog-cell__value">${escapeHtml(spec)}</span>`).join('');

  return `<button class="row-button mk-catalog-result__trigger" type="button" data-open="${index}" aria-controls="detail-${index}" aria-expanded="false" aria-label="${escapeHtml(product.description)} ${escapeHtml(product.sku)}">`
    + '<span class="row-backdrop mk-catalog-result__backdrop" aria-hidden="true"></span>'
    + '<span class="row-title mk-catalog-result__title mk-catalog-cell mk-catalog-cell--title">'
    + '<span class="product-photo mk-catalog-result__media mk-catalog-cell__media" aria-hidden="true">'
    + (image ? `<img src="${escapeHtml(image)}" alt="" loading="lazy">` : '') + '</span>'
    + `<span class="product-name mk-catalog-result__name mk-catalog-cell__label">${escapeHtml(product.description)}</span></span>`
    + '<span class="sku-cell mk-catalog-result__sku mk-catalog-cell mk-catalog-cell--sku">'
    + `<span class="sku-small mk-catalog-cell__value">${escapeHtml(product.sku)}</span>`
    + `<span class="fit-status mk-catalog-cell__meta">${escapeHtml(fitStatus)}</span></span>`
    + `<span class="specs mk-catalog-result__summary mk-catalog-cell mk-catalog-cell--summary">${specs}</span>`
    + `<span class="${disclosureClass}" aria-hidden="true"></span></button>`;
}

function renderExpandedResult(index, product, fitStatus) {
  const measurements = displayProperties(product).map(([label, value]) =>
    `<div${label === 'Размер упаковки' ? ' class="package-size"' : ''}><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('');

  return `<div class="expand-shell mk-catalog-result__details-shell" id="detail-${index}" aria-hidden="true">`
    + '<div class="expand-inner mk-catalog-result__details-inner">'
    + `<div class="details mk-catalog-result__details" role="group" aria-label="Детали ${escapeHtml(product.sku)}">`
    + '<div class="detail-main mk-catalog-result__main mk-catalog-cell mk-catalog-cell--details">'
    + `<p class="product-quality-note mk-catalog-result__quality-note mk-catalog-cell__note">${escapeHtml(productQualityNote)}</p>`
    + '<div class="fit-panel mk-catalog-result__fit">'
    + '<div class="fit-status fit-status-mobile mk-catalog-result__fit-status" data-fit-status>'
    + '<span class="fit-status-mark mk-catalog-result__fit-mark" aria-hidden="true">*</span>'
    + `<span class="fit-status-copy mk-catalog-result__fit-copy">${escapeHtml(fitStatus)}</span></div>`
    + '<input class="fit-search mk-catalog-result__fit-search" type="search" aria-label="Поиск по совместимым моделям" tabindex="-1">'
    + '<div class="fit-list mk-catalog-result__fit-list" aria-label="Совместимые модели"></div>'
    + '<div class="fit-empty mk-catalog-result__fit-empty">Модели не найдены</div></div></div>'
    + '<div class="detail-specs mk-catalog-result__specs mk-catalog-cell mk-catalog-cell--specs">'
    + `<dl class="measurements">${measurements}</dl></div></div></div></div>`;
}

export function createCatalogResultMarkup(fitStatus, disclosureClass, sourceMode) {
  return {
    compact: (index, product) => renderCompactResult(index, product, fitStatus, disclosureClass, sourceMode),
    expanded: (index, product) => renderExpandedResult(index, product, fitStatus),
  };
}

function categoryTab(id, label, count, active) {
  return `<a class="search-mode-tag label${active ? ' is-active' : ''}" href="#category-${id}"${active ? ' aria-current="location"' : ''}>`
    + `<span class="mk-tag__label">${label}</span> <span class="tab-count">${count}</span></a>`;
}

function renderLoadMore(sectionId, remaining) {
  if (remaining <= 0) return '';
  return '<div class="load-more">'
    + `<button class="load-more-button search-mode-tag label" type="button" aria-controls="category-${sectionId}">`
    + `<span class="mk-tag__label">${loadMoreLabel(Math.min(remaining, loadMoreCount))}</span></button></div>`;
}

export function renderCatalogSections({ availableSectionGroups, hasAllTab, totalProductCount }, { compact, expanded }) {
  const tabs = hasAllTab ? [categoryTab('all', 'Все', totalProductCount, true)] : [];
  const products = [];
  const sections = availableSectionGroups.map((section, sectionIndex) => {
    const label = escapeHtml(section.name);
    tabs.push(categoryTab(section.id, label, section.products.length, !hasAllTab && sectionIndex === 0));
    const remaining = section.products.length - initialProductCount;
    const items = section.products.map((product, position) => {
      const index = products.length;
      const previousProduct = section.products[position - 1];
      const nameChanged = !previousProduct || comparableName(product.description) !== comparableName(previousProduct.description);
      products.push(product);
      return `<article class="item mk-catalog-result mk-catalog-result--closed${nameChanged ? ' has-name-divider' : ''}" data-index="${index}"${position >= initialProductCount ? ' hidden' : ''}>`
        + `${compact(index, product)}${expanded(index, product)}</article>`;
    }).join('');

    return `<section class="catalog-section${remaining > 0 ? ' has-more' : ''}" id="category-${section.id}" aria-label="${label}">`
      + `<div class="products-shell"><div class="products">${items}</div></div>`
      + `${renderLoadMore(section.id, remaining)}</section>`;
  }).join('');

  return { tabs: tabs.join(''), sections, products };
}
