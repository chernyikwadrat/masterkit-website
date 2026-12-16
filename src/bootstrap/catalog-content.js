import { productGroups } from '../config/product-groups.js';
import { BrowserCatalogContentRepository } from '../infrastructure/repositories/browser/catalog-content-repository.js';

// One integration point for the public tile catalog and its development editor.
// A future API implementation must provide the same list, save and reset methods.
export function createCatalogContentRepository() {
  return new BrowserCatalogContentRepository(productGroups);
}
