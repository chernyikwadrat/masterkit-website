import { mapApplicabilityIndex } from '../../mappers/applicability.js';

/** @implements {import('../../../domain/contracts/repositories.js').ApplicabilityRepository} */
export class MockApplicabilityRepository {
  #load;
  #data;
  constructor(load = () => import('../../fixtures/applicability.js').then(module => module.applicabilityFixture)) { this.#load = load; }
  async getIndex() {
    this.#data ??= this.#load().then(mapApplicabilityIndex);
    return structuredClone(await this.#data);
  }
  async listBySku(sku) { return (await this.getIndex())[sku] ?? []; }
}
