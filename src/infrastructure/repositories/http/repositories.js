import { createJsonClient } from './json-client.js';
import {
  decodeCatalog, decodeDealers, decodeFormReceipt, decodeNews, decodePartners, decodeStory, decodeSuggestions,
} from './decoders.js';

export function createHttpRepositories({ baseUrl, features }, transportOptions) {
  const request = createJsonClient(baseUrl, transportOptions);
  const repositories = {};

  if (features.includes('catalog')) {
    let snapshot;
    function loadSnapshot() {
      snapshot ??= request('catalog.snapshot', { path: 'catalog', decode: decodeCatalog }).catch(error => {
        snapshot = undefined;
        throw error;
      });
      return snapshot;
    }

    repositories.catalogRepository = {
      async getCatalog() { return structuredClone((await loadSnapshot()).catalog); },
      async getProduct(sku) {
        const { catalog } = await loadSnapshot();
        const product = catalog.groups.flatMap(group => group.products).find(item => item.sku === sku);
        return product ? structuredClone(product) : null;
      },
    };
    repositories.applicabilityRepository = {
      async getIndex() { return structuredClone((await loadSnapshot()).applicability); },
      async listBySku(sku) {
        const { applicability } = await loadSnapshot();
        return Object.hasOwn(applicability, sku) ? structuredClone(applicability[sku]) : [];
      },
    };
    repositories.searchRepository = {
      async suggest({ query, mode, signal }) {
        return request('catalog.suggestions', {
          path: 'suggestions', params: { query, mode }, signal, decode: value => decodeSuggestions(value, mode),
        });
      },
    };
  }
  if (features.includes('dealers')) {
    repositories.dealerRepository = {
      list: () => request('dealers.list', { path: 'dealers', decode: decodeDealers }),
      getPartners: () => request('dealers.partners', { path: 'partners', decode: decodePartners }),
    };
  }
  if (features.includes('news')) {
    repositories.newsRepository = {
      list: () => request('news.list', { path: 'news', decode: decodeNews }),
      getById: id => request('news.article', { path: 'article', params: { id }, allowNotFound: true, decode: decodeStory }),
    };
  }
  if (features.includes('forms')) {
    repositories.formRepository = {
      submit: submission => request('forms.submit', { path: 'forms', body: submission, decode: decodeFormReceipt }),
    };
  }
  return repositories;
}
