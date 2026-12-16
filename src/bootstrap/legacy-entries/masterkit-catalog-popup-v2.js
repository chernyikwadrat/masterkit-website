window.masterkitCatalogReady = import('./src/bootstrap/entries/parts-catalog.js')
  .then(module => module.startPartsCatalog())
  .then(() => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.body.classList.remove('parts-results-entering');
      resolve();
    }));
  }));
