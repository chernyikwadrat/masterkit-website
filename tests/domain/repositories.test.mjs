import assert from 'node:assert/strict';
import test from 'node:test';
import { assertRepository } from '../../src/domain/contracts/repositories.js';

test('DI accepts a structural implementation without inheritance or global registration', () => {
  class NewsSource {
    async list() { return []; }
    async getById() { return null; }
  }
  const source = new NewsSource();
  assert.equal(assertRepository('NewsRepository', source), source);
});

test('DI rejects incomplete implementations before a page calls them', () => {
  assert.throws(
    () => assertRepository('CatalogRepository', { getCatalog() {} }),
    /CatalogRepository requires method getProduct\(\)/,
  );
  assert.throws(() => assertRepository('DealerRepository', null), TypeError);
  assert.throws(
    () => assertRepository('SearchRepository', { suggest: [] }),
    /SearchRepository requires method suggest\(\)/,
  );
});

test('checking a dependency never triggers data access', () => {
  const source = { listBySku() { throw new Error('must not execute'); }, getIndex() { throw new Error('must not execute'); } };
  assert.equal(assertRepository('ApplicabilityRepository', source), source);
});

test('unknown contracts fail even when their names are Object prototype properties', () => {
  for (const name of ['MissingRepository', 'constructor', 'toString', '__proto__']) {
    assert.throws(() => assertRepository(name, {}), /Unknown repository contract/);
  }
});
