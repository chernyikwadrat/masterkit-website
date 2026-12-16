/**
 * @typedef {Object} Dealer
 * @property {string} id
 * @property {string} name
 * @property {string} city
 * @property {string} region
 * @property {string} address
 * @property {string} website Existing host value; URL formatting belongs to UI.
 * @property {'Оптовые'|'Розничные'} type Existing dataset values.
 * @property {[number, number]} coordinates Latitude, longitude (existing order).
 * @property {string} source Provenance, including "demo" for generated records.
 *
 * @typedef {Object} DealerNetwork
 * @property {string} name
 * @property {string} website
 * @property {'Оптовые'|'Розничные'} type
 *
 * @typedef {Object} DealerPartners
 * @property {{email: string, phone: string, phoneLabel: string}} contacts
 * @property {DealerNetwork[]} networks
 * @property {string[]} marketplaces
 * @property {{name: string, url: string}[]} [marketplaceLinks] Optional verified marketplace destinations.
 */
export {};
