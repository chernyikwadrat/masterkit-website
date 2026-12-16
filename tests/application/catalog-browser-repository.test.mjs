import test from 'node:test';
import assert from 'node:assert/strict';
import { BrowserCatalogContentRepository, CATALOG_CONTENT_STORAGE_KEY } from '../../src/infrastructure/repositories/browser/catalog-content-repository.js';
import { productGroups } from '../../src/config/product-groups.js';

test('invalid saved catalog data is reported without deleting the original', async () => {
  const originalWindow = globalThis.window;
  const saved = new Map([[CATALOG_CONTENT_STORAGE_KEY, '{broken']]);
  globalThis.window = { localStorage: {
    getItem: key => saved.get(key) ?? null,
    removeItem: key => saved.delete(key),
  } };
  try {
    const repository = new BrowserCatalogContentRepository(productGroups);
    await assert.rejects(repository.list(), /Stored catalog data is invalid or unavailable/);
    assert.equal(saved.get(CATALOG_CONTENT_STORAGE_KEY), '{broken');
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});
