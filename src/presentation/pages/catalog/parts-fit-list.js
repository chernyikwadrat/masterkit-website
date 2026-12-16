import { createFitModelIndex } from '../../../domain/rules/product-fit.js';
import { selectFitSummary } from '../../view-models/compatibility.js';
import { escapeResultHtml as escapeHtml } from '../../components/catalog-result-markup.js';

export function createPartsFitList({
  catalog,
  catalogData,
  applicabilityData,
  products,
  hasEngineQuery,
  selectedVehicle,
  productMatchesActiveVehicle,
}) {
  const modelsForProduct = createFitModelIndex(catalogData.brands);
  const isEngineSearchResults = hasEngineQuery;
  const engineVisibleLimit = 20;
  const expandedFitItems = new Set();
  const engineCodesForProduct = (product) => [
    ...new Set(
      (applicabilityData[product.sku] || []).flatMap((row) =>
        String(row?.engineCode || '')
          .split(',')
          .map((code) => code.trim())
          .filter(Boolean)
      )
    ),
  ];
  const engineCompatibilityLabel = (engineCodes) => {
    const selectedCode = String(selectedVehicle || '')
      .trim()
      .toLocaleLowerCase('ru');
    const includesSelectedCode =
      selectedCode && engineCodes.some((code) => code.toLocaleLowerCase('ru') === selectedCode);
    const otherEngineCount = Math.max(engineCodes.length - (includesSelectedCode ? 1 : 0), 0);
    if (!otherEngineCount) return `Подходит к двигателю ${selectedVehicle}`;
    return `Подходит к двигателю ${selectedVehicle} и еще ${otherEngineCount} ${otherEngineCount === 1 ? 'двигателю' : 'двигателям'}`;
  };
  if (isEngineSearchResults) {
    catalog
      .querySelectorAll('.fit-search')
      .forEach((input) => input.setAttribute('aria-label', 'Поиск по коду двигателя'));
    catalog.querySelectorAll('.fit-empty').forEach((empty) => {
      empty.textContent = 'Двигатели не найдены';
    });
  }
  const renderFits = (item, query = '') => {
    const index = Number(item.dataset.index);
    const product = products[index];
    const { brands, modelCount } = selectFitSummary(modelsForProduct(product), query);
    const engineCodes = isEngineSearchResults
      ? engineCodesForProduct(product).filter((code) =>
          code.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru'))
        )
      : [];
    const showAllEngineCodes = expandedFitItems.has(index);
    const visibleEngineCodes = showAllEngineCodes ? engineCodes : engineCodes.slice(0, engineVisibleLimit);
    const hiddenEngineCount = Math.max(engineCodes.length - visibleEngineCodes.length, 0);
    const list = item.querySelector('.fit-list');
    const fitEntries = isEngineSearchResults
      ? visibleEngineCodes
          .map(
            (code) =>
              `<button class="fit-entry mk-tag label" type="button" data-view-all="${index}" aria-label="Двигатель ${escapeHtml(code)} для ${escapeHtml(product.sku)}"><span class="brand mk-tag__label">${escapeHtml(code)}</span></button>`
          )
          .join('')
      : brands
          .map(
            ([brand, models]) =>
              `<button class="fit-entry mk-tag label" type="button" data-view-all="${index}" aria-label="Все модели ${escapeHtml(brand)} для ${escapeHtml(product.sku)}"><span class="brand mk-tag__label">${escapeHtml(brand)}</span><span class="chip-count mk-tag__label">${models.length}</span></button>`
          )
          .join('');
    const engineMore =
      isEngineSearchResults && hiddenEngineCount
        ? `<button class="fit-more mk-tag label" type="button" data-fit-more="${index}" aria-expanded="${showAllEngineCodes}"><span class="mk-tag__label">Еще ${hiddenEngineCount}+</span></button>`
        : '';
    list.innerHTML = `${fitEntries}${engineMore}<div class="fit-actions"><button class="view-all mk-tag label mk-tag--active" type="button" data-view-all="${index}"><span class="mk-tag__label">Проверить совместимость</span></button></div>`;
    list.classList.toggle('is-empty', isEngineSearchResults ? engineCodes.length === 0 : brands.length === 0);
    const status = item.querySelector('[data-fit-status]');
    if (status) {
      const isCompatible = productMatchesActiveVehicle(product);
      const otherModelCount = Math.max(modelCount - (isCompatible ? 1 : 0), 0);
      const engineCodesForStatus = isEngineSearchResults ? engineCodesForProduct(product) : [];
      status.classList.toggle('is-compatible', isCompatible);
      status.querySelector('.fit-status-mark').textContent = '*';
      status.querySelector('.fit-status-copy').textContent = isEngineSearchResults
        ? engineCompatibilityLabel(engineCodesForStatus)
        : `Подходит к ${selectedVehicle} и еще ${otherModelCount}+ моделям`;
    }
  };

  const toggleFits = (item, index) => {
    if (expandedFitItems.has(index)) expandedFitItems.delete(index);
    else expandedFitItems.add(index);
    renderFits(item, item?.querySelector('.fit-search')?.value || '');
  };

  return { renderFits, toggleFits };
}
