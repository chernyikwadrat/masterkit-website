const compoundModels = ['GRAND SCENIC', 'GRAND VITARA', 'NEW BEETLE', 'SPACE STAR', 'SUPER 5', 'A 112', 'TYPE 3'];

function modelName(modification) {
  return compoundModels.find(name => modification === name || modification.startsWith(`${name} `))
    || modification.match(/^[^\s(]+/)?.[0]
    || modification;
}

export function createFitModelIndex(brands) {
  const brandPrefixes = [...brands].sort((a, b) => b.length - a.length);
  const modelCache = new WeakMap();

  return function modelsForProduct(product) {
    if (modelCache.has(product)) return modelCache.get(product);
    const modelsByBrand = new Map();
    for (const fit of product.fits) {
      const brand = brandPrefixes.find(name => fit.startsWith(`${name} `)) || fit.split(' ')[0];
      const model = modelName(fit.slice(brand.length).trim());
      if (!modelsByBrand.has(brand)) modelsByBrand.set(brand, new Set());
      modelsByBrand.get(brand).add(model);
    }
    modelCache.set(product, modelsByBrand);
    return modelsByBrand;
  };
}
