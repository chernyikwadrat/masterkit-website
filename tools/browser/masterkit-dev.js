/* Development entry; production build emits an inert compatibility script. */
(function () {
 if(window.__mkDevLayerInitialized===2)return;
 const script=document.createElement('script');
 script.src='masterkit-inspector.js';
 document.head.append(script);
})();
