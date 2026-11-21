const catalogData = window.masterkitCatalogData;
if (!catalogData) throw new Error('MasterKit catalog data is missing');

const catalog = document.querySelector('.right');
const tabNav = document.querySelector('.tabs');
const products = [];
const openItems = new Set();
const catalogQuery = new URLSearchParams(window.location.search);
const normalizeVehicleText = value => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');
const queryMake = catalogQuery.get('make') || catalogQuery.get('brand') || '';
const queryModel = catalogQuery.get('model') || '';
const queryModification = catalogQuery.get('modification') || '';
const hasVehicleQuery = Boolean(queryMake && queryModel);
const activeVehicle = hasVehicleQuery ? {
  ...catalogData.vehicle,
  make: queryMake,
  model: queryModel,
  modification: queryModification,
  dates: catalogQuery.get('dates') || catalogData.vehicle.dates,
  engineCode: catalogQuery.get('engine') || catalogData.vehicle.engineCode,
  fuel: catalogQuery.get('fuel') || catalogData.vehicle.fuel,
  powerHp: catalogQuery.get('power') || catalogData.vehicle.powerHp
} : catalogData.vehicle;
const selectedVehicle = [activeVehicle.make, activeVehicle.model, activeVehicle.modification].filter(Boolean).join(' ');
const selectedVehicleMeta = [activeVehicle.dates, activeVehicle.engineCode].filter(Boolean).join(' · ');
const fitStatus = `* Подходит к ${selectedVehicle}`;
const productQualityNote = 'Продукция выпускается на 47 заводах с применением современных технологий и проходит строгий контроль качества на каждом этапе производства';
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const syncVehiclePresentation = () => {
  const resultSearchInput = document.querySelector('#catalog-search-input');
  const resultSearchForm = document.querySelector('#catalog-search-form');
  const resultSearchPlaceholder = document.querySelector('#catalog-search-placeholder');
  const vehicleLabel = document.querySelector('#vehicle-label');
  const fullTitle = [selectedVehicle, selectedVehicleMeta].filter(Boolean).join(' · ');
  if (resultSearchInput) resultSearchInput.value = selectedVehicle;
  resultSearchForm?.toggleAttribute('data-has-value', Boolean(selectedVehicle));
  if (resultSearchPlaceholder) resultSearchPlaceholder.textContent = '';
  if (vehicleLabel) vehicleLabel.textContent = fullTitle;
  document.title = `MasterKit — каталог деталей ${selectedVehicle}`;
};
syncVehiclePresentation();
const comparableName = value => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');
const groupProductsByName = items => {
  const groups = new Map();
  items.forEach(product => {
    const name = comparableName(product.description);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(product);
  });
  return [...groups.values()].flat();
};
const initialProductCount = 6;
const loadMoreCount = 20;
const loadMoreLabel = count => `Еще ${count}`;

const summarySpecs = product => product.specs
  .flatMap(spec => spec.split(/ (?=(?:Внешний диаметр|Высота),)/))
  .map(spec => spec.trim())
  .slice(0, 3);
