import { apiVehicleUrl } from '../view-models/compatibility.js';

export function createCompatibilitySurface({
  compatMachineRowSurface,
  compatGroupKey,
  compatExpandedGroups,
  compatModelMarkup,
  compatEngineMarkup,
  escapeHtml,
  isCollapsed,
}) {
  const compatMobileFieldMarkup = (label, value, className = '') =>
    `<div class="mk-machine-row-showcase__mobile-field${className ? ` ${className}` : ''}"><dt class="sr-only">${label}</dt><dd>${value}</dd></div>`;
  const compatibilityVehicleUrl = ({
    brand,
    model,
    modification,
    dates,
    engineCode,
    power,
    fuel,
    vehicleId: apiId,
  }) => {
    if (apiId)
      return apiVehicleUrl({
        vehicleId: apiId,
        make: brand,
        model,
        modification,
        dates,
        engineCode,
        powerHp: power,
        fuel,
      });
    const vehicleId = [brand, model, modification]
      .join(' ')
      .toLocaleLowerCase('ru')
      .replace(/[^a-zа-яё0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
    const params = new URLSearchParams({
      vehicleId,
      make: brand,
      model,
      modification,
      dates,
      engine: engineCode,
      power,
      fuel,
    });
    return `masterkit-parts-catalog.html?${params.toString()}`;
  };

  const renderCompatibilitySurface = (matches) => {
    if (!compatMachineRowSurface) return;
    const brands = new Map();
    matches.forEach((row) => {
      const [brand, model, modification, bodyType, dates, engineCode, power, fuel, vehicleId] = row;
      if (!brands.has(brand)) brands.set(brand, new Map());
      const models = brands.get(brand);
      const key = compatGroupKey(brand, model);
      if (!models.has(key)) models.set(key, { brand, model, rows: [] });
      models.get(key).rows.push({ modification, bodyType, dates, engineCode, power, fuel, vehicleId });
    });
    compatMachineRowSurface.classList.toggle('is-compact', isCollapsed());
    compatMachineRowSurface.innerHTML = [...brands.entries()]
      .map(
        ([brand, models]) =>
          `<section class="mk-machine-row-showcase__mobile-brand-block"><h2 class="heading-3 mk-machine-row-showcase__mobile-brand">${escapeHtml(brand)}</h2><div class="mk-machine-row-showcase__mobile-models">${[
            ...models.values(),
          ]
            .map((group) => {
              const key = compatGroupKey(group.brand, group.model);
              const expanded = compatExpandedGroups.has(key);
              const panelId = `compat-mobile-panel-${Math.abs(key.split('').reduce((hash, char) => (hash << 5) - hash + char.charCodeAt(0), 0))}`;
              const modificationPreview = group.rows
                .map((row) => `<span>${escapeHtml(row.modification)}</span>`)
                .join('');
              const rows = group.rows
                .map((row) => {
                  const url = compatibilityVehicleUrl({ ...row, brand: group.brand, model: group.model });
                  return `<a class="mk-machine-row-showcase__mobile-modification" href="${escapeHtml(url)}" data-compat-select>
          ${group.rows.length > 1 ? `<h3>${escapeHtml(row.modification)}</h3>` : ''}
          <dl>
            ${compatMobileFieldMarkup('Кузов', escapeHtml(row.bodyType))}
            ${compatMobileFieldMarkup('Годы', escapeHtml(row.dates))}
            ${compatMobileFieldMarkup('Двигатель', compatEngineMarkup(row.engineCode), 'is-engine')}
            ${compatMobileFieldMarkup('Мощность', escapeHtml(row.power))}
            ${compatMobileFieldMarkup('Топливо', escapeHtml(row.fuel))}
          </dl>
        </a>`;
                })
                .join('');
              return `<section class="mk-machine-row-showcase__mobile-card${expanded ? ' is-open' : ''}" data-compat-surface-group="${escapeHtml(key)}"><button class="mk-machine-row-showcase__mobile-trigger" type="button" data-compat-surface-group-toggle="${escapeHtml(key)}" aria-controls="${panelId}" aria-expanded="${expanded}"><span class="mk-machine-row-showcase__mobile-model">${compatModelMarkup(group.model)}</span><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button><div class="mk-machine-row-showcase__mobile-modification-preview" aria-hidden="true">${modificationPreview}</div><div class="mk-machine-row-showcase__mobile-panel" id="${panelId}"${expanded ? '' : ' hidden'}><div class="mk-machine-row-showcase__mobile-modifications">${rows}</div></div></section>`;
            })
            .join('')}</div></section>`
      )
      .join('');
  };
  return renderCompatibilitySurface;
}
