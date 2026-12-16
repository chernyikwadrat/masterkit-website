import { searchConfig } from '../../config/search.js';
import { inferBodyStyle } from '../../domain/rules/vehicles.js';

function toCompatibilityCells(row, bodyStyleFromModel, normalizeModel) {
  const { make: brand, model: sourceModel, modification, dates, engineCode, powerHp: power, fuel, bodyStyle: sourceBodyStyle, vehicleId } = row;
  const cells = (model, modification, bodyStyle) => [brand, model, modification, bodyStyle, dates, engineCode, power, fuel, vehicleId];
  const model = normalizeModel ? String(sourceModel ?? '').replace(/\s+/g, ' ').trim() : sourceModel;
  const bodyStyle = sourceBodyStyle || (vehicleId ? '' : bodyStyleFromModel(brand, model, modification));
  const value = String(modification ?? '').replace(/\s+/g, ' ').trim();
  const modelWithCode = code => normalizeModel ? `${model} ${code}`.trim() : `${model} ${code}`;
  const completeCode = value.match(/^(\([^)]*\))(?:\s+(.*))?$/);
  if (completeCode) return cells(modelWithCode(completeCode[1]), completeCode[2] || '', bodyStyle);
  const incompleteCode = value.match(/^(\([^)]*?)\s+(\d+[.,]\d+\b.*)$/);
  if (incompleteCode) {
    const code = `${incompleteCode[1].replace(/[,\s]+$/, '')}…)`;
    return cells(modelWithCode(code), incompleteCode[2], bodyStyle);
  }
  return cells(model, modification, bodyStyle);
}

// The search popup has always cleaned the source model label before rendering.
export const searchCompatibilityCells = (row, bodyStyleFromModel) =>
  toCompatibilityCells(row, bodyStyleFromModel, true);

const inferResultBodyStyle = (brand, model, modification) =>
  inferBodyStyle(brand, model, modification, searchConfig.knownBodyStyles);

export const resultCompatibilityCells = row => toCompatibilityCells(row, inferResultBodyStyle, false);

export function selectFitSummary(modelsByBrand, query) {
  const normalized = query.trim().toLocaleLowerCase('ru');
  const allBrands = [...modelsByBrand];
  const brands = allBrands.map(([brand, names]) => [
    brand,
    [...names].filter(name => `${brand} ${name}`.toLocaleLowerCase('ru').includes(normalized)),
  ]).filter(([, models]) => models.length).slice(0, 8);
  const modelCount = allBrands.reduce((total, [, models]) => total + models.size, 0);
  return { brands, modelCount };
}

export function compatibilitySearchText(row) {
  return [row.make, row.model, row.modification, row.dates, row.engineCode, row.displacement, row.powerHp, row.fuel]
    .join(' ').toLocaleLowerCase('ru');
}

export function compatibilityVehicleLabel(row) {
  return [row.make, row.model, row.modification].filter(Boolean).join(' ');
}

export function apiVehicleUrl({ vehicleId, make, model, modification, dates, engineCode, powerHp, fuel }) {
  const params = new URLSearchParams({ vehicleId, make, model, modification, dates, engine: engineCode, power: powerHp, fuel });
  return `masterkit-parts-catalog.html?${params}`;
}
