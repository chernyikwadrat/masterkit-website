import('./src/bootstrap/entries/search.js').then(module=>module.startSearch()).catch(error=>console.error('Masterkit search initialization failed',error));
