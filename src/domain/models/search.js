/**
 * @typedef {'part'|'machine'|'engine'} SearchMode
 *
 * @typedef {Object} SearchRequest
 * @property {string} query
 * @property {SearchMode} mode
 * @property {AbortSignal} [signal] Optional cancellation of an outdated query.
 *
 * Suggestions retain source identifiers as opaque strings. A label must never
 * be used to manufacture a vehicle identifier or claim verified applicability.
 * API-specific types (e.g. "car" or "motorCode") are mapped by infrastructure.
 *
 * @typedef {Object} SearchSuggestion
 * @property {string} value
 * @property {SearchMode} mode
 * @property {'article'|'groupPrefix'|'car'|'motorCode'} [type]
 * @property {string} [id] Only when the source provides a stable identifier.
 * @property {string} [sku]
 * @property {string} [description]
 * @property {string} [group]
 * @property {string} [image]
 * @property {string} [label]
 * @property {string} [meta]
 */
export {};
