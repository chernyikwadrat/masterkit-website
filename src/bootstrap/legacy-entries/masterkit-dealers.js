// Compatibility entry for the existing page URL.
import('./src/bootstrap/entries/dealers.js').catch(error => {
  console.error('MasterKit dealers initialization failed', error);
});
