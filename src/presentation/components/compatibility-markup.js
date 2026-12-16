export function renderCompatibilityModel(value, escapeHtml) {
  return escapeHtml(value).replace(/(\([^)]*\))/g, '<span class="compat-model-code">$1</span>');
}

/** Shared markup for comma-separated engine codes. */
export function renderCompatibilityEngineCodes(value, escapeHtml) {
  return String(value ?? '')
    .split(',')
    .map(
      (code, index, codes) =>
        `<span class="compat-engine-code">${escapeHtml(code.trim())}${index < codes.length - 1 ? ', ' : ''}</span>`
    )
    .join('');
}
