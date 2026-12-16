/** @implements {import('../../../domain/contracts/repositories.js').SearchRepository} */
export class MockSearchRepository {
  #loadModel;
  constructor(loadModel) { this.#loadModel = loadModel; }
  async suggest(request) {
    const model = await this.#loadModel();
    return structuredClone(model.suggest(request).map(item => ({ ...item, mode: request.mode })));
  }
}
