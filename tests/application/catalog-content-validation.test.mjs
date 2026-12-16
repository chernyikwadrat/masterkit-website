import test from 'node:test';
import assert from 'node:assert/strict';
import { productGroups } from '../../src/config/product-groups.js';
import { validateCatalogContent } from '../../src/domain/rules/catalog-content-validation.js';
import { arrangeManagedCatalogCards } from '../../src/domain/rules/catalog-layout-pattern.js';
import { catalogCardId, catalogCardKey } from '../../src/domain/rules/catalog-card-id.js';

test('catalog tile content keeps the existing fixture contract', () => {
  const result = validateCatalogContent(productGroups);
  assert.equal(result.valid, true, result.issues.map(item => `${item.path}: ${item.message}`).join('\n'));
});

test('catalog editor can save metadata for existing and new cards with Cyrillic names', () => {
  const existing = ['Цепи ГРМ', 'l'];
  const added = ['Новая карточка', 'vertical', catalogCardId('Новая карточка')];
  const section = {
    id: 'engine', title: 'Engine Parts', cards: [existing, added],
    cardMeta: {
      [catalogCardKey(existing)]: { name: 'Цепи ГРМ', description: 'Описание' },
      [catalogCardKey(added)]: { image: 'assets/catalog/new.png' },
    },
  };
  assert.deepEqual(validateCatalogContent([section]), { valid: true, issues: [] });
  assert.equal(validateCatalogContent([{ ...section, cards: {} }]).valid, false);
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

test('catalog content rejects duplicate cards and unsafe image overrides', () => {
  const result = validateCatalogContent([{ id: 'engine', title: 'Engine Parts', cards: [['Chain', 'vertical'], ['Chain', 'vertical']], cardMeta: { 'card-chain': { image: 'javascript:alert(1)' } } }]);
  assert.equal(result.valid, false);
  assert.equal(result.issues.some(item => item.message === 'Duplicate card id'), true);
  assert.equal(result.issues.some(item => item.path.endsWith('.image')), true);
});

test('managed catalog layout keeps the one-to-five card contract', () => {
  const cards = count => Array.from({ length: count }, (_, index) => [`Card ${index + 1}`, 'vertical']);
  assert.deepEqual(arrangeManagedCatalogCards(cards(1)).map(item => [item.card[1], item.column, item.row, item.span]), [['l', 1, 1, 4]]);
  assert.deepEqual(arrangeManagedCatalogCards(cards(3)).map(item => [item.card[1], item.column, item.row, item.span]), [['vertical', 1, 1, 1], ['m-horizontal', 2, 1, 2], ['l', 5, 1, 4]]);
  assert.equal(arrangeManagedCatalogCards(cards(5)).filter(item => item.card[1] === 'l').length, 1);
});

test('managed catalog layout uses L+2M, 4M, 2M+L for more than five cards', () => {
  const cards = count => Array.from({ length: count }, (_, index) => [`Card ${index + 1}`, 'vertical']);
  const rows = arrangeManagedCatalogCards(cards(14)).reduce((result, item) => {
    (result[item.row] ||= []).push(item.card[1]);
    return result;
  }, {});
  assert.deepEqual(Object.values(rows), [
    ['l', 'm-horizontal', 'm-horizontal'],
    ['m-horizontal', 'm-horizontal', 'm-horizontal', 'm-horizontal'],
    ['m-horizontal', 'm-horizontal', 'l'],
    ['m-horizontal', 'm-horizontal', 'm-horizontal', 'm-horizontal']
  ]);
  assert.equal(arrangeManagedCatalogCards(cards(14)).some(item => item.column === 1 || item.column + item.span - 1 === 8), true);
});
