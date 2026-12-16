import { assertValidCatalogContent } from '../../../domain/rules/catalog-content-validation.js';

export const CATALOG_CONTENT_STORAGE_KEY = 'masterkit-catalog-content-v1';

const clone = value => structuredClone(value);

export class BrowserCatalogContentRepository {
  constructor(seed) {
    assertValidCatalogContent(seed);
    this.seed = clone(seed);
  }

  async list() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(CATALOG_CONTENT_STORAGE_KEY) || 'null');
      if (saved) return clone(assertValidCatalogContent(saved));
    } catch {
      window.localStorage.removeItem(CATALOG_CONTENT_STORAGE_KEY);
    }
    return clone(this.seed);
  }

  async save(value) {
    assertValidCatalogContent(value);
    window.localStorage.setItem(CATALOG_CONTENT_STORAGE_KEY, JSON.stringify(value));
    return clone(value);
  }

  async reset() {
    window.localStorage.removeItem(CATALOG_CONTENT_STORAGE_KEY);
    return clone(this.seed);
  }
}
