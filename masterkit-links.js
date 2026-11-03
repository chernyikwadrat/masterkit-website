(function(){
  const routes={home:'masterkit-home.html',about:'masterkit-about.html',catalog:'catalog-groups.third.html',dealers:'masterkit-dealers.html',warranty:'masterkit-warranty.html',search:'catalog-search.html'};
  const style=document.createElement('link'); style.rel='stylesheet'; style.href='masterkit-menu.css'; document.head.appendChild(style);
  const typography=document.createElement('link'); typography.rel='stylesheet'; typography.href='masterkit-typography.css'; document.head.appendChild(typography);
  document.querySelectorAll('.mk-logo,.brand-mark,.brand').forEach(link=>link.setAttribute('href',routes.home));
  document.querySelectorAll('.mk-search,.site-search').forEach(link=>link.setAttribute('href',routes.search));
  const menu=document.createElement('div');
  menu.className='mk-mega-menu';
  menu.setAttribute('role','dialog');
  menu.setAttribute('aria-label','Раскрытое меню');
  const note='Продукция выпускается на 47 заводах с применением современных технологий и проходит строгий контроль качества на каждом этапе производства';
  const foot='<div class="mk-menu-footer"><div class="mk-menu-foot-links"><a href="masterkit-news.html">Новости и акции</a><a href="masterkit-warranty.html#documents">Документы</a></div><div class="mk-menu-contact"><a href="tel:+78005050519">+7 (800) 505 08 19</a><br><a href="mailto:info@masterkit.it">info@masterkit.it</a></div></div>';
  const productNames=['Body & Interior Parts','Braking Parts','Cooling System','Electro','Steering System','Suspension Parts'];
  const productImg='assets/figma/home/raw_image_8.png';
  const menus={
    warranty:{links:[['Сроки гарантии','masterkit-warranty.html#terms'],['Гарантийный случай','masterkit-warranty.html#case'],['Как подать обращение','masterkit-warranty.html#appeal'],['Документы','masterkit-warranty.html#documents'],['FAQ','masterkit-warranty.html#faq']]},
    dealers:{links:[['Точки продаж на карте','masterkit-dealers.html'],['Дистрибьюторы и партнеры','masterkit-dealers.html#list'],['Маркетплейсы','masterkit-dealers.html#marketplaces']]},
    about:{links:[['О бренде','masterkit-about.html#about-brand'],['Философия','masterkit-about.html#philosophy'],['Качество','masterkit-about.html#quality'],['Партнеры','masterkit-about.html#partners'],['Контакты','masterkit-about.html#contact']]}
  };
  function renderMenu(type){
    const data=menus[type];
    if(type==='catalog'){
      menu.innerHTML='<div class="mk-menu-main"><div class="mk-menu-note">'+note+'</div><div class="mk-menu-products">'+productNames.map((name)=>'<a class="mk-menu-product" href="'+routes.catalog+'"><img src="'+productImg+'" alt=""><span>'+name+'</span></a>').join('')+'</div></div>'+foot;
    }else{
      menu.innerHTML='<div class="mk-menu-main"><div class="mk-menu-note">'+note+'</div><div class="mk-menu-links">'+data.links.map(([label,href])=>'<a href="'+href+'">'+label+'</a>').join('')+'</div></div>'+foot;
    }
  }
  document.body.appendChild(menu);
  let activeType='';
  function closeMenu(){menu.classList.remove('is-open'); document.querySelectorAll('[data-menu]').forEach(a=>a.setAttribute('aria-expanded','false')); activeType='';}
  document.querySelectorAll('.mk-nav a,.main-nav a').forEach(link=>{
    const label=(link.textContent||'').trim();
    if(label.includes('О компании')) link.setAttribute('href',routes.about);
    else if(label.includes('Продукция')) link.setAttribute('href',routes.catalog);
    else if(label.includes('Где купить')) link.setAttribute('href',routes.dealers);
    else if(label.includes('Гарантия')) link.setAttribute('href',routes.warranty);
    const type=label.includes('О компании')?'about':label.includes('Продукция')?'catalog':label.includes('Где купить')?'dealers':label.includes('Гарантия')?'warranty':'';
    if(type){
      link.dataset.menu=type; link.setAttribute('aria-expanded','false');
      link.addEventListener('click',function(event){event.preventDefault(); if(activeType===type&&menu.classList.contains('is-open')){closeMenu();return;} renderMenu(type); menu.classList.add('is-open'); activeType=type; link.setAttribute('aria-expanded','true');});
    }
  });
  document.addEventListener('click',function(event){if(menu.classList.contains('is-open')&&!menu.contains(event.target)&&!event.target.closest('[data-menu]')) closeMenu();});
  menu.addEventListener('click',function(event){const a=event.target.closest('a'); if(a&&!a.closest('[data-menu]')) closeMenu();});
})();
