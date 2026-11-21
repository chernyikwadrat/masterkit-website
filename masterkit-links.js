(function () {
  const routes = {
    home: 'masterkit-home.html',
    about: 'masterkit-about.html',
    catalog: 'catalog-groups.third.html',
    dealers: 'masterkit-dealers.html',
    warranty: 'masterkit-warranty.html',
    search: 'catalog-search.html'
  };
  const menuStyle = document.createElement('link');
  menuStyle.rel = 'stylesheet';
  menuStyle.href = 'masterkit-menu.css';
  document.head.append(menuStyle);
  const desktopQuery = window.matchMedia('(min-width: 1024px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.mk-logo, .brand-mark, .brand').forEach(link => link.setAttribute('href', routes.home));
  document.querySelectorAll('.mk-search, .site-search').forEach(link => link.setAttribute('href', routes.search));

  const note = 'Продукция выпускается на 47 заводах с применением современных технологий и проходит строгий контроль качества на каждом этапе производства';
  const menus = {
    about: { links: [['О бренде', 'masterkit-about.html#about-brand'], ['Философия', 'masterkit-about.html#philosophy'], ['Качество', 'masterkit-about.html#quality'], ['Партнеры', 'masterkit-about.html#partners'], ['Контакты', 'masterkit-about.html#contact']] },
    dealers: { links: [['Точки продаж на карте', 'masterkit-dealers.html'], ['Дистрибьюторы и партнеры', 'masterkit-dealers.html#list'], ['Маркетплейсы', 'masterkit-dealers.html#marketplaces']] },
    warranty: { links: [['Сроки гарантии', 'masterkit-warranty.html#terms'], ['Гарантийный случай', 'masterkit-warranty.html#case'], ['Как подать обращение', 'masterkit-warranty.html#appeal'], ['Документы', 'masterkit-warranty.html#documents'], ['FAQ', 'masterkit-warranty.html#faq']] }
  };
  const productGroups = [
    ['Новинки', '#novelties', 'assets/catalog/generated-alternator.png'],
    ['Body & Interior Parts', '#body-interior', 'assets/catalog/generated-wiper.png'],
    ['Braking Parts', '#braking', 'assets/catalog/generated-disc.png'],
    ['Cooling System', '#cooling', 'assets/catalog/generated-water-pump.png'],
    ['Electro', '#electro', 'assets/catalog/generated-starter.png'],
    ['Engine Parts', '#engine', 'assets/catalog/generated-timing-belt-kit.png'],
    ['Steering System', '#steering', 'assets/catalog/product-05.png'],
    ['Suspension & Transmission Parts', '#suspension', 'assets/catalog/generated-cv-hub.png']
  ];
  const footer = '<div class="mk-menu-footer"><div class="mk-menu-foot-links"><a href="masterkit-news.html">Новости и акции</a><a href="masterkit-warranty.html#documents">Документы</a></div><div class="mk-menu-contact"><a href="tel:+78005050519">+7 (800) 505 08 19</a><br><a href="mailto:info@masterkit.it">info@masterkit.it</a></div></div>';
  const navLinks = [...document.querySelectorAll('.mk-nav a, .main-nav a')];
  const navContainers = [...new Set(navLinks.map(link => link.closest('.mk-nav, .main-nav')).filter(Boolean))];
  const menu = document.createElement('section');
  menu.className = 'mk-mega-menu';
  menu.hidden = true;
  menu.setAttribute('aria-label', 'Разделы сайта');
  menu.setAttribute('aria-hidden', 'true');
  navLinks[0]?.closest('.mk-topbar')?.append(menu);
  if (!menu.isConnected) document.body.append(menu);
  const menuTypes = new Map();
  const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;
  const rootStyles = getComputedStyle(document.documentElement);
  const duration = token => Math.round(parseFloat(rootStyles.getPropertyValue(token)) * 1000);
  const openDelay = duration('--mk-header-menu-open-delay');
  const closeDelay = duration('--mk-header-menu-close-delay');
  let activeType = '';
  let openTimer = 0;
  let closeTimer = 0;

  const typeForLabel = label => {
    if (label.includes('О компании')) return 'about';
    if (label.includes('Продукция')) return 'catalog';
    if (label.includes('Где купить')) return 'dealers';
    if (label.includes('Гарантия')) return 'warranty';
    return '';
  };
  const routeForType = type => ({ about: routes.about, catalog: routes.catalog, dealers: routes.dealers, warranty: routes.warranty })[type];

  const moveNavIndicator = link => {
    const nav = link?.closest?.('.mk-nav, .main-nav');
    if (!nav) return;
    const navRect = nav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    nav.style.setProperty('--mk-nav-hover-x', `${linkRect.left - navRect.left}px`);
    nav.style.setProperty('--mk-nav-hover-width', `${linkRect.width}px`);
    nav.classList.add('has-hover-indicator');
  };
  const clearNavIndicator = nav => nav?.classList.remove('has-hover-indicator');

  const renderMenu = type => {
    const content = type === 'catalog'
      ? `<div class="mk-menu-main"><p class="mk-menu-note">${note}</p><div class="mk-menu-products mk-card-carousel" tabindex="0" aria-label="Товарные группы каталога">${productGroups.map(([label, anchor, image]) => `<a class="mk-card mk-card--product mk-menu-product" href="${routes.catalog}${anchor}"><span class="mk-menu-product__media"><img src="${image}" alt=""></span><span class="mk-menu-product__label">${label}</span></a>`).join('')}</div></div>${footer}`
      : `<div class="mk-menu-main"><p class="mk-menu-note">${note}</p><nav class="mk-menu-links" aria-label="Раздел ${type}">${menus[type].links.map(([label, href]) => `<a href="${href}"><span>${label}</span><img class="mk-menu-link__arrow" src="assets/figma/chevron-red.svg" alt="" aria-hidden="true"></a>`).join('')}</nav></div>${footer}`;
    menu.innerHTML = content;
    menu.dataset.type = type;
    const carousel = menu.querySelector('.mk-menu-products');
    carousel?.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      carousel.scrollBy({ left: (event.key === 'ArrowRight' ? 1 : -1) * carousel.clientWidth, behavior: 'smooth' });
    });
  };

  const syncTrigger = () => {
    navLinks.forEach(link => {
      const isActive = menuTypes.get(link) === activeType && menu.classList.contains('is-open');
      link.classList.toggle('is-menu-open', isActive);
      link.setAttribute('aria-expanded', String(isActive));
    });
    const activeLink = navLinks.find(link => menuTypes.get(link) === activeType && menu.classList.contains('is-open'));
    navContainers.forEach(nav => activeLink ? moveNavIndicator(activeLink) : clearNavIndicator(nav));
  };
  const clearTimers = () => {
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    openTimer = 0;
    closeTimer = 0;
  };
  const finishClose = () => {
    if (!menu.classList.contains('is-open')) menu.hidden = true;
  };
  const closeMenu = ({ immediately = false } = {}) => {
    clearTimers();
    activeType = '';
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    syncTrigger();
    if (immediately || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClose();
      return;
    }
    menu.addEventListener('transitionend', finishClose, { once: true });
  };
  const openMenu = type => {
    if (!isDesktop()) return;
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    if (activeType !== type || menu.hidden) renderMenu(type);
    activeType = type;
    menu.hidden = false;
    menu.setAttribute('aria-hidden', 'false');
    window.requestAnimationFrame(() => {
      if (activeType === type) {
        menu.classList.add('is-open');
        syncTrigger();
      }
    });
  };
  const scheduleOpen = type => {
    if (!isDesktop()) return;
    window.clearTimeout(closeTimer);
    if (activeType === type && menu.classList.contains('is-open')) return;
    window.clearTimeout(openTimer);
    openTimer = window.setTimeout(() => openMenu(type), openDelay);
  };
  const scheduleClose = () => {
    if (!isDesktop()) return;
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => closeMenu(), closeDelay);
  };

  navLinks.forEach(link => {
    const type = typeForLabel((link.textContent || '').trim());
    if (!type) return;
    link.classList.add('mk-tag', 'mk-tag--header');
    link.setAttribute('href', routeForType(type));
    link.setAttribute('aria-haspopup', 'true');
    link.setAttribute('aria-expanded', 'false');
    menuTypes.set(link, type);
    link.addEventListener('pointerenter', () => {
      moveNavIndicator(link);
      scheduleOpen(type);
    });
    link.addEventListener('focusin', () => {
      moveNavIndicator(link);
      openMenu(type);
    });
    link.addEventListener('focusout', event => {
      if (!menu.contains(event.relatedTarget)) scheduleClose();
    });
  });

  navContainers.forEach(nav => {
    nav.addEventListener('pointerenter', () => window.clearTimeout(closeTimer));
    nav.addEventListener('pointerleave', () => {
      if (!menu.classList.contains('is-open')) clearNavIndicator(nav);
      scheduleClose();
    });
  });

  menu.addEventListener('pointerenter', () => window.clearTimeout(closeTimer));
  menu.addEventListener('pointerleave', scheduleClose);
  menu.addEventListener('focusin', () => window.clearTimeout(closeTimer));
  menu.addEventListener('focusout', event => {
    if (!event.relatedTarget?.closest?.('.mk-mega-menu')) scheduleClose();
  });
  document.addEventListener('pointerdown', event => {
    if (menu.classList.contains('is-open') && !menu.contains(event.target) && !navLinks.some(link => link.contains(event.target))) closeMenu({ immediately: true });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      const trigger = navLinks.find(link => menuTypes.get(link) === activeType);
      closeMenu({ immediately: true });
      trigger?.focus();
    }
  });
  window.matchMedia('(max-width: 1023px)').addEventListener('change', event => {
    if (event.matches) closeMenu({ immediately: true });
  });
}());
