// Compatibility entry for the existing page URL.
import('./src/bootstrap/entries/about.js').catch(error => {
  console.error('MasterKit about initialization failed', error);
});
