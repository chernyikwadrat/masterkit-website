/** Bind the page to the same named catalog data used by the search model. */
export function createCatalogViewModel({ catalog, applicability, sourceMode }) {
  return { catalogData: catalog, applicabilityData: applicability, sourceMode };
}

function vehiclePresentation(activeVehicle, hasVehicleQuery, hasEngineQuery = false) {
  return {
    activeVehicle,
    hasVehicleQuery,
    hasEngineQuery,
    selectedVehicle: hasEngineQuery
      ? String(activeVehicle.engineCode || '')
      : [activeVehicle.make, activeVehicle.model, activeVehicle.modification].filter(Boolean).join(' '),
    selectedVehicleMeta: hasEngineQuery
      ? ''
      : [activeVehicle.dates, activeVehicle.engineCode].filter(Boolean).join(' · '),
  };
}

export function readCatalogVehicle(defaultVehicle, params, { sourceMode = 'demo', applicability = {} } = {}) {
  const isEngineSearch = params.get('mode') === 'engine';
  if (sourceMode === 'api') {
    const engineCode = params.get('engine') || '';
    if (isEngineSearch && engineCode) {
      return vehiclePresentation({ ...defaultVehicle, make: '', model: '', modification: '', dates: '', engineCode, vehicleId: undefined }, false, true);
    }
    const id = params.get('vehicleId');
    if (!params.has('vehicleId') && !params.has('make') && !params.has('brand') && !params.has('model')) {
      return vehiclePresentation(defaultVehicle, false, false);
    }
    const vehicle = Object.values(applicability).find(rows => rows.some(row => row.vehicleId === id))
      ?.find(row => row.vehicleId === id);
    // Keep an invalid legacy URL from matching by its human-readable labels.
    return vehiclePresentation(vehicle ?? { ...defaultVehicle, vehicleId: undefined }, true, false);
  }

  const make = params.get('make') || params.get('brand') || '';
  const model = params.get('model') || '';
  const engineCode = params.get('engine') || '';
  if (isEngineSearch && engineCode) {
    return vehiclePresentation({ ...defaultVehicle, make: '', model: '', modification: '', dates: '', engineCode, vehicleId: undefined }, false, true);
  }
  const hasVehicleQuery = Boolean(make && model);
  const activeVehicle = hasVehicleQuery ? {
    ...defaultVehicle,
    make,
    model,
    modification: params.get('modification') || '',
    dates: params.get('dates') || defaultVehicle.dates,
    engineCode: params.get('engine') || defaultVehicle.engineCode,
    fuel: params.get('fuel') || defaultVehicle.fuel,
    powerHp: params.get('power') || defaultVehicle.powerHp,
  } : defaultVehicle;

  return vehiclePresentation(activeVehicle, hasVehicleQuery, false);
}
