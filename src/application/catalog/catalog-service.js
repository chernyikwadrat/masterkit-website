/** Data access boundary shared by the catalog and both search size variants. */
export function createCatalogService(catalogRepository, applicabilityRepository, sourceMode = 'demo') {
  return Object.freeze({
    async getContext() {
      const [catalog, applicability] = await Promise.all([
        catalogRepository.getCatalog(), applicabilityRepository.getIndex(),
      ]);
      return { catalog, applicability, sourceMode };
    },
    getProduct: sku => catalogRepository.getProduct(sku),
    getApplicability: sku => applicabilityRepository.listBySku(sku),
  });
}
