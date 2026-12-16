import { dealerPartners } from '../../fixtures/dealer-partners.js';
import { createDemoDealers } from '../../fixtures/dealers.js';

/** @implements {import('../../../domain/contracts/repositories.js').DealerRepository} */
export class MockDealerRepository {
  #partners;
  #dealers;

  constructor({ partners = dealerPartners, dealers } = {}) {
    this.#partners = structuredClone(partners);
    this.#dealers = structuredClone(dealers ?? createDemoDealers(this.#partners));
  }

  async list() { return structuredClone(this.#dealers); }
  async getPartners() { return structuredClone(this.#partners); }
}
