/* Loads the shared inspector on pages that do not use masterkit-header.js. */
(function () {
  if (window.__mkDevLayerInitialized === 2) return;
  const script = document.createElement('script');
  script.src = 'masterkit-header.js?v=dev-layer-2';
  document.head.append(script);
})();
