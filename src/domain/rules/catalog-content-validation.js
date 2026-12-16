import { catalogCardKey } from './catalog-card-id.js';

const validCardTypes = new Set(['square', 'vertical', 'horizontal', 'm-square', 'm-horizontal', 'm-wide', 'l', 'space']);
const idPattern = /^[a-z0-9][a-z0-9-]*$/;
const cardIdPattern = /^[\p{L}\p{N}][\p{L}\p{N}-]*$/u;
const isCardId = key => cardIdPattern.test(key) && key === key.toLocaleLowerCase('ru');
const safeImagePattern = /^(?:https?:\/\/|\/|assets\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i;

const issue = (path, message) => ({ path, message });

export function validateCatalogContent(value) {
  const issues = [];
  if (!Array.isArray(value)) return { valid: false, issues: [issue('catalog', 'Expected an array of catalog sections')] };

  const ids = new Set();
  value.forEach((section, sectionIndex) => {
    const path = `catalog[${sectionIndex}]`;
    if (!section || typeof section !== 'object') {
      issues.push(issue(path, 'Expected an object'));
      return;
    }
    if (!idPattern.test(String(section.id || ''))) issues.push(issue(`${path}.id`, 'Expected a stable lowercase id'));
    if (ids.has(section.id)) issues.push(issue(`${path}.id`, 'Duplicate section id'));
    ids.add(section.id);
    if (!String(section.title || '').trim()) issues.push(issue(`${path}.title`, 'Title is required'));
    if (section.visible !== undefined && typeof section.visible !== 'boolean') issues.push(issue(`${path}.visible`, 'Expected a boolean'));
    const cards = Array.isArray(section.cards) ? section.cards : [];
    if (cards !== section.cards) issues.push(issue(`${path}.cards`, 'Expected an array of cards'));
    const cardIds = new Set();
    const cardNames = new Set();
    cards.forEach((card, cardIndex) => {
      if (!Array.isArray(card) || card.length < 2 || !String(card[0] || '').trim()) {
        issues.push(issue(`${path}.cards[${cardIndex}]`, 'Expected [name, type]'));
      } else if (!validCardTypes.has(card[1])) {
        issues.push(issue(`${path}.cards[${cardIndex}][1]`, `Unknown card type: ${card[1]}`));
      } else if (card[1] !== 'space') {
        const cardId = catalogCardKey(card);
        if (cardIds.has(cardId)) issues.push(issue(`${path}.cards[${cardIndex}]`, 'Duplicate card id'));
        if (cardNames.has(String(card[0]).trim())) issues.push(issue(`${path}.cards[${cardIndex}]`, 'Duplicate card name'));
        cardIds.add(cardId);
        cardNames.add(String(card[0]).trim());
        if (card[2] !== undefined && (typeof card[2] !== 'string' || !isCardId(card[2]))) issues.push(issue(`${path}.cards[${cardIndex}][2]`, 'Expected a stable lowercase card id'));
      }
    });
    if (section.tables !== undefined && !Array.isArray(section.tables)) issues.push(issue(`${path}.tables`, 'Expected an array of table rows'));
    if (section.cardMeta !== undefined && (!section.cardMeta || typeof section.cardMeta !== 'object' || Array.isArray(section.cardMeta))) issues.push(issue(`${path}.cardMeta`, 'Expected an object keyed by stable card ids'));
    Object.entries(section.cardMeta || {}).forEach(([cardId, meta]) => {
      if (!isCardId(cardId)) issues.push(issue(`${path}.cardMeta.${cardId}`, 'Expected a stable lowercase card id'));
      if (!meta || typeof meta !== 'object' || Array.isArray(meta)) issues.push(issue(`${path}.cardMeta.${cardId}`, 'Expected an object'));
      if (meta?.image && !safeImagePattern.test(String(meta.image))) issues.push(issue(`${path}.cardMeta.${cardId}.image`, 'Expected a safe image URL or local asset path'));
    });
  });

  return { valid: issues.length === 0, issues };
}

export function assertValidCatalogContent(value) {
  const result = validateCatalogContent(value);
  if (!result.valid) throw new Error(result.issues.map(item => `${item.path}: ${item.message}`).join('; '));
  return value;
}
