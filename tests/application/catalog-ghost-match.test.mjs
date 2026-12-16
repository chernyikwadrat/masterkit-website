import test from 'node:test';
import assert from 'node:assert/strict';
import { getCatalogGhostMatch } from '../../src/presentation/view-models/search-suggestions.js';

test('search completion uses the active data source and mode', () => {
  const model = { getEngineSuggestionItems: () => [{ value: 'ABT' }] };
  const options = { mode: 'part', apiCatalog: false, catalogValues: ['XYZ123'], placeholderValues: ['AB123'], model };
  assert.equal(getCatalogGhostMatch('a', options), '');
  assert.equal(getCatalogGhostMatch('ab', options), 'AB123');
  assert.equal(getCatalogGhostMatch('77a2', options), '77A2281');
  assert.equal(getCatalogGhostMatch('xy', { ...options, apiCatalog: true }), 'XYZ123');
  assert.equal(getCatalogGhostMatch('a', { ...options, mode: 'engine' }), 'ABT');
  assert.equal(getCatalogGhostMatch('a', { ...options, mode: 'engine', apiCatalog: true }), '');
});
