import test from 'node:test';
import assert from 'node:assert/strict';
import { productGroups } from '../../src/config/product-groups.js';
import { validateCatalogContent } from '../../src/domain/rules/catalog-content-validation.js';

test('catalog tile content keeps the existing fixture contract', () => {
  const result = validateCatalogContent(productGroups);
  assert.equal(result.valid, true, result.issues.map(item => `${item.path}: ${item.message}`).join('\n'));
});

test('catalog tile content rejects duplicate ids and unknown tile types', () => {
  const result = validateCatalogContent([
    { id: 'engine', title: 'Engine Parts', cards: [['Цепи ГРМ', 'vertical']] },
    { id: 'engine', title: 'Duplicate', cards: [['Карточка', 'unknown']] },
  ]);
  assert.equal(result.valid, false);
  assert.equal(result.issues.some(item => item.message === 'Duplicate section id'), true);
  assert.equal(result.issues.some(item => item.message.includes('Unknown card type')), true);
});
