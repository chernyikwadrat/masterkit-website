import { mountCatalogGroups } from '../../presentation/pages/catalog/groups.js';
import * as config from '../../config/catalog-layout.js';
import { development } from '../../config/runtime.js';
import { createCatalogContentRepository } from '../catalog-content.js';

const catalogContentRepository = createCatalogContentRepository();
mountCatalogGroups({ productGroups: await catalogContentRepository.list({ fallbackToSeed: true }), config, development });
if (development) await import('/catalog-dev-mode.js');
