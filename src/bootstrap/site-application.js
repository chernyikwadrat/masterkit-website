import { apiConfig } from '../config/api.js';
import { createHttpRepositories } from '../infrastructure/repositories/http/repositories.js';
import { createApplication } from './composition-root.js';

// All entry points on one document share the selected source and its snapshot.
let application;
export function getSiteApplication() {
  if (!application) {
    const repositories = apiConfig ? createHttpRepositories(apiConfig) : {};
    application = createApplication(repositories, { catalogSource: apiConfig?.features.includes('catalog') ? 'api' : 'demo' });
  }
  return application;
}
