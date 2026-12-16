import { mountCatalogGroups } from '../../presentation/pages/catalog/groups.js';
import { productGroups } from '../../config/product-groups.js';
import * as config from '../../config/catalog-layout.js';
import { development } from '../../config/runtime.js';

mountCatalogGroups({ productGroups, config, development });
if (development) await import('/catalog-dev-mode.js');
