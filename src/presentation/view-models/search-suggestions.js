/** Compute the completion shown inside both catalog search fields. */
export function getCatalogGhostMatch(value, { mode, apiCatalog, catalogValues, placeholderValues, model }) {
  const normalizedValue = value.toLocaleUpperCase('ru');
  const sourceValues = mode === 'engine'
    ? (apiCatalog ? catalogValues : model.getEngineSuggestionItems(value).map(item => String(item.value || '')))
    : apiCatalog || value.length >= 3 ? catalogValues : placeholderValues;
  if (!apiCatalog && normalizedValue === '77A2') return '77A2281';
  return sourceValues.find(example => {
    const normalizedExample = example.toLocaleUpperCase('ru');
    return value.length >= (mode === 'engine' ? 1 : 2)
      && normalizedExample.startsWith(normalizedValue) && example.length > value.length;
  }) || '';
}

export function prepareSuggestions(items, query, mode, model, partSuggestionRows) {
  const validItems = items.filter(item => item && item.value);
  const normalizedQuery = query.trim().toLocaleUpperCase('ru');
  const hasConcreteResult = validItems.some(item =>
    item.type !== 'groupPrefix' && String(item.value).toLocaleUpperCase('ru') !== normalizedQuery);
  const suggestions = validItems.filter(item => {
    const isGroupPrefix = item.type === 'groupPrefix' || model.isKnownCatalogPrefix(item.value);
    return !(hasConcreteResult && isGroupPrefix);
  }).map(item => {
    const value = String(item.value);
    const known = mode === 'part' ? partSuggestionRows.find(row => row.value === value) : null;
    const group = model.getSuggestionGroup(item) || known?.group || model.getCatalogGroupByPrefix(value);
    const description = String(item.description || item.article?.description || known?.description || '');
    const image = item.image || known?.image || model.getCatalogGroupImage(group);
    return { ...known, ...item, value, group, description, image };
  });

  return {
    items: suggestions,
    values: suggestions.map(item => item.value),
    count: suggestions.filter(item => item.type !== 'groupPrefix').length || suggestions.length,
  };
}

export function groupSuggestionRows(items, mode, getGroupTitle) {
  const groups = new Map();
  for (const item of items) {
    const value = String(item.value || '');
    const title = getGroupTitle(item);
    if (!groups.has(title)) groups.set(title, { title, image: item.image || '', items: [] });
    const meta = mode === 'part'
      ? String(item.sku || value)
      : item.type === 'motorCode'
        ? value
        : String(item.label || item.meta || item.model || value);
    groups.get(title).items.push({ value, meta });
  }
  return [...groups.values()];
}
