import { getSiteApplication } from '../site-application.js';
import { createCatalogViewModel } from '../../presentation/view-models/catalog.js';
import { searchConfig } from '../../config/search.js';

async function prepare() {
  const { search } = getSiteApplication();
  const { context, model } = await search.prepare();
  return { ...createCatalogViewModel(context), model, searchService: search, config: searchConfig };
}

export async function startSearch() {
  const [{ mountSearch }, dependencies] = await Promise.all([
    import('../../presentation/pages/catalog/search.js'), prepare(),
  ]);
  mountSearch(dependencies);
}

export async function startGroupSearch() {
  const [{ mountGroupSearch }, dependencies] = await Promise.all([
    import('../../presentation/pages/catalog/group-search.js'), prepare(),
  ]);
  mountGroupSearch(dependencies);
}
