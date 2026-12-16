import { getSiteApplication } from '../site-application.js';
import { createCatalogViewModel } from '../../presentation/view-models/catalog.js';

export async function startPartsCatalog() {
  const { catalog } = getSiteApplication();
  const [{ mountPartsCatalog }, context] = await Promise.all([
    import('../../presentation/pages/catalog/parts-results.js'), catalog.getContext(),
  ]);
  mountPartsCatalog(createCatalogViewModel(context));
}

export async function startInlineCatalog() {
  const { catalog } = getSiteApplication();
  const [{ mountInlineCatalog }, context] = await Promise.all([
    import('../../presentation/pages/catalog/inline-results.js'), catalog.getContext(),
  ]);
  mountInlineCatalog(createCatalogViewModel(context));
}
