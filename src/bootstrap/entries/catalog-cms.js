import { createCatalogContentRepository } from '../catalog-content.js';
import { mountCatalogCms } from '../../presentation/pages/catalog/cms.js';

mountCatalogCms(createCatalogContentRepository());
