// Compatibility entry: retain existing HTML script URLs during the migration.
import('./src/bootstrap/entries/news.js').catch(error => {
  console.error('MasterKit news initialization failed', error);
});
