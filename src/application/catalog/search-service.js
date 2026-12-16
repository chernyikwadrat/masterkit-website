export function createSearchService(repository, catalog, loadModel) {
  return Object.freeze({
    async prepare() {
      const context = await catalog.getContext();
      return { context, model: await loadModel(context) };
    },
    suggest: request => repository.suggest(request),
  });
}
