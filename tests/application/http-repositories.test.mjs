import test from 'node:test';
import assert from 'node:assert/strict';
import { createHttpRepositories } from '../../src/infrastructure/repositories/http/repositories.js';
import { createApplication } from '../../src/bootstrap/composition-root.js';
import { selectCatalogSections } from '../../src/application/catalog/sections.js';
import { readCatalogVehicle } from '../../src/presentation/view-models/catalog.js';
import { readApiSettings } from '../../tools/build/api-settings.mjs';

const vehicle = {
  vehicleId: 'v/1:verified', make: 'Road Works', model: 'Twin', modification: '2.0',
  dates: '2021–', engineCode: 'G2', fuel: 'Бензин', powerHp: '150',
};
const alternate = { ...vehicle, vehicleId: 'v/2:verified' };
const part = { sku: '90AX01', description: 'Part 1', specs: [], properties: [], fits: ['Road Works Twin 2.0'] };
const other = { ...part, sku: '90AX02', description: 'Part 2' };
const snapshot = {
  catalog: {
    source: 'contract test', vehicle, brands: ['Road Works'],
    groups: [{ id: 'real-category', sectionId: 'brakes', name: 'Parts', products: [part, other] }],
  },
  applicability: {
    [part.sku]: [{ ...vehicle, displacement: '1997' }],
    [other.sku]: [{ ...alternate, displacement: '1997' }],
  },
};

test('vehicle URLs keep machine mode when they include an engine field', () => {
  const machineParams = new URLSearchParams({
    vehicleId: vehicle.vehicleId,
    make: vehicle.make,
    model: vehicle.model,
    modification: vehicle.modification,
    engine: vehicle.engineCode,
  });
  const machine = readCatalogVehicle(vehicle, machineParams, { sourceMode: 'api', applicability: snapshot.applicability });
  assert.equal(machine.hasVehicleQuery, true);
  assert.equal(machine.hasEngineQuery, false);
  assert.equal(machine.selectedVehicle, 'Road Works Twin 2.0');

  const engineParams = new URLSearchParams({ mode: 'engine', engine: vehicle.engineCode });
  const engine = readCatalogVehicle(vehicle, engineParams, { sourceMode: 'api', applicability: snapshot.applicability });
  assert.equal(engine.hasVehicleQuery, false);
  assert.equal(engine.hasEngineQuery, true);
  assert.equal(engine.selectedVehicle, vehicle.engineCode);
});

test('shared catalog snapshot preserves opaque IDs and prevents cross-fit for identical labels', async () => {
  const calls = [];
  const repositories = createHttpRepositories({ baseUrl: '/api/v1', features: ['catalog'] }, {
    fetchImpl: async (url, options) => {
      calls.push(url);
      assert.equal(options.method, 'GET');
      return Response.json(snapshot);
    },
  });
  const app = createApplication(repositories, { catalogSource: 'api' });
  const { context, model } = await app.search.prepare();
  assert.deepEqual(calls, ['/api/v1/catalog']);
  assert.deepEqual(model.machineBrands, ['ROAD WORKS']);
  assert.deepEqual(model.getMachineConfigurations('ROAD WORKS', 'Twin').map(item => item.vehicleId), [vehicle.vehicleId, alternate.vehicleId]);

  function select(id) {
    const params = new URLSearchParams({ vehicleId: id, make: 'fake-from-url', model: 'fake-from-url' });
    const selection = readCatalogVehicle(context.catalog.vehicle, params, context);
    return selectCatalogSections(context.catalog, selection.activeVehicle, selection.hasVehicleQuery, context)
      .availableSectionGroups.flatMap(section => section.products).map(product => product.sku);
  }

  assert.deepEqual(select(vehicle.vehicleId), [part.sku]);
  assert.deepEqual(select(alternate.vehicleId), [other.sku]);
  assert.deepEqual(select('road-works-twin-20'), []);
  assert.equal(await app.catalog.getProduct('UNKNOWN'), null);
  assert.deepEqual(await app.catalog.getApplicability('toString'), []);
  context.catalog.groups.length = 0;
  assert.equal((await app.catalog.getContext()).catalog.groups.length, 1);
  assert.deepEqual(calls, ['/api/v1/catalog']);
});

