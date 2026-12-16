const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => entities[character]);

function renderSuggestionRow(item, group, isFirst) {
  const value = escapeHtml(item.value);
  const title = escapeHtml(group.title);
  const image = escapeHtml(group.image || '');
  const attributes = `data-suggestion-value="${value}" data-suggestion-title="${title}" data-suggestion-image="${image}"`;

  const heading = isFirst
    ? `<span class="search-suggestion-thumb mk-search-suggestion__media${group.image ? '' : ' is-empty'}">`
      + (group.image ? `<img src="${image}" alt="">` : '')
      + `</span><span class="search-suggestion-title mk-search-suggestion__title">${title}</span>`
    : '<span class="search-suggestion-spacer" aria-hidden="true"></span><span class="search-suggestion-spacer" aria-hidden="true"></span>';

  return `<div class="search-suggestion-row mk-search-suggestion-row" ${attributes}>${heading}`
    + `<button class="search-suggestion-code mk-search-suggestion__code" type="button" ${attributes}>${escapeHtml(item.meta)}</button></div>`;
}

export function renderSuggestionResults(note, groups) {
  const rows = groups.map(group => {
    const items = group.items.map((item, index) => renderSuggestionRow(item, group, index === 0)).join('');
    return '<div class="search-suggestion-group mk-search-suggestion-group">'
      + `<div class="search-suggestion-rows mk-search-suggestion-list${group.items.length > 3 ? ' has-overflow' : ''}">${items}</div></div>`;
  }).join('');
  return `<p class="search-suggestions-note">${note}</p><div class="search-suggestion-list">${rows}</div>`;
}

export function bindSuggestionRequests({ input, getMode, suggest, setLoading, setItems, onError }) {
  let latestRequest = 0;
  let pending;
  const normalize = value => value.trim().toLocaleUpperCase('ru');

  function requestSuggestions(query) {
    const request = ++latestRequest;
    const normalizedQuery = normalize(query);
    const mode = getMode();
    pending?.abort();
    if (onError) {
      pending = new AbortController();
      onError(null);
    }
    if (normalizedQuery.length < (mode === 'engine' ? 1 : 3)) {
      setLoading(false);
      setItems([]);
      return;
    }
    setLoading(true);
    const options = pending ? { signal: pending.signal } : {};
    const isCurrent = () => request === latestRequest && normalize(input.value) === normalizedQuery && getMode() === mode;
    suggest({ query: normalizedQuery, mode, ...options }).then(items => {
      if (!isCurrent()) return;
      setLoading(false);
      setItems(items);
    }).catch(error => {
      if (request !== latestRequest || (onError && !isCurrent())) return;
      onError?.(error);
      setLoading(false);
      setItems([]);
      console.error('Masterkit search data could not be loaded', error);
    });
  }

  requestSuggestions.cancel = () => {
    latestRequest++;
    pending?.abort();
    pending = undefined;
    onError?.(null);
    setLoading(false);
    setItems([]);
  };
  return requestSuggestions;
}
