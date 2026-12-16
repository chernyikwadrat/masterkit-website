/**
 * Domain data only: no DOM, formatting, network access or global variables.
 * Existing catalog field names and display strings are preserved deliberately.
 *
 * @typedef {Object} Product
 * @property {string} sku
 * @property {string} description
 * @property {string[]} specs
 * @property {Array<[string, string]>} properties
 * @property {string[]} fits Descriptive labels for summaries. API matching uses Applicability.vehicleId.
 * @property {string} [image]
 * @property {string} [localImage]
 * @property {string} [url]
 *
 * @typedef {Object} ProductGroup
 * @property {string} id
 * @property {string} name
 * @property {string} [sectionId] Existing display section for a backend category.
 * @property {Product[]} products Ordered as supplied by the source.
 *
 * @typedef {Object} CatalogSnapshot
 * @property {string} source Provenance of the dataset, not a request endpoint.
 * @property {import('./vehicles.js').VehicleSelection} vehicle
 * @property {string[]} brands
 * @property {ProductGroup[]} groups
 */
export {};
