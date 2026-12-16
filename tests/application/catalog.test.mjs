import test from 'node:test';
import assert from 'node:assert/strict';
import { createApplication } from '../../src/bootstrap/composition-root.js';
import { MockCatalogRepository } from '../../src/infrastructure/repositories/mock/catalog-repository.js';
import { createCatalogViewModel } from '../../src/presentation/view-models/catalog.js';
import { applicabilityFixture } from '../../src/infrastructure/fixtures/applicability.js';
import { selectCatalogSections } from '../../src/application/catalog/sections.js';

test('catalog source loads lazily and reads return isolated data', async () => {
  let calls = 0;
  const repository = new MockCatalogRepository(async () => { calls++; return { groups: [{ products: [{ sku: 'SKU', description: 'Original' }] }] }; });
  assert.equal(calls, 0);
  const first = await repository.getProduct('SKU');
  first.description = 'Changed';
  assert.equal((await repository.getProduct('SKU')).description, 'Original');
  assert.equal(calls, 1);
  assert.equal(await repository.getProduct('missing'), null);
});

test('named applicability fields round-trip every existing table cell without loss', async () => {
  const context = await createApplication().catalog.getContext();
  const { applicabilityData } = createCatalogViewModel(context);
  const sourceCells = Object.fromEntries(Object.entries(applicabilityData).map(([sku, rows]) => [sku,
    rows.map(({ make, model, modification, dates, engineCode, displacement, powerHp, fuel }) =>
      [make, model, modification, dates, engineCode, displacement, powerHp, fuel]),
  ]));
  assert.deepEqual(sourceCells, applicabilityFixture);
  assert.equal(Object.values(applicabilityData).flat().length, 9420);
});

test('catalog section assignment keeps all products and filters unknown vehicles honestly', async () => {
  const { catalog } = await createApplication().catalog.getContext();
  const result = selectCatalogSections(catalog, catalog.vehicle, false);
  assert.equal(result.totalProductCount, 31);
  assert.equal(result.availableSectionGroups.flatMap(section => section.products).length, 31);
  const empty = selectCatalogSections(catalog, { make: 'UNKNOWN', model: 'UNKNOWN' }, true);
  assert.equal(empty.totalProductCount, 0);
});

test('mock suggestions support part, machine, engine and empty results without network', async () => {
  const { search } = createApplication();
  assert.equal((await search.suggest({ query: '77AP', mode: 'part' }))[0].value, '77AP198');
  assert.ok((await search.suggest({ query: 'AUDI', mode: 'machine' })).length > 0);
  assert.equal((await search.suggest({ query: 'CM', mode: 'engine' }))[0].value, 'CMTA');
  assert.ok((await search.suggest({ query: 'A', mode: 'engine' })).length > 0);
  assert.deepEqual(await search.suggest({ query: 'UNMATCHED', mode: 'part' }), []);
  assert.deepEqual(await search.suggest({ query: '7', mode: 'part' }), []);
  const first = await search.suggest({ query: '77AP', mode: 'part' });
  first[0].value = 'changed';
  assert.equal((await search.suggest({ query: '77AP', mode: 'part' }))[0].value, '77AP198');
});

test('repository overrides replace catalog/search/form behavior in one composition root', async () => {
  const failure = new Error('transport failed');
  const app = createApplication({
    catalogRepository: { async getCatalog() { throw failure; }, async getProduct() { return null; } },
    applicabilityRepository: { async getIndex() { return {}; }, async listBySku() { return []; } },
    searchRepository: { async suggest() { return [{ value: 'FROM-API', mode: 'part' }]; } },
    formRepository: { async submit() { return { status: 'unavailable' }; } },
  });
  await assert.rejects(app.catalog.getContext(), error => error === failure);
  assert.equal((await app.search.suggest({ query: 'test', mode: 'part' }))[0].value, 'FROM-API');
  assert.deepEqual(await app.forms.submit({ kind: 'contact' }), { status: 'unavailable' });
});

test('search initialization builds its index from the same catalog and applicability read', async () => {
  let catalogReads = 0;
  let indexReads = 0;
  const { search } = createApplication({
    catalogRepository: {
      async getCatalog() {
        catalogReads++;
        return { groups: [{ products: [{ sku: '9001', description: 'Part' }] }] };
      },
      async getProduct() { return null; },
    },
    applicabilityRepository: {
      async getIndex() { indexReads++; return {}; },
      async listBySku() { return []; },
    },
  });
  const { context, model } = await search.prepare();
  assert.equal(model.localProductsBySku.get('9001'), context.catalog.groups[0].products[0]);
  assert.equal((await search.suggest({ query: '9001', mode: 'part' }))[0].value, '9001');
  assert.deepEqual([catalogReads, indexReads], [1, 1]);
});
