import('./src/infrastructure/repositories/browser/news-repository.js')
  .then(({ readNewsStoriesSnapshot }) => {
    window.masterkitNewsStoreReady = Promise.resolve(readNewsStoriesSnapshot());
  })
  .catch(error => {
    window.masterkitNewsStoreReady = Promise.reject(error);
    console.error('MasterKit news store initialization failed', error);
  });