test('schema and HTTP errors stay distinct from empty responses, and a failed snapshot can be retried', async () => {
  let catalogReads = 0;
  const repositories = createHttpRepositories({ baseUrl: '/api', features: ['catalog', 'news'] }, {
    fetchImpl: async url => {
      if (url === '/api/catalog') {
        catalogReads++;
        return Response.json(catalogReads === 1 ? { catalog: { groups: [] } } : snapshot);
      }
      if (url === '/api/news') return new Response('Unavailable', { status: 503 });
      if (url.startsWith('/api/article')) return new Response('', { status: 404 });
      return Response.json([]);
    },
  });
  const app = createApplication(repositories, { catalogSource: 'api' });
  await assert.rejects(app.search.prepare(), { kind: 'invalid-response', operation: 'catalog.snapshot' });
  assert.equal((await app.search.prepare()).context.catalog.groups.length, 1);
  assert.equal(catalogReads, 2);
  assert.deepEqual(await app.search.suggest({ query: 'NONE', mode: 'part' }), []);
  assert.equal(await app.news.getArticle('not/here & now'), null);
  await assert.rejects(app.news.getListing(), { kind: 'http', status: 503 });
});

test('posting a form needs an explicit receipt and forwards just the provided submission', async () => {
  const submission = { kind: 'contact', fields: { name: 'Тест', message: 'A & B' } };
  let requests = 0;
  const { formRepository, newsRepository } = createHttpRepositories({ baseUrl: '/api', features: ['forms'] }, {
    fetchImpl: async (url, { method, body, headers }) => {
      requests++;
      assert.equal(url, '/api/forms');
      assert.equal(method, 'POST');
      assert.equal(headers['Content-Type'], 'application/json');
      assert.deepEqual(JSON.parse(body), submission);
      return Response.json(requests === 1 ? { ok: true } : { status: 'accepted' });
    },
  });
  assert.equal(newsRepository, undefined);
  await assert.rejects(formRepository.submit(submission), { kind: 'invalid-response' });
  assert.deepEqual(await formRepository.submit(submission), { status: 'accepted' });
});

test('suggestions encode opaque input and reject invalid types and image references', async () => {
  const query = 'AB + 00&mode=machine';
  let calls = 0;
  const { searchRepository } = createHttpRepositories({ baseUrl: '/api', features: ['catalog'] }, {
    fetchImpl: async path => {
      calls++;
      const url = new URL(path, 'https://site.test');
      assert.equal(url.searchParams.get('query'), query);
      assert.equal(url.searchParams.get('mode'), 'part');
      const valid = { mode: 'part', type: 'article', value: part.sku, sku: part.sku };
      return Response.json([calls === 1 ? { ...valid, image: 'javascript:example' } : valid]);
    },
  });
  await assert.rejects(searchRepository.suggest({ query, mode: 'part' }), { kind: 'invalid-response' });
  assert.equal((await searchRepository.suggest({ query, mode: 'part' }))[0].sku, part.sku);
});

test('engine suggestions use the motor-code contract from the API', async () => {
  let requested;
  const { searchRepository } = createHttpRepositories({ baseUrl: '/api', features: ['catalog'] }, {
    fetchImpl: async path => {
      requested = path;
      return Response.json([{ mode: 'engine', type: 'motorCode', value: 'A' }]);
    },
  });
  const result = await searchRepository.suggest({ query: 'A', mode: 'engine' });
  assert.equal(requested, '/api/suggestions?query=A&mode=engine');
  assert.deepEqual(result, [{ mode: 'engine', type: 'motorCode', value: 'A' }]);
});

test('public API configuration is explicit, feature-scoped and rejects credentials', () => {
  assert.equal(readApiSettings({}), null);
  assert.deepEqual(readApiSettings({
    MASTERKIT_API_BASE_URL: '/api/v1/', MASTERKIT_API_FEATURES: 'catalog, forms, forms',
  }), { baseUrl: '/api/v1', features: ['catalog', 'forms'] });
  assert.throws(() => readApiSettings({ MASTERKIT_API_BASE_URL: '/api' }), /Set both/);
  assert.throws(() => readApiSettings({
    MASTERKIT_API_BASE_URL: 'https://user:pass@gateway.example/api', MASTERKIT_API_FEATURES: 'forms',
  }), /credentials/);
});
