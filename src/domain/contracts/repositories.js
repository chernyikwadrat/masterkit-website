/**
 * Structural repository interfaces for plain JavaScript (JSDoc).
 * Infrastructure implements these shapes; application consumes them.
 *
 * All operations return Promises, including mock implementations.
 * Empty collections resolve to []; missing single records resolve to null.
 * Transport/decoding failures reject; they must not masquerade as empty data.
 * Preserve source ordering and return data the caller can own without mutating
 * shared fixtures. Never return HTML, DOM nodes or API-specific response objects.
 *
 * @typedef {Object} CatalogRepository
 * @property {() => Promise<import('../models/catalog.js').CatalogSnapshot>} getCatalog
 * @property {(sku: string) => Promise<import('../models/catalog.js').Product|null>} getProduct
 *
 * @typedef {Object} ApplicabilityRepository
 * @property {(sku: string) => Promise<import('../models/vehicles.js').Applicability[]>} listBySku
 * @property {() => Promise<Record<string, import('../models/vehicles.js').Applicability[]>>} getIndex
 *
 * @typedef {Object} DealerRepository
 * @property {() => Promise<import('../models/dealers.js').Dealer[]>} list
 * @property {() => Promise<import('../models/dealers.js').DealerPartners>} getPartners
 *
 * @typedef {Object} NewsRepository
 * @property {() => Promise<import('../models/news.js').NewsStory[]>} list
 * @property {(id: string) => Promise<import('../models/news.js').NewsStory|null>} getById
 *
 * @typedef {Object} SearchRepository
 * @property {(request: import('../models/search.js').SearchRequest) => Promise<import('../models/search.js').SearchSuggestion[]>} suggest
 *
 * @typedef {Object} FormRepository
 * @property {(submission: {kind: 'newsletter'|'contact', fields: Record<string, string>}) => Promise<{status: 'accepted'|'unavailable'}>} submit
 */

/** Required operations, also used to fail early at the composition boundary. */
const methods = Object.freeze({
  CatalogRepository: Object.freeze(['getCatalog', 'getProduct']),
  ApplicabilityRepository: Object.freeze(['listBySku', 'getIndex']),
  DealerRepository: Object.freeze(['list', 'getPartners']),
  NewsRepository: Object.freeze(['list', 'getById']),
  SearchRepository: Object.freeze(['suggest']),
  FormRepository: Object.freeze(['submit']),
});

/**
 * Check structural compatibility without calling a repository or reading data.
 * This does not validate Promise results; contract tests must cover those.
 *
 * @template T
 * @param {keyof typeof methods} contract
 * @param {T} repository
 * @returns {T}
 */
export function assertRepository(contract, repository) {
  if (!Object.hasOwn(methods, contract)) {
    throw new TypeError(`Unknown repository contract: ${contract}`);
  }
  for (const method of methods[contract]) {
    if (repository == null || typeof repository[method] !== 'function') {
      throw new TypeError(`${contract} requires method ${method}()`);
    }
  }
  return repository;
}
