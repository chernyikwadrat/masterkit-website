import { productGroups } from '../../config/product-groups.js';
import { BrowserCatalogContentRepository } from '../../infrastructure/repositories/browser/catalog-content-repository.js';
import { mountCatalogCms } from '../../presentation/pages/catalog/cms.js';

mountCatalogCms(new BrowserCatalogContentRepository(productGroups));
