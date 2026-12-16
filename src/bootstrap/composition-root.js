import { assertRepository } from '../domain/contracts/repositories.js';
import { BrowserNewsRepository } from '../infrastructure/repositories/browser/news-repository.js';
import { createNewsService } from '../application/news/news-service.js';
import { newsSelection } from '../config/news.js';
import { MockDealerRepository } from '../infrastructure/repositories/mock/dealer-repository.js';
import { createDealerService } from '../application/dealers/dealer-service.js';
import { MockCatalogRepository } from '../infrastructure/repositories/mock/catalog-repository.js';
import { MockApplicabilityRepository } from '../infrastructure/repositories/mock/applicability-repository.js';
import { createCatalogService } from '../application/catalog/catalog-service.js';
import { createSearchModel } from '../domain/rules/search.js';
import { MockSearchRepository } from '../infrastructure/repositories/mock/search-repository.js';
import { createSearchService } from '../application/catalog/search-service.js';
import { searchConfig } from '../config/search.js';
import { MockFormRepository } from '../infrastructure/repositories/mock/form-repository.js';
import { createFormService } from '../application/forms/form-service.js';

/**
 * The only production wiring point. Future repository implementations are
 * selected here; page controllers and application services remain unchanged.
 * Overrides allow integration/contract tests without a DI framework.
 *
 * @param {{newsRepository?: import('../domain/contracts/repositories.js').NewsRepository,
 * dealerRepository?: import('../domain/contracts/repositories.js').DealerRepository,
 * catalogRepository?: import('../domain/contracts/repositories.js').CatalogRepository,
 * applicabilityRepository?: import('../domain/contracts/repositories.js').ApplicabilityRepository,
 * searchRepository?: import('../domain/contracts/repositories.js').SearchRepository,
 * formRepository?: import('../domain/contracts/repositories.js').FormRepository}} [overrides]
 * @param {{catalogSource?: 'demo'|'api'}} [options]
 */
export function createApplication({ newsRepository, dealerRepository, catalogRepository, applicabilityRepository, searchRepository, formRepository } = {}, { catalogSource = 'demo' } = {}) {
  if (catalogSource === 'api' && (!catalogRepository || !applicabilityRepository || !searchRepository)) {
    throw new TypeError('The API catalog requires catalog, applicability and search repositories together.');
  }
  let news;
  let dealers;
  let catalog;
  let search;
  let model;
  let forms;
  const getCatalog = () => catalog ??= createCatalogService(
    assertRepository('CatalogRepository', catalogRepository ?? new MockCatalogRepository()),
    assertRepository('ApplicabilityRepository', applicabilityRepository ?? new MockApplicabilityRepository()),
    catalogSource,
  );
  const loadModel = context => model ??= (context ? Promise.resolve(context) : getCatalog().getContext())
    .then(({ catalog, applicability }) => createSearchModel(catalog, applicability, searchConfig, { demo: catalogSource === 'demo' }))
    .catch(error => {
      model = undefined;
      throw error;
    });
  return Object.freeze({
    get news() {
      return news ??= createNewsService(assertRepository('NewsRepository', newsRepository ?? new BrowserNewsRepository()), newsSelection);
    },
    get dealers() {
      return dealers ??= createDealerService(assertRepository('DealerRepository', dealerRepository ?? new MockDealerRepository()));
    },
    get catalog() {
      return getCatalog();
    },
    get search() {
      return search ??= createSearchService(
        assertRepository('SearchRepository', searchRepository ?? new MockSearchRepository(loadModel)),
        getCatalog(),
        loadModel,
      );
    },
    get forms() {
      return forms ??= createFormService(assertRepository('FormRepository', formRepository ?? new MockFormRepository()));
    },
  });
}
