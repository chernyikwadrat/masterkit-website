import { mountCatalogGroups } from '../../presentation/pages/catalog/groups.js';
import { productGroups } from '../../config/product-groups.js';
import * as config from '../../config/catalog-layout.js';
import { development } from '../../config/runtime.js';
import { BrowserCatalogContentRepository } from '../../infrastructure/repositories/browser/catalog-content-repository.js';

const catalogContentRepository = new BrowserCatalogContentRepository(productGroups);
mountCatalogGroups({ productGroups: await catalogContentRepository.list(), config, development });
if (development) await import('/catalog-dev-mode.js');
