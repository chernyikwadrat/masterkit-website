import { comparableName, groupProductsByName } from '../../domain/rules/products.js';
import { sectionDefinitions } from '../../config/catalog.js';

const sectionByCategory = new Map(sectionDefinitions.flatMap(section =>
  section.categoryIds.map(id => [id, section.id])));
const sectionIds = new Set(sectionDefinitions.map(section => section.id));

export function selectCatalogSections(catalogData, activeVehicle, hasVehicleQuery, {
  sourceMode = 'demo', applicability = {},
} = {}) {
  const groupsBySection = new Map(sectionDefinitions.map(section => [section.id, []]));
  const sourceCategories = new Map(catalogData.groups.map(group => [group.id, group]));
  for (const [categoryId, sectionId] of sectionByCategory) {
    const category = sourceCategories.get(categoryId);
    if (category && (sourceMode === 'demo' || !category.sectionId)) groupsBySection.get(sectionId).push(category);
  }
  for (const category of catalogData.groups) {
    if (sourceMode === 'demo' && sectionByCategory.has(category.id)) continue;
    if (sourceMode === 'api' && !category.sectionId && sectionByCategory.has(category.id)) continue;
    if (sourceMode === 'api' && sectionIds.has(category.sectionId)) {
      groupsBySection.get(category.sectionId).push(category);
      continue;
    }
    throw new Error(`Catalog category "${category.id}" needs a known sectionId`);
  }

  const modelFit = comparableName([activeVehicle.make, activeVehicle.model].filter(Boolean).join(' '));
  const engineFit = comparableName(activeVehicle.engineCode || '');
  const rowMatchesEngine = row => String(row?.engineCode || '').split(',').some(code => comparableName(code) === engineFit);
  const productMatchesActiveVehicle = activeVehicle.engineCode && !activeVehicle.make && !activeVehicle.model
    ? product => (applicability[product.sku] || []).some(rowMatchesEngine)
    : sourceMode === 'api'
      ? product => Boolean(activeVehicle.vehicleId && applicability[product.sku]?.some(row => row.vehicleId === activeVehicle.vehicleId))
      : product => !hasVehicleQuery || product.fits.some(fit => modelFit && comparableName(fit).startsWith(modelFit));

  const availableSectionGroups = sectionDefinitions.map(section => {
    const categories = groupsBySection.get(section.id);
    const products = groupProductsByName(categories.flatMap(category => category.products))
      .filter(productMatchesActiveVehicle);
    return { ...section, categories, products };
  }).filter(section => section.products.length > 0);

  return {
    availableSectionGroups,
    hasAllTab: availableSectionGroups.length > 1,
    totalProductCount: availableSectionGroups.reduce((total, section) => total + section.products.length, 0),
    productMatchesActiveVehicle,
  };
}
