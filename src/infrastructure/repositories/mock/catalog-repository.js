/** @implements {import('../../../domain/contracts/repositories.js').CatalogRepository} */
export class MockCatalogRepository {
  #load;
  #data;
  constructor(load = () => import('../../fixtures/catalog.js').then(module => module.catalogFixture)) { this.#load = load; }
  async getCatalog() {
    this.#data ??= this.#load();
    return structuredClone(await this.#data);
  }
  async getProduct(sku) {
    const catalog = await this.getCatalog();
    return catalog.groups.flatMap(group => group.products).find(product => product.sku === sku) ?? null;
  }
}