const packageFields = ['Длина упаковки, мм', 'Ширина упаковки, мм', 'Высота упаковки, мм'];
const displayProperties = product => {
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
};
const groupPhotoByName = {
  'датчики включения стоп-сигнала': 'group-part-images/generated-vehicle-sensors.png',
  'датчики детонации': 'group-part-images/generated-vehicle-sensors.png',
  'датчики скорости': 'group-part-images/generated-vehicle-sensors.png',
  'клапана двигателя': 'group-part-images/product-07.png',
  'колпачки маслосъемные': 'group-part-images/generated-valve-stem-seals.png',
  'комплектующие тормозных систем': 'group-part-images/product-10.png',
  'насосы гур': 'group-part-images/product-06.png',
  'насосы и модули топливные': 'group-part-images/generated-fuel-pump.png',
  'прокладки двс': 'group-part-images/product-08.png',
  'ремкомплект тормозных механизмов': 'group-part-images/generated-drum-shoes.png',
  'сальники': 'group-part-images/generated-oil-seal.png',
  'свечи зажигания': 'group-part-images/generated-spark-plugs.png',
  'скобы тормозных суппортов': 'group-part-images/product-09.png',
  'стартеры': 'group-part-images/generated-starter.png',
  'термостаты': 'group-part-images/generated-thermostat.png',
  'тормозные суппорта в сборе': 'group-part-images/generated-brakes.png'
};
const productGroupName = product => comparableName((product.properties || []).find(([label]) => label === 'Товарная группа')?.[1]);
const productImagePath = product => groupPhotoByName[productGroupName(product)] || product.localImage || 'demo-parts-photo.png';
const productPhoto = product => `<img src="${escapeHtml(productImagePath(product))}" alt="" loading="lazy">`;
const compact = (index, product) => `<button class="row-button mk-catalog-result__trigger" type="button" data-open="${index}" aria-controls="detail-${index}" aria-expanded="false" aria-label="${escapeHtml(product.description)} ${escapeHtml(product.sku)}"><span class="row-backdrop mk-catalog-result__backdrop" aria-hidden="true"></span><span class="row-title mk-catalog-result__title mk-catalog-cell mk-catalog-cell--title"><span class="product-photo mk-catalog-result__media mk-catalog-cell__media" aria-hidden="true">${productPhoto(product)}</span><span class="product-name mk-catalog-result__name mk-catalog-cell__label">${escapeHtml(product.description)}</span></span><span class="sku-cell mk-catalog-result__sku mk-catalog-cell mk-catalog-cell--sku"><span class="sku-small mk-catalog-cell__value">${escapeHtml(product.sku)}</span><span class="fit-status mk-catalog-cell__meta">${escapeHtml(fitStatus)}</span></span><span class="specs mk-catalog-result__summary mk-catalog-cell mk-catalog-cell--summary">${summarySpecs(product).map(spec => `<span class="mk-catalog-cell__value">${escapeHtml(spec)}</span>`).join('')}</span><span class="mk-disclosure row-disclosure" aria-hidden="true"></span></button>`;
const expanded = (index, product) => `<div class="expand-shell mk-catalog-result__details-shell" id="detail-${index}" aria-hidden="true"><div class="expand-inner mk-catalog-result__details-inner"><div class="details mk-catalog-result__details" role="group" aria-label="Детали ${escapeHtml(product.sku)}"><div class="detail-main mk-catalog-result__main mk-catalog-cell mk-catalog-cell--details"><p class="product-quality-note mk-catalog-result__quality-note mk-catalog-cell__note">${escapeHtml(productQualityNote)}</p><div class="fit-panel mk-catalog-result__fit"><div class="fit-status fit-status-mobile mk-catalog-result__fit-status" data-fit-status><span class="fit-status-mark mk-catalog-result__fit-mark" aria-hidden="true">*</span><span class="fit-status-copy mk-catalog-result__fit-copy">${escapeHtml(fitStatus)}</span></div><input class="fit-search mk-catalog-result__fit-search" type="search" aria-label="Поиск по совместимым моделям" tabindex="-1"><div class="fit-list mk-catalog-result__fit-list" aria-label="Совместимые модели"></div><div class="fit-empty mk-catalog-result__fit-empty">Модели не найдены</div></div></div><div class="detail-specs mk-catalog-result__specs mk-catalog-cell mk-catalog-cell--specs"><dl class="measurements">${displayProperties(product).map(([label, value]) => `<div${label === 'Размер упаковки' ? ' class="package-size"' : ''}><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl></div></div></div></div>`;

const sourceCategories = new Map(catalogData.groups.map(group => [group.id, group]));
const sectionDefinitions = [
  {id: 'body-interior', name: 'Body & Interior Parts', categoryIds: []},
  {id: 'brakes', name: 'Braking Parts', sourceCategory: 'Braking Parts', categoryIds: ['brake_repair_kit', 'brake_system_components', 'brake_caliper_brackets', 'brake_calipers']},
  {id: 'cooling', name: 'Cooling System', sourceCategory: 'Cooling System', categoryIds: ['thermostats']},
  {id: 'electrics', name: 'Electro', sourceCategory: 'Electro', categoryIds: ['fuel_pump', 'starter', 'stop_signal_sensors', 'knock_sensors', 'speed_sensors']},
  {id: 'engine', name: 'Engine Parts', sourceCategory: 'Engine Parts', categoryIds: ['engine_gasket', 'engine_valves', 'oil_seals', 'oil_scraper_caps']},
  {id: 'ignition', name: 'Ignition System', sourceCategory: 'Ignition System', categoryIds: ['spark_plugs']},
  {id: 'steering', name: 'Steering System', sourceCategory: 'Steering System', categoryIds: ['power_steering_pump']},
  {id: 'suspension-transmission', name: 'Suspension & Transmission Parts', categoryIds: []}
];
const assignedIds = sectionDefinitions.flatMap(section => section.categoryIds);
if (new Set(assignedIds).size !== assignedIds.length || assignedIds.some(id => !sourceCategories.has(id)) || [...sourceCategories.keys()].some(id => !assignedIds.includes(id))) {
  throw new Error('A MasterKit category is missing from the larger sections');
}
const sectionGroups = sectionDefinitions.map(section => ({
  ...section,
  categories: section.categoryIds.map(id => sourceCategories.get(id))
}));
const activeVehicleModelFit = normalizeVehicleText([activeVehicle.make, activeVehicle.model].filter(Boolean).join(' '));
const productMatchesActiveVehicle = product => !hasVehicleQuery
  || product.fits.some(fit => {
    const normalizedFit = normalizeVehicleText(fit);
    return activeVehicleModelFit && normalizedFit.startsWith(activeVehicleModelFit);
  });
const productsForSection = section => groupProductsByName(section.categories.flatMap(category => category.products))
  .filter(productMatchesActiveVehicle);
const availableSectionGroups = sectionGroups
  .map(section => ({...section, products: productsForSection(section)}))
  .filter(section => section.products.length > 0);
const hasAllTab = availableSectionGroups.length > 1;
const totalProductCount = availableSectionGroups.reduce((total, section) => total + section.products.length, 0);
const allTab = hasAllTab ? [`<a class="search-mode-tag is-active" href="#category-all" aria-current="location"><span class="mk-tag__label">Все</span> <span class="tab-count">${totalProductCount}</span></a>`] : [];
tabNav.innerHTML = [...allTab, ...availableSectionGroups.map((section, index) => `<a class="search-mode-tag${!hasAllTab && index === 0 ? ' is-active' : ''}" href="#category-${section.id}"${!hasAllTab && index === 0 ? ' aria-current="location"' : ''}><span class="mk-tag__label">${escapeHtml(section.name)}</span> <span class="tab-count">${section.products.length}</span></a>`)].join('');
catalog.innerHTML = availableSectionGroups.map(section => {
  const sectionProducts = section.products;
  const remaining = sectionProducts.length - initialProductCount;
  const items = sectionProducts.map((product, position) => {
  const index = products.length;
  const nameChanged = position === 0 || comparableName(product.description) !== comparableName(sectionProducts[position - 1].description);
  products.push(product);
  return `<article class="item mk-catalog-result mk-catalog-result--closed${nameChanged ? ' has-name-divider' : ''}" data-index="${index}"${position >= initialProductCount ? ' hidden' : ''}>${compact(index, product)}${expanded(index, product)}</article>`;
  }).join('');
  return `<section class="catalog-section${remaining > 0 ? ' has-more' : ''}" id="category-${section.id}" aria-label="${escapeHtml(section.name)}"><div class="products-shell"><div class="products">${items}</div></div>${remaining > 0 ? `<div class="load-more"><button class="load-more-button search-mode-tag" type="button" aria-controls="category-${section.id}"><span class="mk-tag__label">${loadMoreLabel(Math.min(remaining, loadMoreCount))}</span></button></div>` : ''}</section>`;
}).join('');

const rows = [...catalog.querySelectorAll('.item')];
const rowAnimations = new Map();
const rowButtonAnimations = new Map();
const rowLayoutAnimations = new Map();
const rowBackdropAnimations = new Map();
const rowContentMaskAnimations = new Map();
const rowNewContentAnimations = new Map();
const motionSeconds = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0.2;
const accordionDuration = Math.round(motionSeconds('--mk-motion-accordion') * 1000);
const accordionCloseDuration = Math.round(motionSeconds('--mk-motion-accordion-close') * 1000);
const accordionCloseLeadDuration = Math.round(motionSeconds('--mk-motion-accordion-close-lead') * 1000);
const contentFadeDuration = Math.max(accordionDuration - accordionCloseLeadDuration, accordionCloseLeadDuration);
const rowMotion = {
  open: {duration: accordionDuration, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both'},
  close: {duration: accordionCloseDuration, delay: accordionDuration, easing: 'cubic-bezier(.42,0,.58,1)', fill: 'both'},
  closeBody: {duration: accordionCloseDuration, delay: 0, easing: 'cubic-bezier(.42,0,.58,1)', fill: 'both'}
};
const applicabilityData = window.masterkitApplicabilityData;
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
const compatLabels = ['Марка', 'Модель', 'Модификация', 'Кузов', 'Годы выпуска', 'Код двигателя', 'Мощность, л.с.', 'Топливо'];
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
  const shouldWrap = yearValues.some(value => {
    const cell = value.closest('td');
    return cell && value.scrollWidth > cell.clientWidth - 14;
  });
  compatTableWrap.classList.toggle('is-years-wrapped', shouldWrap);
};
const syncCompatibilityHeaderPhoto = () => {
  if (activeHeaderVariant === 'product') {
    if (compatProductPhotoFrame) compatProductPhotoFrame.style.height = window.matchMedia('(max-width:650px)').matches ? '100px' : '140px';
    return;
  }
  if (!compatPhotoFrame || !compatHeadingCopy) return;
  compatPhotoFrame.style.height = window.matchMedia('(max-width:650px)').matches
    ? '50px'
    : `${compatHeadingCopy.scrollHeight}px`;
};
const applyCompatibilityHeaderVariant = (variant, {preserveVisibility = false} = {}) => {
  activeHeaderVariant = variant === 'classic' ? 'classic' : 'product';
  compatModal.classList.toggle('is-product-header', activeHeaderVariant === 'product');
  classicHeader.hidden = preserveVisibility ? false : activeHeaderVariant === 'product';
  productHeader.hidden = preserveVisibility ? false : activeHeaderVariant !== 'product';
  compatHeaderSwitchButtons.forEach(button => {
    const isActive = button.dataset.compatHeader === activeHeaderVariant;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
  requestAnimationFrame(syncCompatibilityHeaderPhoto);
};
const renderCompatibilityHeader = product => {
  const tagSpecs = (Array.isArray(product?.specs) ? product.specs : [])
    .map(spec => String(spec || '').split(/:\s*/))
    .filter(parts => parts[0] && parts[1]);
  const productDescription = String(product?.description || '').trim();
  const relatedDescription = productDescription
    ? productDescription.replace(/^Ремкомплект/i, 'Ремкомплекты').toLocaleLowerCase('ru')
    : '';
  compatProductTags.innerHTML = [
    ...tagSpecs.map(([label, value]) => `<span class="compat-product-tag"><span class="compat-product-tag-label">${escapeHtml(`${label}:`)}</span><span>${escapeHtml(value)}</span></span>`),
    relatedDescription ? `<a class="compat-product-tag compat-product-tag--link" href="masterkit-parts-catalog.html" aria-label="Открыть каталог всех запчастей"><span>Все ${escapeHtml(relatedDescription)}</span><img class="compat-product-tag-arrow" src="assets/figma/chevron.svg" alt=""></a>` : ''
  ].join('');
  const properties = new Map((Array.isArray(product?.properties) ? product.properties : []).map(([label, value]) => [String(label || ''), String(value ?? '')]));
  const packageSize = ['Длина упаковки, мм', 'Ширина упаковки, мм', 'Высота упаковки, мм']
    .map(label => properties.get(label))
    .filter(Boolean)
    .join('×');
  const specRows = [
    ['EAN-13', properties.get('EAN-13')],
    ['Размер упаковки, мм', packageSize],
    ['Масса, кг', properties.get('Масса, кг')]
  ].filter(([, value]) => value);
  compatSpecs.innerHTML = specRows.map(([label, value]) => `<div class="compat-spec-row"><span class="compat-spec-label">${escapeHtml(label)}</span><span class="compat-spec-value">${escapeHtml(value)}</span></div>`).join('');
};
const hideCompatibilityHover = () => {
  hoveredCompatibilityRow?.classList.remove('is-hovered');
  hoveredCompatibilityRow = null;
  compatHoverBand.classList.remove('is-visible');
  const summaryBand = compatSummary.querySelector('.compat-summary-hover-band');
  if (summaryBand) summaryBand.style.display = 'none';
};
const updateCompatibilitySummaryHover = clientY => {
  const band = compatSummary.querySelector('.compat-summary-hover-band');
  if (!compatCollapsed || !band) return;
  const summary = compatSummary.getBoundingClientRect();
  const modificationColumn = compatSummary.querySelector('.compat-summary-modifications')?.getBoundingClientRect();
  const target = modificationColumn && document.elementFromPoint(modificationColumn.left + modificationColumn.width / 2, clientY)?.closest('.compat-summary-modification');
  if (!target || !compatSummary.contains(target)) {
    band.style.display = 'none';
    return;
  }
  const row = target.getBoundingClientRect();
  band.style.top = `${row.top - summary.top}px`;
  band.style.height = `${row.height}px`;
  band.style.display = 'block';
};
const updateCompatibilityHover = clientY => {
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
const knownBodyStyles = {
  AUDI: {'80':'Седан','90':'Седан','100':'Седан','200':'Седан','A4':'Седан','A6':'Седан','A8':'Седан','V8':'Седан','A3':'Хетчбек','A2':'Хетчбек','COUPE':'Купе','QUATTRO':'Купе','ALLROAD':'Универсал'},
  VOLKSWAGEN: {'JETTA I':'Седан','JETTA II':'Седан','JETTA V':'Седан','JETTA VI':'Седан','VENTO':'Седан','BORA':'Седан','SANTANA':'Седан','DERBY':'Седан','POLO CLASSIC':'Седан','SHARAN':'Минивен','TOURAN':'Минивен','TOUAREG':'Внедорожник','SCIROCCO':'Купе','CORRADO':'Купе','EOS':'Кабриолет','LUPO':'Хетчбек','NEW BEETLE':'Хетчбек','GOLF PLUS':'Хетчбек'},
  SEAT: {'CORDOBA':'Седан','CORDOBA Вариатор':'Универсал','TOLEDO I':'Хетчбек','TOLEDO II':'Седан','TOLEDO III':'Минивен','IBIZA I':'Хетчбек','IBIZA II':'Хетчбек','IBIZA III':'Хетчбек','IBIZA IV':'Хетчбек','AROSA':'Хетчбек','LEON':'Хетчбек','ALHAMBRA':'Минивен','ALTEA':'Минивен','ALTEA XL':'Минивен','EXEO':'Седан'},
  SKODA: {'OCTAVIA I':'Лифтбек','OCTAVIA II':'Лифтбек','FABIA I':'Хетчбек','FABIA II':'Хетчбек','ROOMSTER':'Минивен'},
};
const bodyStyleFromModel = (brand, model, modification) => {
  if (/фургон|\bvan\b|express|cargo|praktik/i.test(model)) return 'Фургон';
  if (/бортовой грузовик/i.test(model)) return 'Бортовой грузовик';
  if (/автобус/i.test(model)) return 'Автобус';
  if (/кабриолет|cabriolet|convertible|\beos\b|pluriel/i.test(model)) return 'Кабриолет';
  if (/универсал|avant|variant|turnier|grandtour|grandtour|touring|kombi|combi|weekend|traveller|break|t-model|\bsw\b|\bst\b/i.test(model)) return 'Универсал';
  if (/седан|chamade|classic/i.test(model)) return 'Седан';
  if (/х[еэ]тчб[еэ]к|hatchback|sportback|compact/i.test(model)) return 'Хетчбек';
  if (/минивен|scenic|galaxy|sharan|alhambra|touran|espace|lodgy|zafira/i.test(model)) return 'Минивен';
  if (/лифтбек/i.test(model)) return 'Лифтбек';
  if (/купе|coupe|coach|spider|roadster/i.test(model)) return 'Купе';
  if (/пикап|pick.?up/i.test(model)) return 'Пикап';
  if (/^GOLF\b|^POLO\b|^FOX$|^IBIZA\b/i.test(model)) return 'Хетчбек';
  if (brand === 'VOLKSWAGEN' && model === 'PASSAT') {
    return /^\((?:32|32B)\)/.test(modification) ? 'Хетчбек' : 'Седан';
  }
  return knownBodyStyles[brand]?.[model] || '';
};
const displayCompatibilityRow = ([brand, model, modification, dates, engineCode, , power, fuel, sourceBodyStyle]) => {
  const bodyStyle = sourceBodyStyle || bodyStyleFromModel(brand, model, modification);
  const value = String(modification ?? '').replace(/\s+/g, ' ').trim();
  const completeCode = value.match(/^(\([^)]*\))(?:\s+(.*))?$/);
  if (completeCode) return [brand, `${model} ${completeCode[1]}`, completeCode[2] || '', bodyStyle, dates, engineCode, power, fuel];
  const incompleteCode = value.match(/^(\([^)]*?)\s+(\d+[.,]\d+\b.*)$/);
  if (incompleteCode) {
    const code = `${incompleteCode[1].replace(/[,\s]+$/, '')}…)`;
    return [brand, `${model} ${code}`, incompleteCode[2], bodyStyle, dates, engineCode, power, fuel];
  }
  return [brand, model, modification, bodyStyle, dates, engineCode, power, fuel];
};
const compatKey = (...parts) => JSON.stringify(parts);
const compatModelMarkup = value => escapeHtml(value).replace(/(\([^)]*\))/g, '<span class="compat-model-code">$1</span>');
const compatEngineMarkup = value => String(value ?? '').split(',').map((code, index, codes) => `<span class="compat-engine-code">${escapeHtml(code)}${index < codes.length - 1 ? ',' : ''}</span>`).join('');
const compatAnchor = (key, value, className) => `<span class="${className}" data-compat-key="${escapeHtml(key)}">${className === 'compat-summary-model' ? compatModelMarkup(value) : escapeHtml(value)}</span>`;

const renderCompatibilitySummary = matches => {
  const brands = new Map();
  matches.forEach(([brand, model, modification]) => {
    if (!brands.has(brand)) brands.set(brand, new Map());
    const models = brands.get(brand);
    if (!models.has(model)) models.set(model, new Set());
    models.get(model).add(modification);
  });
  compatSummary.innerHTML = '<div class="compat-summary-hover-band" aria-hidden="true"></div>' + [...brands].map(([brand, models]) => `<section class="compat-summary-group" aria-label="${escapeHtml(brand)}">${compatAnchor(compatKey(brand), brand, 'compat-summary-brand')}<div class="compat-summary-models">${[...models].map(([model, modifications]) => `<div class="compat-summary-model-row">${compatAnchor(compatKey(brand, model), model, 'compat-summary-model')}<span class="compat-summary-modifications">${[...modifications].map(modification => compatAnchor(compatKey(brand, model, modification), modification, 'compat-summary-modification')).join('')}</span></div>`).join('')}</div></section>`).join('');
};
const renderCompatibility = (resetScroll = true) => {
  const product = products[activeCompatibilityIndex];
  if (!product) return;
  const query = compatQuery.value.trim().toLocaleLowerCase('ru');
  const matches = (applicabilityData[product.sku] || []).filter(row => row.join(' ').toLocaleLowerCase('ru').includes(query)).map(displayCompatibilityRow);
  compatSummary.hidden = !compatCollapsed;
  compatTableWrap.hidden = compatCollapsed;
  compatViewToggle.textContent = compatCollapsed ? 'Развернуть' : 'Свернуть';
  compatViewToggle.setAttribute('aria-expanded', String(!compatCollapsed));
  renderCompatibilitySummary(matches);
  const spanFor = (start, columns) => {
    let end = start + 1;
    while (end < matches.length && matches[start].slice(0, columns).every((value, column) => value === matches[end][column])) end++;
    return end - start;
  };
  compatBody.innerHTML = matches.map((row, index) => {
    const previous = matches[index - 1];
    const sameBrand = previous && row[0] === previous[0];
    const sameModel = sameBrand && row[1] === previous[1];
    const sameModification = sameModel && row[2] === previous[2];
    const groupClass = !sameBrand ? 'brand-start' : !sameModel ? 'model-start' : !sameModification ? 'modification-start' : '';
    const groupCell = (column, first) => first
      ? `<td class="compat-group compat-group-${column}" rowspan="${spanFor(index, column + 1)}" data-label="${compatLabels[column]}"><span class="compat-sticky-label" data-compat-key="${escapeHtml(compatKey(...row.slice(0, column + 1)))}">${column === 1 ? compatModelMarkup(row[column]) : escapeHtml(row[column])}</span></td>`
      : '';
    const dataCells = row.slice(3).map((value, column) => {
      const dateParts = String(value).split(/\s+-\s+/);
      const content = column === 1
        ? `<span class="compat-years-value${dateParts.length > 1 ? ' has-range' : ''}"><span>${escapeHtml(dateParts[0] || '')}</span><span>${escapeHtml(dateParts.slice(1).join(' - ') || '')}</span></span>`
        : column === 2
          ? compatEngineMarkup(value)
        : escapeHtml(value);
      return `<td class="compat-data" data-col="${column + 3}" data-label="${compatLabels[column + 3]}">${content}</td>`;
    }).join('');
    return `<tr class="${groupClass}" data-brand="${escapeHtml(row[0])}" data-model="${escapeHtml(row[1])}" data-modification="${escapeHtml(row[2])}">${groupCell(0, !sameBrand)}${groupCell(1, !sameModel)}${groupCell(2, !sameModification)}${dataCells}</tr>`;
  }).join('');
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
const setCompatibilityViewVisibility = collapsed => {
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
  compatPhoto.src = productImagePath(product);
  compatProductPhoto.src = productImagePath(product);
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
  compatQuery.focus({preventScroll: true});
};
document.querySelector('.compat-close').addEventListener('click', () => compatDialog.close());
compatHeaderSwitchButtons.forEach(button => button.addEventListener('click', () => applyCompatibilityHeaderVariant(button.dataset.compatHeader)));
compatDialog.addEventListener('click', event => {
  if (event.target === compatDialog) compatDialog.close();
});
compatDialog.addEventListener('close', () => {
  activeCompatTransition?.skipTransition();
  document.body.classList.remove('compat-open');
  compatPointerY = null;
  hideCompatibilityHover();
  compatBody.replaceChildren();
  compatSummary.replaceChildren();
  compatTrigger?.focus({preventScroll: true});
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
      best = {key: element.dataset.compatKey, depth, top: rect.top, offset: rect.top - viewport.top};
    }
  }
  return best;
};
const restoreCompatibilityAnchor = anchor => {
  if (!anchor) {
    compatResults.scrollTop = 0;
    return;
  }
  const element = [...compatResults.querySelectorAll('[data-compat-key]')].find(candidate => candidate.dataset.compatKey === anchor.key);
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
    const isValidTarget = headerVariant === 'classic'
      ? scrollTop >= compatScrollCollapseThreshold
      : scrollTop <= compatScrollExpandThreshold;
    if (isValidTarget) transitionCompatibilityState(headerVariant, collapsed, {crossfade: false});
  }, 110);
};
const transitionCompatibilityState = (headerVariant, collapsed, {crossfade = true} = {}) => {
  if (compatibilityViewSwitching) return;
  if (activeHeaderVariant === headerVariant && compatCollapsed === collapsed) return;
  compatibilityViewSwitching = true;
  compatViewToggle.disabled = true;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const currentTopHeight = compatTop?.getBoundingClientRect().height;
  const currentSearchHeight = compatSearch?.getBoundingClientRect().height;
  const anchor = visibleCompatibilityAnchor();
  const initialHeaderVariant = activeHeaderVariant;
  const applyState = preserveHeader => {
    compatCollapsed = collapsed;
    applyCompatibilityHeaderVariant(headerVariant, {preserveVisibility: preserveHeader});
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
    applyCompatibilityHeaderVariant(headerVariant, {preserveVisibility: true});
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
      [fromHeader, toHeader].forEach(header => {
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
  if (compatSearch && Number.isFinite(targetSearchHeight)) compatSearch.style.transition = `flex-basis ${compatibilityTopTransitionDuration}ms ${compatibilityTopTransitionEasing}`;
  if (compatFitCount) {
    const countTransitionDelay = headerVariant === 'product' ? 220 : 0;
    compatFitCount.style.transition = `opacity ${headerOpacityDuration}ms ${compatibilityTopTransitionEasing} ${countTransitionDelay}ms`;
  }
  requestAnimationFrame(() => {
    compatTop.style.flexBasis = `${targetTopHeight}px`;
    compatTop.style.backgroundColor = headerVariant === 'product' ? '#f4f4f4' : '#fff';
    if (compatSearch && Number.isFinite(targetSearchHeight)) compatSearch.style.flexBasis = `${targetSearchHeight}px`;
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
compatResults.addEventListener('pointermove', event => {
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
  const crossedDown = scrollTop > compatScrollCollapseThreshold && compatLastScrollTop <= compatScrollCollapseThreshold;
  const crossedUp = scrollTop < compatScrollExpandThreshold && compatLastScrollTop >= compatScrollExpandThreshold;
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
const sections = [...catalog.querySelectorAll('.catalog-section')];
const sectionTabs = [...tabNav.querySelectorAll('.search-mode-tag')];
const brandPrefixes = [...catalogData.brands].sort((a, b) => b.length - a.length);
let activeTabIndex = 0;

const splitFit = fit => {
  const brand = brandPrefixes.find(name => fit.startsWith(`${name} `)) || fit.split(' ')[0];
  return [brand, fit.slice(brand.length).trim()];
};
const compoundModels = ['GRAND SCENIC', 'GRAND VITARA', 'NEW BEETLE', 'SPACE STAR', 'SUPER 5', 'A 112', 'TYPE 3'];
const modelName = modification => compoundModels.find(name => modification === name || modification.startsWith(`${name} `))
  || modification.match(/^[^\s(]+/)?.[0]
  || modification;
const modelCache = new WeakMap();
const modelsForProduct = product => {
  if (modelCache.has(product)) return modelCache.get(product);
  const brands = new Map();
  product.fits.forEach(fit => {
    const [brand, modification] = splitFit(fit);
    if (!brands.has(brand)) brands.set(brand, new Set());
    brands.get(brand).add(modelName(modification));
  });
  modelCache.set(product, brands);
  return brands;
};
const renderFits = (item, query = '') => {
  const index = Number(item.dataset.index);
  const product = products[index];
  const normalized = query.trim().toLocaleLowerCase('ru');
  const allBrands = [...modelsForProduct(product)];
  const brands = allBrands.map(([brand, names]) => {
    const models = [...names].filter(name => `${brand} ${name}`.toLocaleLowerCase('ru').includes(normalized));
    if (!normalized && brand === 'AUDI' && models.includes('80')) {
      models.splice(models.indexOf('80'), 1);
      models.unshift('80');
    }
    return [brand, models];
  }).filter(([, models]) => models.length).slice(0, 8);
  const list = item.querySelector('.fit-list');
  list.innerHTML = `${brands.map(([brand, models]) => `<button class="fit-entry mk-tag" type="button" data-view-all="${index}" aria-label="Все модели ${escapeHtml(brand)} для ${escapeHtml(product.sku)}"><span class="brand mk-tag__label">${escapeHtml(brand)}</span><span class="chip-count mk-tag__label">${models.length}</span></button>`).join('')}<div class="fit-actions"><button class="view-all mk-tag mk-tag--active" type="button" data-view-all="${index}"><span class="mk-tag__label">Проверить совместимость</span></button></div>`;
  list.classList.toggle('is-empty', brands.length === 0);
  const status = item.querySelector('[data-fit-status]');
  if (status) {
    const modelCount = allBrands.reduce((total, [, models]) => total + models.size, 0);
    const isCompatible = productMatchesActiveVehicle(product);
    const otherModelCount = Math.max(modelCount - (isCompatible ? 1 : 0), 0);
    status.classList.toggle('is-compatible', isCompatible);
    status.querySelector('.fit-status-mark').textContent = '*';
    status.querySelector('.fit-status-copy').textContent = `Подходит к ${selectedVehicle} и еще ${otherModelCount}+ моделям`;
  }
};
const syncExpandedSpecsOffset = item => {
  const details = item.querySelector('.details');
  const summary = item.querySelector('.row-button .specs');
  if (!details || !summary) return;
  // Measure the whole summary box, including its responsive padding. Measuring
  // only the last text line loses that padding and lets the detail specs start
  // on top of a two- or three-line right column.
  // Use the summary's own height rather than page coordinates. During the
  // first measurement the details shell may not yet have its final absolute
  // position, which turns a coordinate delta into a page-sized offset.
  const offset = summary.getBoundingClientRect().height;
  item.style.setProperty('--mk-expanded-specs-offset', `${Math.max(offset, 0)}px`);
};
const measureFullHeight = item => {
  const detail = item.querySelector('.details');
  const main = item.querySelector('.detail-main');
  const query = item.querySelector('.fit-search').value;
  const wasOpen = item.classList.contains('is-open');
  const wasComponentOpen = item.classList.contains('mk-catalog-result--open');
  const wasComponentClosed = item.classList.contains('mk-catalog-result--closed');
  if (!wasOpen) item.classList.add('is-open');
  if (wasComponentClosed) item.classList.remove('mk-catalog-result--closed');
  if (!wasComponentOpen) item.classList.add('mk-catalog-result--open');
  syncExpandedSpecsOffset(item);
  if (query.trim()) renderFits(item, '');
  detail.style.minHeight = '';
  main.style.minHeight = '';
  const mainHeight = main.scrollHeight;
  main.style.minHeight = `${mainHeight}px`;
  const height = detail.scrollHeight;
  detail.style.minHeight = `${height}px`;
  item.dataset.baseHeight = String(height);
  if (query.trim()) renderFits(item, query);
  if (!wasOpen) item.classList.remove('is-open');
  if (!wasComponentOpen) item.classList.remove('mk-catalog-result--open');
  if (wasComponentClosed) item.classList.add('mk-catalog-result--closed');
  return height;
};
const refreshOpenHeights = () => openItems.forEach(index => {
  const item = rows[index];
  const shell = item.querySelector('.expand-shell');
  rowAnimations.get(shell)?.cancel();
  rowAnimations.delete(shell);
  shell.style.height = `${measureFullHeight(item)}px`;
});
const setResultState = (item, state) => {
  item.classList.toggle('mk-catalog-result--closed', state === 'closed');
  // Keep the expanded component geometry mounted through the close timeline.
  // The WAAPI height animation owns the collapse; switching to compact layout
  // before it finishes makes the detail columns overlap for one or more frames.
  item.classList.toggle('mk-catalog-result--open', state === 'open' || state === 'closing');
  item.classList.toggle('mk-catalog-result--closing', state === 'closing');
};
const updateRow = (index, isOpen) => {
  const item = rows[index];
  const shell = item.querySelector('.expand-shell');
  const button = item.querySelector('.row-button');
  const backdrop = item.querySelector('.row-backdrop');
  const details = item.querySelector('.details');
  const skuSmall = item.querySelector('.sku-small');
  const layoutNodes = [item.querySelector('.row-title'), item.querySelector('.row-button .specs')].filter(Boolean);
  layoutNodes.forEach(node => {
    rowLayoutAnimations.get(node)?.cancel();
    rowLayoutAnimations.delete(node);
    node.style.transform = '';
    node.style.opacity = '';
  });
  if (details) {
    rowNewContentAnimations.get(details)?.cancel();
    rowNewContentAnimations.delete(details);
    details.style.transform = '';
    details.style.opacity = '';
  }
  if (isOpen) {
    rowContentMaskAnimations.get(shell)?.cancel();
    rowContentMaskAnimations.delete(shell);
    shell.style.clipPath = '';
    shell.style.height = '';
    button.style.height = '';
    button.style.minHeight = '';
    button.style.removeProperty('--mk-red-band-shift');
    skuSmall?.style.removeProperty('transform');
    item.classList.remove('is-sku-returning');
  }
  if (isOpen && backdrop) {
    rowBackdropAnimations.get(backdrop)?.cancel();
    rowBackdropAnimations.delete(backdrop);
    backdrop.style.transform = '';
    backdrop.style.height = '';
    delete backdrop.dataset.collapsed;
  }
  const isClosing = !isOpen && item.classList.contains('is-closing');
  item.classList.toggle('is-open', isOpen || isClosing);
  item.classList.toggle('is-closing', !isOpen);
  setResultState(item, isOpen ? 'open' : isClosing ? 'closing' : 'closed');
  shell.setAttribute('aria-hidden', String(!isOpen));
  button.setAttribute('aria-expanded', String(isOpen));
  button.setAttribute('aria-disabled', String(isOpen || isClosing));
  button.tabIndex = isOpen || isClosing ? -1 : 0;
};
const changeRows = changes => {
  // Capture both current heights before changing either row, so opening and
  // closing use the same reversible timeline.
  const states = changes.map(([index, isOpen]) => {
    const item = rows[index];
    const shell = rows[index].querySelector('.expand-shell');
    const button = rows[index].querySelector('.row-button');
    const layoutNodes = isOpen
      ? [item.querySelector('.row-title'), item.querySelector('.row-button .specs')].filter(Boolean)
      : [];
    const layoutFrom = new Map(layoutNodes.map(node => [node, node.getBoundingClientRect()]));
    const layoutPaddings = new Map(layoutNodes.map(node => {
      const style = getComputedStyle(node);
      return [node, {fromStart: style.paddingBlockStart, fromEnd: style.paddingBlockEnd}];
    }));
    return {index, isOpen, item, shell, button, layoutNodes, layoutFrom, layoutPaddings, from: shell.getBoundingClientRect().height, buttonFrom: button.getBoundingClientRect().height};
  });
  states.forEach(({item, isOpen, shell, button, layoutNodes}) => {
    rowAnimations.get(shell)?.cancel();
    rowAnimations.delete(shell);
    rowButtonAnimations.get(button)?.cancel();
    rowButtonAnimations.delete(button);
    layoutNodes.forEach(node => {
      rowLayoutAnimations.get(node)?.cancel();
      rowLayoutAnimations.delete(node);
    });
    item.classList.remove('is-closing', 'is-collapsing');
    item.classList.remove('is-layout-animating');
    if (!isOpen) {
      item.classList.add('is-layout-animating', 'is-closing');
    }
  });
  states.forEach(({shell, button, from}) => {
    shell.getAnimations().forEach(animation => animation.cancel());
    button.getAnimations().forEach(animation => animation.cancel());
    shell.style.height = `${from}px`;
    button.style.height = '';
    button.style.minHeight = '';
  });
    states.forEach(({index, isOpen}) => updateRow(index, isOpen));
  states.forEach(({index, isOpen, item, shell, button, layoutNodes, layoutFrom, layoutPaddings, from, buttonFrom}) => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const to = isOpen ? Number(item.dataset.baseHeight) : 0;
    let buttonTo = button.getBoundingClientRect().height;
    if (!isOpen) {
      item.classList.remove('is-open', 'is-closing');
      buttonTo = button.getBoundingClientRect().height;
      item.classList.add('is-open', 'is-closing');
    }
    shell.classList.toggle('is-open-shell', isOpen || item.classList.contains('is-closing'));
    shell.style.height = `${to}px`;
    button.style.height = `${buttonFrom}px`;
    button.style.minHeight = '0px';
    const layoutAnimations = reducedMotion ? [] : layoutNodes.map(node => {
      const fromRect = layoutFrom.get(node);
      const toRect = node.getBoundingClientRect();
      const deltaX = fromRect.left - toRect.left;
      const deltaY = fromRect.top - toRect.top;
      if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return null;
      const padding = layoutPaddings.get(node);
      const targetStyle = getComputedStyle(node);
      const animation = node.animate(
        [{
          transform: `translate(${deltaX}px, ${deltaY}px)`,
          paddingBlockStart: padding?.fromStart,
          paddingBlockEnd: padding?.fromEnd
        }, {
          transform: 'translate(0, 0)',
          paddingBlockStart: targetStyle.paddingBlockStart,
          paddingBlockEnd: targetStyle.paddingBlockEnd
        }],
        rowMotion[isOpen ? 'open' : 'close']
      );
      rowLayoutAnimations.set(node, animation);
      animation.onfinish = animation.oncancel = () => {
        if (rowLayoutAnimations.get(node) === animation) rowLayoutAnimations.delete(node);
      };
      return animation;
    }).filter(Boolean);
    const cancelRunningAnimation = animation => {
      if (!animation) return;
      if (animation.playState === 'running' || animation.playState === 'pending') animation.cancel();
    };
    const finish = completedAnimation => {
      const activeShellAnimation = rowAnimations.get(shell);
      if (activeShellAnimation && activeShellAnimation !== completedAnimation) cancelRunningAnimation(activeShellAnimation);
      cancelRunningAnimation(rowButtonAnimations.get(button));
      layoutAnimations.forEach(cancelRunningAnimation);
      layoutNodes.forEach(node => rowLayoutAnimations.delete(node));
      shell.classList.toggle('is-open-shell', isOpen);
      shell.style.height = isOpen ? `${to}px` : '0px';
      button.style.height = '';
      button.style.minHeight = '';
      if (!isOpen) {
        item.classList.remove('is-closing', 'is-open');
        setResultState(item, 'closed');
        button.setAttribute('aria-disabled', 'false');
        button.tabIndex = 0;
      }
      item.classList.remove('is-layout-animating');
    };
    if (reducedMotion || Math.abs(from - to) < 1) {
      finish();
      return;
    }
    const animation = shell.animate(
      [{height: `${from}px`}, {height: `${to}px`}],
      rowMotion[isOpen ? 'open' : 'close']
    );
    rowAnimations.set(shell, animation);
    animation.onfinish = animation.oncancel = () => {
      if (rowAnimations.get(shell) !== animation) return;
      rowAnimations.delete(shell);
      if (animation.playState === 'finished') finish(animation);
    };
    if (Math.abs(buttonFrom - buttonTo) < 1) {
      return;
    }
    const buttonAnimation = button.animate(
      [{height: `${buttonFrom}px`}, {height: `${buttonTo}px`}],
      rowMotion[isOpen ? 'open' : 'close']
    );
    rowButtonAnimations.set(button, buttonAnimation);
    buttonAnimation.onfinish = buttonAnimation.oncancel = () => {
      if (rowButtonAnimations.get(button) !== buttonAnimation) return;
      rowButtonAnimations.delete(button);
    };
  });
};
const measureCompactButtonHeight = item => {
  const clone = item.cloneNode(true);
  const cloneButton = clone.querySelector('.row-button');
  const cloneShell = clone.querySelector('.expand-shell');
  clone.classList.remove('is-open', 'is-closing', 'is-layout-animating', 'mk-catalog-result--open', 'mk-catalog-result--closing');
  clone.classList.add('mk-catalog-result--closed');
  clone.style.position = 'absolute';
  clone.style.visibility = 'hidden';
  clone.style.pointerEvents = 'none';
  clone.style.width = `${item.getBoundingClientRect().width}px`;
  cloneButton.style.height = '';
  cloneButton.style.minHeight = '';
  cloneShell.style.height = '0px';
  item.parentElement.append(clone);
  const height = cloneButton.getBoundingClientRect().height;
  clone.remove();
  return height;
};
const closeRowLegacy = index => {
  if (!openItems.has(index)) return;
  const item = rows[index];
  const backdrop = item.querySelector('.row-backdrop');
  const shell = item.querySelector('.expand-shell');
  const button = item.querySelector('.row-button');
  const details = item.querySelector('.details');
  const skuSmall = item.querySelector('.sku-small');
  if (!backdrop || backdrop.dataset.collapsed === 'true') return;
  button.getAnimations().forEach(animation => animation.cancel());
  const layoutNodes = [item.querySelector('.row-title'), item.querySelector('.row-button .specs')].filter(Boolean);
  const compactLayoutDeltas = new Map();
  const compactLayoutPaddings = new Map();
  if (layoutNodes.length) {
    const clone = item.cloneNode(true);
    const cloneButton = clone.querySelector('.row-button');
    const cloneShell = clone.querySelector('.expand-shell');
    clone.classList.remove('is-open', 'is-closing', 'is-layout-animating', 'is-finalizing', 'mk-catalog-result--open', 'mk-catalog-result--closing');
    clone.classList.add('mk-catalog-result--closed');
    clone.style.position = 'absolute';
    clone.style.visibility = 'hidden';
    clone.style.pointerEvents = 'none';
    clone.style.width = `${item.getBoundingClientRect().width}px`;
    cloneButton.style.height = '';
    cloneButton.style.minHeight = '';
    cloneButton.style.removeProperty('--mk-red-band-shift');
    cloneShell.style.height = '0px';
    item.parentElement.append(clone);
    const cloneButtonTop = cloneButton.getBoundingClientRect().top;
    const buttonTop = button.getBoundingClientRect().top;
    layoutNodes.forEach(node => {
      const selector = node.classList.contains('row-title') ? '.row-title' : '.row-button .specs';
      const cloneNode = clone.querySelector(selector);
      if (!cloneNode) return;
      const compactOffset = cloneNode.getBoundingClientRect().top - cloneButtonTop;
      const openOffset = node.getBoundingClientRect().top - buttonTop;
      compactLayoutDeltas.set(node, compactOffset - openOffset);
      const nodeStyle = getComputedStyle(node);
      const compactNodeStyle = getComputedStyle(cloneNode);
      compactLayoutPaddings.set(node, {
        fromStart: nodeStyle.paddingBlockStart,
        fromEnd: nodeStyle.paddingBlockEnd,
        toStart: compactNodeStyle.paddingBlockStart,
        toEnd: compactNodeStyle.paddingBlockEnd
      });
    });
    clone.remove();
  }
  const shellFrom = shell.getBoundingClientRect().height;
  const backdropFrom = backdrop.getBoundingClientRect().height;
  const buttonFrom = button.getBoundingClientRect().height;
  const buttonTo = measureCompactButtonHeight(item);
  const columnLift = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-tag-height')) || 0;
  const backdropTo = Math.max(buttonTo, 0);
  item.classList.add('is-closing');
  setResultState(item, 'closing');
  shell.style.height = `${shellFrom}px`;
  button.style.height = `${buttonFrom}px`;
  button.style.minHeight = '0px';
  // Remove the red overlay first. The full-height gray underlay remains behind
  // it, so this cannot create a white gap while the card starts collapsing.
  button.style.setProperty('--mk-red-band-shift', '-100%');
  // Keep the SKU return in the same phase as the red band and backdrop.
  item.classList.add('is-sku-returning');
  const detailsStartTop = details.getBoundingClientRect().top;
  button.style.height = `${buttonTo}px`;
  const compactDetailsBaseTop = shell.getBoundingClientRect().top;
  button.style.height = `${buttonFrom}px`;
  const compactRowReturn = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-space-2')) || 0;
  const contentLift = columnLift + compactRowReturn;
  rowAnimations.get(shell)?.cancel();
  rowButtonAnimations.get(button)?.cancel();
  layoutNodes.forEach(node => {
    rowLayoutAnimations.get(node)?.cancel();
    rowLayoutAnimations.delete(node);
  });
  rowBackdropAnimations.get(backdrop)?.cancel();
  rowContentMaskAnimations.get(shell)?.cancel();
  rowNewContentAnimations.get(details)?.cancel();
  backdrop.style.transform = 'none';
  backdrop.style.height = `${backdropFrom}px`;
  shell.style.clipPath = 'inset(0 0 0 0)';
  const shellAnimation = shell.animate(
    [{height: `${shellFrom}px`}, {height: '0px'}],
    rowMotion.closeBody
  );
  // The button is the row's in-flow height. Drive it with the component CSS
  // transition so it shrinks continuously with the shell.
  void button.offsetHeight;
  button.style.height = `${buttonTo}px`;
  const backdropAnimation = backdrop.animate(
    [{height: `${backdropFrom}px`}, {height: `${backdropTo}px`}],
    rowMotion.closeBody
  );
  const contentMaskAnimation = shell.animate(
    [{clipPath: 'inset(0 0 0 0)'}, {clipPath: 'inset(0 0 0 0)'}],
    rowMotion.closeBody
  );
  const newContentAnimation = details.animate(
    [
      {transform: 'translate(0, 0)', opacity: 1},
      {transform: 'translate(0, 0)', opacity: 1}
    ],
    rowMotion.closeBody
  );
  const layoutAnimations = [];
  layoutNodes.forEach(node => {
    const deltaY = compactLayoutDeltas.get(node) || 0;
    const padding = compactLayoutPaddings.get(node);
    const animation = node.animate(
      [{
        transform: 'translate(0, 0)',
        paddingBlockStart: padding?.fromStart,
        paddingBlockEnd: padding?.fromEnd
      }, {
        transform: `translate(0, ${deltaY}px)`,
        paddingBlockStart: padding?.toStart,
        paddingBlockEnd: padding?.toEnd
      }],
      rowMotion.closeBody
    );
    layoutAnimations.push(animation);
    rowLayoutAnimations.set(node, animation);
    animation.onfinish = animation.oncancel = () => {
      if (rowLayoutAnimations.get(node) !== animation) return;
      rowLayoutAnimations.delete(node);
    };
  });
  rowAnimations.set(shell, shellAnimation);
  rowBackdropAnimations.set(backdrop, backdropAnimation);
  rowContentMaskAnimations.set(shell, contentMaskAnimation);
  rowNewContentAnimations.set(details, newContentAnimation);
  const finalizeClosedRow = () => {
    if (!item.classList.contains('is-closing')) return;
    item.classList.add('is-finalizing');
    // Commit the no-transition state before changing the classes that control
    // the red band and SKU. Otherwise the browser can start one last CSS
    // transition while the WAAPI close timeline is already complete.
    void item.offsetHeight;
    // Remove finished WAAPI effects before clearing their inline styles. With
    // fill:both, a finished transform/opacity effect otherwise survives the
    // class reset and leaves the compact row in the expanded coordinates.
    [shellAnimation, backdropAnimation, contentMaskAnimation, newContentAnimation, ...layoutAnimations]
      .forEach(animation => animation.cancel());
    item.classList.remove('is-open', 'is-closing', 'is-sku-returning', 'is-layout-animating', 'is-collapsing');
    setResultState(item, 'closed');
    openItems.delete(index);
    shell.classList.remove('is-open-shell');
    shell.setAttribute('aria-hidden', 'true');
    shell.style.height = '0px';
    shell.style.clipPath = '';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-disabled', 'false');
    button.tabIndex = 0;
    button.style.height = '';
    button.style.minHeight = '';
    button.style.transition = '';
    // Keep the pseudo-element at its already-hidden compact position while
    // the expanded-state classes are removed; this prevents a second red-band
    // transition during the final reset.
    button.style.setProperty('--mk-red-band-shift', '-100%');
    backdrop.style.height = '';
    backdrop.style.transform = '';
    delete backdrop.dataset.collapsed;
    details.style.transform = '';
    details.style.opacity = '';
    details.style.minHeight = '';
    const detailMain = item.querySelector('.detail-main');
    if (detailMain) detailMain.style.minHeight = '';
    layoutNodes.forEach(node => { node.style.transform = ''; node.style.opacity = ''; });
    window.requestAnimationFrame(() => item.classList.remove('is-finalizing'));
  };
  shellAnimation.onfinish = shellAnimation.oncancel = () => {
    if (rowAnimations.get(shell) !== shellAnimation) return;
    rowAnimations.delete(shell);
    if (shellAnimation.playState === 'finished') {
      shell.style.height = '0px';
    }
  };
  backdropAnimation.onfinish = backdropAnimation.oncancel = () => {
    if (rowBackdropAnimations.get(backdrop) !== backdropAnimation) return;
    rowBackdropAnimations.delete(backdrop);
    if (backdropAnimation.playState === 'finished') {
      backdrop.style.transform = 'none';
      backdrop.style.height = `${backdropTo}px`;
      backdrop.dataset.collapsed = 'true';
      finalizeClosedRow();
    }
  };
  contentMaskAnimation.onfinish = contentMaskAnimation.oncancel = () => {
    if (rowContentMaskAnimations.get(shell) !== contentMaskAnimation) return;
    rowContentMaskAnimations.delete(shell);
    if (contentMaskAnimation.playState === 'finished') {
      shell.style.clipPath = 'inset(0 0 0 0)';
    }
  };
  newContentAnimation.onfinish = newContentAnimation.oncancel = () => {
    if (rowNewContentAnimations.get(details) !== newContentAnimation) return;
    rowNewContentAnimations.delete(details);
    if (newContentAnimation.playState === 'finished') {
      details.style.transform = `translate(0, -${contentLift}px)`;
      details.style.opacity = '0';
    }
  };
};
// Keep the catalog's established close choreography: the red band, content
// fade, column return, and row height share one reversible timeline.
const closeRow = closeRowLegacy;
const openRow = index => {
  if (openItems.has(index)) return;
  const item = rows[index];
  renderFits(item, item.querySelector('.fit-search').value);
  if (catalog.classList.contains('view-cards')) item.classList.add('is-open');
  measureFullHeight(item);
  if (catalog.classList.contains('view-cards')) item.classList.remove('is-open');
  const previous = [...openItems][0];
  if (previous !== undefined) {
    // Use the same close timeline as an explicit collapse. The generic
    // changeRows path removes is-open before the SKU return phase finishes,
    // which makes the article jump when another row is opened.
    closeRow(previous);
    openItems.delete(previous);
  }
  openItems.add(index);
  changeRows([[index, true]]);
  item.querySelector('.row-button').focus({preventScroll: true});
};
const setActiveTab = index => {
  activeTabIndex = index;
  sectionTabs.forEach((tab, tabIndex) => {
    const active = tabIndex === index;
    tab.classList.toggle('is-active', active);
    if (active) tab.setAttribute('aria-current', 'location');
    else tab.removeAttribute('aria-current');
  });
  const showAll = hasAllTab && index === 0;
  const activeSectionIndex = showAll ? -1 : index - (hasAllTab ? 1 : 0);
  catalog.classList.toggle('show-all-sections', showAll);
  sections.forEach((section, sectionIndex) => {
    const visible = showAll || sectionIndex === activeSectionIndex;
    section.hidden = !visible;
    section.setAttribute('aria-hidden', String(!visible));
    section.style.minHeight = showAll ? '0px' : '';
    section.classList.toggle('is-tab-active-section', !showAll && sectionIndex === activeSectionIndex);
  });
};
const animateTabWidthChange = index => {
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  sectionTabs.forEach(tab => {
    tab.style.width = '';
    tab.classList.remove('is-flip-animating');
  });
  const previousRects = sectionTabs.map(tab => tab.getBoundingClientRect());
  setActiveTab(index);
  const nextRects = sectionTabs.map(tab => tab.getBoundingClientRect());
  if (reducedMotion) return;
  sectionTabs.forEach((tab, tabIndex) => {
    const from = previousRects[tabIndex];
    const to = nextRects[tabIndex];
    if (Math.abs(from.width - to.width) < 0.5) return;
    tab.style.width = `${from.width}px`;
    tab.classList.add('is-flip-animating');
    tab.getBoundingClientRect();
    const clear = event => {
      if (event.propertyName !== 'width') return;
      tab.removeEventListener('transitionend', clear);
      tab.classList.remove('is-flip-animating');
      tab.style.width = '';
    };
    tab.addEventListener('transitionend', clear);
    requestAnimationFrame(() => {
      tab.style.width = `${to.width}px`;
    });
  });
};
const updateTabOffset = () => {
  document.documentElement.style.setProperty('--catalog-tabs-height', `${Math.ceil(tabNav.getBoundingClientRect().height)}px`);
};
sectionTabs.forEach((tab, index) => tab.addEventListener('click', event => {
  event.preventDefault();
  animateTabWidthChange(index);
  const href = tab.getAttribute('href');
  if (href && href.startsWith('#') && window.location.hash !== href) history.pushState(null, '', href);
}));
updateTabOffset();
document.fonts?.ready.then(updateTabOffset);
window.addEventListener('resize', () => {
  updateTabOffset();
  refreshOpenHeights();
});

const revealMoreProducts = async button => {
  if (button.disabled) return;
  button.disabled = true;
  const section = button.closest('.catalog-section');
  const shell = section.querySelector('.products-shell');
  const footer = section.querySelector('.load-more');
  const hiddenRows = [...section.querySelectorAll('.products > .item[hidden]')];
  const newRows = hiddenRows.slice(0, loadMoreCount);
  const remaining = hiddenRows.length - newRows.length;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fromHeight = shell.getBoundingClientRect().height;
  if (!reducedMotion) {
    shell.style.height = `${fromHeight}px`;
    shell.style.overflow = 'hidden';
  }
  newRows.forEach(item => { item.hidden = false; });
  section.classList.toggle('has-more', remaining > 0);
  if (!reducedMotion) {
    const toHeight = section.querySelector('.products').getBoundingClientRect().height;
    shell.style.height = `${toHeight}px`;
    const motion = {duration: 380, easing: 'cubic-bezier(.22,1,.36,1)'};
    const animations = [shell.animate([{height: `${fromHeight}px`}, {height: `${toHeight}px`}], motion)];
    newRows.forEach(item => animations.push(item.animate([{opacity: 0}, {opacity: 1}], {duration: 300, delay: 60, easing: 'ease-out'})));
    if (!remaining) {
      const footerHeight = footer.getBoundingClientRect().height;
      const footerMargin = getComputedStyle(footer).marginTop;
      footer.style.minHeight = '0';
      footer.style.height = '0px';
      footer.style.marginTop = '0px';
      footer.style.opacity = '0';
      animations.push(footer.animate(
        [{height: `${footerHeight}px`, marginTop: footerMargin, opacity: 1}, {height: '0px', marginTop: '0px', opacity: 0}],
        motion
      ));
    }
    await Promise.all(animations.map(animation => animation.finished.catch(() => {})));
    shell.style.height = '';
    shell.style.overflow = '';
    footer.style.minHeight = '';
    footer.style.height = '';
    footer.style.marginTop = '';
    footer.style.opacity = '';
  }
  if (remaining) {
    button.textContent = loadMoreLabel(Math.min(remaining, loadMoreCount));
    button.disabled = false;
  } else {
    newRows[0]?.querySelector('.row-button').focus({preventScroll: true});
    footer.hidden = true;
  }
};

catalog.addEventListener('click', event => {
  const loadMore = event.target.closest('.load-more-button');
  if (loadMore) {
    revealMoreProducts(loadMore);
    return;
  }
  const viewAll = event.target.closest('[data-view-all]');
  if (viewAll) {
    openCompatibility(Number(viewAll.dataset.viewAll), viewAll);
    return;
  }
  const openButton = event.target.closest('.row-button[data-open]');
  const openItem = openButton?.closest('.item.is-open');
  if (openButton && openItem) {
    const rowRect = openButton.getBoundingClientRect();
    const tagHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-tag-height')) || 0;
    const clickedRedBand = event.clientY === 0 || event.clientY - rowRect.top <= tagHeight;
    if (clickedRedBand) {
      closeRow(Number(openButton.dataset.open));
      return;
    }
  }
  const row = event.target.closest('[data-open]');
  if (row) openRow(Number(row.dataset.open));
});
catalog.addEventListener('input', event => {
  if (!event.target.matches('.fit-search')) return;
  const item = event.target.closest('.item');
  renderFits(item, event.target.value);
});
document.querySelector('#reset-vehicle').addEventListener('click', () => {
  window.location.href = 'catalog-search.html?mode=machine';
});
const tabIndexFromHash = hash => {
  const index = sectionTabs.findIndex(tab => tab.getAttribute('href') === hash);
  return index >= 0 ? index : 0;
};
window.addEventListener('popstate', () => animateTabWidthChange(tabIndexFromHash(window.location.hash)));
setActiveTab(tabIndexFromHash(window.location.hash));
