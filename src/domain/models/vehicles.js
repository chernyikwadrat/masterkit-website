/**
 * Text values stay lossless: dates, power, displacement and comma-separated
 * engine codes must not be parsed or reformatted during the migration.
 *
 * @typedef {Object} VehicleSelection
 * @property {string} [vehicleId] Stable modification ID. Required in HTTP responses.
 * @property {string} make
 * @property {string} model
 * @property {string} modification
 * @property {string} dates
 * @property {string} engineCode
 * @property {string} fuel
 * @property {string} powerHp
 *
 * @typedef {Object} Applicability
 * @property {string} [vehicleId] Same stable modification ID as VehicleSelection. Required in HTTP responses.
 * @property {string} make Legacy table column 0.
 * @property {string} model Legacy table column 1.
 * @property {string} modification Legacy table column 2.
 * @property {string} dates Legacy table column 3.
 * @property {string} engineCode Legacy table column 4.
 * @property {string} displacement Legacy table column 5.
 * @property {string} powerHp Legacy table column 6.
 * @property {string} fuel Legacy table column 7.
 * @property {string} [bodyStyle] Source label supplied by the backend.
 */
export {};
