const validCardTypes = new Set(['square', 'vertical', 'horizontal', 'm-square', 'm-horizontal', 'm-wide', 'l', 'space']);
const idPattern = /^[a-z0-9][a-z0-9-]*$/;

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
    if (!Array.isArray(section.cards)) issues.push(issue(`${path}.cards`, 'Expected an array of cards'));
    section.cards?.forEach((card, cardIndex) => {
      if (!Array.isArray(card) || card.length < 2 || !String(card[0] || '').trim()) {
        issues.push(issue(`${path}.cards[${cardIndex}]`, 'Expected [name, type]'));
      } else if (!validCardTypes.has(card[1])) {
        issues.push(issue(`${path}.cards[${cardIndex}][1]`, `Unknown card type: ${card[1]}`));
      }
    });
    if (section.tables !== undefined && !Array.isArray(section.tables)) issues.push(issue(`${path}.tables`, 'Expected an array of table rows'));
  });

  return { valid: issues.length === 0, issues };
}

export function assertValidCatalogContent(value) {
  const result = validateCatalogContent(value);
  if (!result.valid) throw new Error(result.issues.map(item => `${item.path}: ${item.message}`).join('; '));
  return value;
}
