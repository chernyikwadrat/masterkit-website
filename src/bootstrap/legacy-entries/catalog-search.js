const initialMode=new URLSearchParams(window.location.search).get('mode');
if(['part','machine','engine'].includes(initialMode)){
  document.querySelectorAll('[data-search-mode]').forEach(tag=>{
    const active=tag.dataset.searchMode===initialMode;
    tag.classList.toggle('is-active',active);
    tag.setAttribute('aria-selected',String(active));
    tag.tabIndex=active?0:-1;
  });
}
import('./src/bootstrap/entries/search.js').then(module=>module.startGroupSearch()).catch(error=>console.error('Masterkit search initialization failed',error));
