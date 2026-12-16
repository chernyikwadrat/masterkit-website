(function () {
  const routes = {
    home: 'masterkit-home.html',
    about: 'masterkit-about.html',
    catalog: 'catalog-groups.third.html',
    dealers: 'masterkit-dealers.html',
    warranty: 'masterkit-warranty.html',
    search: 'catalog-groups.third.html',
    news: 'masterkit-news.html'
  };
  const menuStyle = document.createElement('link');
  menuStyle.rel = 'stylesheet';
  menuStyle.href = 'masterkit-menu.css?v=header-search-theme-1';
  document.head.append(menuStyle);
  const footerStyle = document.createElement('link');
  footerStyle.rel = 'stylesheet';
  footerStyle.href = 'masterkit-footer.css?v=footer-reveal-2';
  document.head.append(footerStyle);
  const desktopQuery = window.matchMedia('(min-width: 1024px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.mk-logo, .brand-mark, .brand').forEach(link => link.setAttribute('href', routes.home));
  document.querySelectorAll('.mk-search, .site-search').forEach(link => link.setAttribute('href', routes.search));

  const clubRoute = `${routes.home}#club`;
  const homeClub = document.querySelector('.home-club');
  if (homeClub) homeClub.id = 'club';
  const menus = {
    about: {
      links: [['О бренде', 'masterkit-about.html#about-brand'], ['Качество и производство', 'masterkit-about.html#quality'], ['Партнеры', 'masterkit-about.html#partners']],
      secondary: [['Новости и акции', 'masterkit-news.html'], ['Программа лояльности', clubRoute], ['Контакты', 'masterkit-about.html#contact']]
    },
    dealers: {
      links: [['Точки продаж на карте', 'masterkit-dealers.html'], ['Оптовые дистрибьюторы', 'masterkit-dealers.html#list'], ['Розничные дистрибьюторы', 'masterkit-dealers.html#list']],
      secondary: [['Wildberries', 'masterkit-dealers.html#marketplaces'], ['Ozon', 'masterkit-dealers.html#marketplaces'], ['Яндекс Маркет', 'masterkit-dealers.html#marketplaces']]
    },
    warranty: {
      links: [['Сроки гарантии', 'masterkit-warranty.html#terms'], ['Гарантийный случай', 'masterkit-warranty.html#case'], ['Как подать обращение', 'masterkit-warranty.html#appeal']],
      documents: [['Акт дефектовки', 'masterkit-warranty.html#documents'], ['Условия гарантии', 'masterkit-warranty.html#terms']]
    }
  };
  const footer = document.createElement('template');
  footer.id = 'mk-menu-footer-template';
  footer.innerHTML = '<div class="mk-menu-footer"><div class="mk-menu-contact"><a href="masterkit-home.html#address">г. Москва, пр-кт Солнцевский, д. 14</a><a href="tel:+78005050819">+7 (800) 505 08 19</a><a href="mailto:info@masterkit.it">info@masterkit.it</a></div></div>';
  document.body.append(footer);
  document.querySelectorAll('.home-footer, .about-footer-placeholder, .dealers-footer').forEach(node => node.remove());
  const siteFooter = document.createElement('footer');
  siteFooter.className = 'mk-site-footer';
  siteFooter.setAttribute('aria-label', 'Подвал сайта');
  siteFooter.innerHTML = `
    <div class="mk-site-footer__top">
      <div class="mk-site-footer__mark"><img class="mk-site-footer__mark-desktop" src="assets/figma/footer/footer-asset-5.svg" alt="MasterKit"><img class="mk-site-footer__mark-mobile" src="assets/figma/footer/footer-asset-2.svg" alt="MasterKit"></div>
      <div class="mk-site-footer__top-spacer" aria-hidden="true"></div>
      <div class="mk-site-footer__newsletter"><p>Будьте в курсе новостей и акций<br>Подпишитесь на рассылку</p></div>
      <form class="mk-site-footer__email" action="masterkit-news.html" method="get"><div class="mk-site-footer__email-row"><input type="email" name="email" placeholder="Ваш Email" aria-label="Ваш Email" autocomplete="off" required><button type="submit" aria-label="Подписаться"><span class="mk-icon-arrow" aria-hidden="true"></span></button></div></form>
    </div>
    <div class="mk-site-footer__nav">
      <div class="mk-site-footer__nav-row">
        <section class="mk-site-footer__nav-group"><p class="mk-site-footer__section-title">Masterkit</p><nav class="mk-site-footer__links" aria-label="Masterkit"><a href="catalog-groups.third.html">Продукция</a><a href="masterkit-about.html">О бренде</a><a href="masterkit-dealers.html">Где купить</a></nav></section>
        <section class="mk-site-footer__nav-group"><p class="mk-site-footer__section-title">О компании</p><nav class="mk-site-footer__links" aria-label="О компании"><a href="masterkit-news.html">Новости</a><a href="masterkit-about.html#club">Master Club</a><a href="masterkit-warranty.html">Гарантия</a></nav></section>
      </div>
      <div class="mk-site-footer__nav-row">
        <section class="mk-site-footer__nav-group"><p class="mk-site-footer__section-title">Маркетплейсы</p><nav class="mk-site-footer__links" aria-label="Маркетплейсы"><a href="#wildberries">Wildberries</a><a href="#yandex-market">Яндекс Маркет</a><a href="#ozon">Ozon</a></nav></section>
        <section class="mk-site-footer__nav-group"><p class="mk-site-footer__section-title">Соцсети</p><nav class="mk-site-footer__links" aria-label="Соцсети"><a href="#telegram">Телеграм</a><a href="#vk">Вконтакте</a><a href="#d2">D2</a></nav></section>
      </div>
    </div>
    <div class="mk-site-footer__meta">
      <p class="mk-site-footer__copyright">Copyright © 2012–2026 MasterKit</p>
      <div class="mk-site-footer__meta-spacer" aria-hidden="true"></div>
      <section class="mk-site-footer__meta-group"><p class="mk-site-footer__section-title">Контакты</p><div class="mk-site-footer__links"><a href="#address">г. Москва, пр-кт Солнцевский, д. 14</a><a href="tel:+78005050819">+7 (800) 505 08 19</a><a href="mailto:info@masterkit.it">info@masterkit.it</a></div></section>
      <section class="mk-site-footer__meta-group"><p class="mk-site-footer__section-title">Политики</p><nav class="mk-site-footer__links" aria-label="Политики"><a href="#privacy">Положение о конфиденциальности</a><a href="#terms">Пользовательское соглашение</a><a href="#loyalty">Программа лояльности</a></nav></section>
    </div>
    <div class="mk-site-footer__brand"><img src="assets/figma/footer/footer-asset-2.svg" alt="MasterKit"></div>`;
  const footerBoundary = document.createElement('div');
  footerBoundary.className = 'mk-site-footer__boundary';
  footerBoundary.setAttribute('aria-hidden', 'true');
  document.body.append(footerBoundary, siteFooter);

  // Clip against the footer's original position in the document so transparent
  // page sections can never reveal the footer before the end of the content.
  function syncFooterReveal() {
    const height = siteFooter.getBoundingClientRect().height;
    const viewportHeight = window.visualViewport?.height ?? document.documentElement.clientHeight;
    const canReveal = height > 0 && height < viewportHeight && !reducedMotionQuery.matches;
    if (canReveal) footerBoundary.style.setProperty('--mk-footer-height', `${height}px`);
    siteFooter.classList.toggle('is-revealing', canReveal);
    if (!canReveal) return;

    const covered = footerBoundary.getBoundingClientRect().top - siteFooter.getBoundingClientRect().top;
    siteFooter.style.setProperty('--mk-footer-covered-height', `${Math.max(0, Math.min(height, covered))}px`);
  }

  footerStyle.addEventListener('load', syncFooterReveal);
  new ResizeObserver(syncFooterReveal).observe(document.body);
  new ResizeObserver(syncFooterReveal).observe(siteFooter);
  window.addEventListener('scroll', syncFooterReveal, { passive: true });
  window.addEventListener('resize', syncFooterReveal);
  window.visualViewport?.addEventListener('resize', syncFooterReveal);
  reducedMotionQuery.addEventListener('change', syncFooterReveal);
  siteFooter.addEventListener('focusin', ({ target }) => {
    if (!siteFooter.classList.contains('is-revealing')) return;
    if (target.getBoundingClientRect().top < footerBoundary.getBoundingClientRect().top) {
      footerBoundary.scrollIntoView({ block: 'end', behavior: 'instant' });
      syncFooterReveal();
    }
  });
  const navLinks = [...document.querySelectorAll('.mk-nav a, .main-nav a')];
  const navContainers = [...new Set(navLinks.map(link => link.closest('.mk-nav, .main-nav')).filter(Boolean))];
  const menu = document.createElement('section');
  menu.className = 'mk-mega-menu';
  menu.id = 'mk-desktop-mega-menu';
  menu.hidden = true;
  menu.setAttribute('aria-label', 'Разделы сайта');
  menu.setAttribute('aria-hidden', 'true');
  const header = navLinks[0]?.closest('.mk-topbar');
  header?.append(menu);
  if (!menu.isConnected) document.body.append(menu);
  const menuTypes = new Map();
  const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;
  const rootStyles = getComputedStyle(document.documentElement);
  const duration = token => Math.round(parseFloat(rootStyles.getPropertyValue(token)) * 1000);
  const openDelay = duration('--mk-header-menu-open-delay');
  const closeDelay = duration('--mk-header-menu-close-delay');
  const previewHideDelay = duration('--mk-motion-header');
  let activeType = '';
  let openTimer = 0;
  let closeTimer = 0;

  const typeForLabel = rawLabel => {
    const label = String(rawLabel || '').replace(/[\u00a0\s]+/g, ' ').trim();
    if (label.includes('О компании')) return 'about';
    if (label === 'Продукция' || label === menuTitles.catalog) return 'catalog';
    if (label.includes('Где купить')) return 'dealers';
    if (label.includes('Гарантия')) return 'warranty';
    return '';
  };
  const routeForType = type => ({ about: routes.about, catalog: routes.catalog, dealers: routes.dealers, warranty: routes.warranty })[type];
  const menuTitles = { about: 'О компании', catalog: 'Каталог', dealers: 'Где купить', warranty: 'Гарантия' };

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

  const renderLinks = (links, withDownloadIcon = false) => links.map(([label, href]) => `
    <a href="${href}">${withDownloadIcon ? `<span class="mk-menu-download-copy"><span>${label}</span><span class="mk-menu-download-meta"><span class="body-sm">pdf</span><svg class="mk-menu-download-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5V10m0 0 3-3m-3 3L5 7M2.5 12.5h11v1h-11z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"/></svg></span></span>` : label}</a>
  `).join('');
  const clubBanner = `<a class="mk-banner mk-menu-club" href="${clubRoute}"><span class="heading-3">Больше выгоды<br>с программой лояльности<br>Мастерклаб</span><span class="mk-menu-club__cta">Узнать больше</span></a>`;
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  const productPreviewImages = {
    'Трапеция': 'assets/catalog/generated-wiper.png',
    'Клипсы': 'assets/catalog/generated-clips.png',
    'Моторчик стеклоочистителя': 'assets/catalog/generated-wiper-motor.png',
    'Барабанные тормоза': 'assets/catalog/generated-drum-shoes.png',
    'Электрические водяные насосы': 'assets/catalog/generated-water-pump.png',
    'Вентилятор системы охлаждения': 'assets/catalog/generated-fan.png',
    'Термостаты': 'assets/catalog/generated-thermostat.png',
    'Колодки тормозные дисковые': 'assets/catalog/generated-disc-pads.png',
    'Диск тормозной': 'assets/catalog/generated-disc.png',
    'Генераторы': 'assets/catalog/generated-alternator.png',
    'Стартеры': 'assets/catalog/generated-starter.png',
    'Датчики': 'assets/catalog/generated-vehicle-sensors.png',
    'Свечи зажигания': 'assets/catalog/generated-spark-plugs.png',
    'ГРМ': 'assets/catalog/generated-timing-chain-kit.png',
    'Ременной ГРМ': 'assets/catalog/generated-timing-belt-kit.png',
    'Приводной ремень': 'assets/catalog/generated-timing-belt-tensioner.png',
    'Головка блока и клапаны': 'assets/catalog/generated-cylinder-head.png',
    'Поршневая группа': 'assets/catalog/generated-piston-assembly.png',
    'Уплотнения': 'assets/catalog/generated-oil-seal.png',
    'Комплекты ремней ГРМ': 'assets/catalog/generated-timing-belt-kit.png',
    'Ремкомплект цепей ГРМ': 'assets/catalog/product-01.png',
    'Рулевая рейка': 'assets/catalog/product-05.png',
    'Электрорулевая рейка': 'assets/catalog/generated-electric-rack.png',
    'Насосы ГУР': 'assets/catalog/product-06.png',
    'Вал привода в сборе': 'assets/catalog/generated-cv-hub.png',
    'ШРУСы внутренние и наружные': 'assets/catalog/generated-cv-joint.png',
    'Ступицы': 'assets/catalog/generated-wheel-hub.png',
    'Подшипники ступиц': 'assets/catalog/generated-wheel-bearing.png'
  };
  let catalogFraming;
  const loadCatalogFraming = () => catalogFraming ??= Promise.all([
    import('./src/presentation/components/catalog-tile.js'),
    import('./src/config/catalog-layout.js'),
    import('./src/config/product-groups.js')
  ]).then(([{ catalogTileDetailClass }, { imageMap, noveltiesData }, { productGroups }]) => {
    const cards = [...noveltiesData.cards, ...productGroups.flatMap(group => group.cards)];
    const getFraming = (previewName, previewImage) => {
      const card = cards.find(([name]) => name === previewName)
        || cards.find(([name]) => imageMap[name] === previewImage);
      if (!card) return [];
      const [name, size] = card;
      return [`tile--${size}`, catalogTileDetailClass(name).trim()].filter(Boolean);
    };
    return { imageMap, getFraming };
  });

  const isProductMenu = type => type === 'catalog' || type === 'catalog-action';
  const renderProductDirectory = () => {
    const groups = window.masterkitProductGroups;
    if (!groups) return `<a href="${routes.catalog}">Открыть каталог</a>`;

    const groupsById = new Map(groups.map(group => [group.id, group]));
    const menuLabelShortcuts = {
      'Электрические водяные насосы': 'Водяные насосы',
      'Вентилятор системы охлаждения': 'Вентилятор охлаждения',
      'Электрические рулевые рейки': 'Электрорулевая рейка',
      'Моторчик стеклоочистителя': 'Моторчик дворников',
      'Свечи зажигания': 'Свечи',
      'Катушки зажигания': 'Катушки',
      'Комплектующие стартеров и генераторов': 'Комплектующие',
      'ГРМ': 'Цепи ГРМ и ремкомплекты',
      'Ременной ГРМ': 'Ремни и ролики ГРМ',
      'Приводной ремень': 'Ролики приводного ремня',
      'Уплотнения': 'Прокладки и сальники',
      'Колодки тормозные дисковые': 'Дисковые тормозные колодки',
      'Диск тормозной': 'Тормозные диски',
      'Цилиндр тормозной главный': 'Главный тормозной цилиндр',
      'Шланг тормозной': 'Тормозные шланги',
      'Электропривод стояночного тормоза': 'Электропривод ручника',
    };
    const expandedSubgroups = new Set([
      'Управление фазами', 'Система смазки', 'Наддув',
      'Запуск и зарядка', 'Топливо и смесь', 'Органы управления', 'Электрокомпоненты',
      'Тормозные механизмы', 'Гидравлика', 'Стояночный тормоз', 'Ремонтный комплект'
    ]);
    const renderGroup = (id, heading, lists) => {
      const entries = lists.flat().reduce((result, name) => {
        if (id === 'body-interior' && name === 'Замки') return result;
        if (id === 'body-interior' && name === 'Клипсы') {
          result.push({label: 'Клипсы и замки', previewName: 'Клипсы', href: `${routes.catalog}#body-interior`});
          return result;
        }
        if (id === 'suspension' && name === 'Подшипники ступиц') return result;
        if (id === 'suspension' && name === 'Ступицы') {
          result.push({label: 'Ступицы и ступичные подшипники', previewName: 'Ступицы', href: `${routes.catalog}#suspension`});
          return result;
        }
        result.push({label: menuLabelShortcuts[name] || name, previewName: name, href: `${routes.search}?${new URLSearchParams({q: name})}`});
        return result;
      }, []);
      return `
        <div>
          <span class="mk-menu-product-group-title">${heading}</span>
          <ul role="list">${entries.map(entry =>
            `<li><a href="${entry.href}" data-preview-name="${escapeHtml(entry.previewName)}">${escapeHtml(entry.label)}</a></li>`
          ).join('')}</ul>
        </div>`;
    };
    const renderById = id => {
      const group = groupsById.get(id);
      if (!group) return '';
      const { title, cards, tables } = group;
      const lists = tables
        ? tables
          .filter(([label]) => !(id === 'electro' && label === 'Зажигание'))
          .map(([label, names]) => expandedSubgroups.has(label) ? names : [label])
        : [cards.filter(([, size]) => size !== 'space').map(([name]) => name)];
      return renderGroup(id, title.replaceAll('&', '&amp;'), lists);
    };
    const electro = groupsById.get('electro');
    const ignition = electro?.tables?.find(([label]) => label === 'Зажигание');
    const orderedIds = [
      'engine', 'electro', 'braking',
      'body-interior', 'cooling', 'suspension',
      'steering', 'ignition'
    ];

    return orderedIds.map(id => id === 'ignition'
      ? ignition ? renderGroup('electro', 'Ignition System', [ignition[1]]) : ''
      : renderById(id)).join('');
  };

  const renderProductPreview = () => `
    <article class="mk-card mk-catalog-card tile" data-product-preview aria-hidden="true" hidden>
      <div class="tile-visual">
        <div class="tile-image-stage">
          <img class="tile-image" data-preview-image alt="">
        </div>
      </div>
      <div class="tile-copy">
        <p class="tile-name catalog-tile-name" data-preview-name></p>
      </div>
    </article>`;

  const bindProductPreview = () => {
    const preview = menu.querySelector('[data-product-preview]');
    if (!preview) return;
    const name = preview.querySelector('[data-preview-name]');
    const framing = loadCatalogFraming();
    const baseClasses = ['mk-card', 'mk-catalog-card', 'tile'];
    let hideTimer;
    let activeLink;
    menu.querySelectorAll('.mk-menu-product-directory a[data-preview-name]').forEach(link => {
      const show = async () => {
        window.clearTimeout(hideTimer);
        activeLink = link;
        const nextName = link.dataset.previewName || '';
        try {
          const { imageMap, getFraming } = await framing;
          if (activeLink !== link || !link.isConnected) return;
          const nextImage = productPreviewImages[nextName] || imageMap[nextName] || 'assets/catalog/product-03.png';
          const image = preview.querySelector('[data-preview-image]');
          if (!preview.hidden && image.getAttribute('src') === nextImage && name.textContent === nextName) return;

          const replacement = image.cloneNode();
          replacement.src = nextImage;
          await replacement.decode();
          if (activeLink !== link || !link.isConnected || !link.matches(':hover')) return;
          preview.className = [...baseClasses, ...getFraming(nextName, nextImage)].join(' ');
          image.replaceWith(replacement);
          name.textContent = nextName;
          preview.hidden = false;
        } catch {
          if (activeLink === link) preview.hidden = true;
        }
      };
      link.addEventListener('pointerenter', show);
      link.addEventListener('pointerleave', () => {
        activeLink = null;
        hideTimer = window.setTimeout(() => { preview.hidden = true; }, previewHideDelay);
      });
      if (link.matches(':hover')) show();
    });
  };

  if (!window.masterkitProductGroups) {
    const productData = document.createElement('script');
    productData.src = 'masterkit-product-groups.js';
    productData.addEventListener('load', () => {
      const directory = menu.querySelector('.mk-menu-product-directory');
      if (directory) {
        directory.innerHTML = renderProductDirectory();
        bindProductPreview();
      }
    });
    document.head.append(productData);
  }

  const renderMenu = type => {
    const section = menus[type];
    const isCatalogAction = type === 'catalog-action';
    const productPrelinks = isCatalogAction
      ? `<a href="${routes.catalog}#catalog-featured">Новинки</a><a href="${routes.catalog}">Отечественная продукция</a><a href="${routes.warranty}#documents">Материалы для скачивания</a>`
      : `<a href="${routes.catalog}?mode=part">Поиск по детали</a><a href="${routes.catalog}?mode=machine">Поиск по автомобилю</a><a href="${routes.catalog}#catalog-featured">Новинки</a><a href="${routes.catalog}">Отечественная продукция</a><a href="${routes.warranty}#documents">Материалы для скачивания</a>`;
    const content = isProductMenu(type)
      ? `<div class="mk-menu-main"><h2 class="mk-menu-heading heading-2">${isCatalogAction ? menuTitles.catalog : 'Продукция'}</h2><div class="mk-menu-product-content"><nav class="mk-menu-links mk-menu-product-prelinks" aria-label="Дополнительные разделы">${productPrelinks}</nav>${isCatalogAction ? `<nav class="mk-menu-links mk-menu-product-directory" aria-label="Товарные группы каталога">${renderProductDirectory()}</nav>` : ''}</div>${isCatalogAction ? '' : clubBanner}</div>${isCatalogAction ? renderProductPreview() : ''}`
      : `<div class="mk-menu-main"><h2 class="mk-menu-heading heading-2">${menuTitles[type] || ''}</h2><nav class="mk-menu-links" aria-label="Разделы"><div>${renderLinks(section.links)}</div><div ${section.documents ? 'class="mk-menu-documents"' : ''}>${renderLinks(section.secondary || section.documents || [], Boolean(section.documents))}</div></nav>${clubBanner}</div>`;
    menu.innerHTML = content;
    if (isProductMenu(type)) bindProductPreview();
    menu.dataset.type = type;
    menu.classList.toggle('mk-mega-menu--fullscreen', isCatalogAction);
  };

  const syncTrigger = () => {
    menuTypes.forEach((type, link) => {
      const isActive = type === activeType && menu.classList.contains('is-open');
      link.classList.toggle('is-menu-open', isActive);
      link.setAttribute('aria-expanded', String(isActive));
    });
    const activeLink = navLinks.find(link => menuTypes.get(link) === activeType && menu.classList.contains('is-open'));
    navContainers.forEach(nav => activeLink && nav.contains(activeLink) ? moveNavIndicator(activeLink) : clearNavIndicator(nav));
  };
  const clearTimers = () => {
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    openTimer = 0;
    closeTimer = 0;
  };
  const finishClose = () => {
    if (activeType) return;
    menu.hidden = true;
    header?.classList.remove('has-visible-mega-menu');
  };
  menu.addEventListener('transitionend', event => {
    if (event.target === menu && event.propertyName === 'clip-path') finishClose();
  });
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
        header?.classList.add('has-visible-mega-menu');
        menu.classList.add('is-open');
        syncTrigger();
      }
    });
  };
  const scheduleOpen = type => {
    if (!isDesktop() || activeType === 'catalog-action') return;
    window.clearTimeout(closeTimer);
    if (activeType === type && menu.classList.contains('is-open')) return;
    window.clearTimeout(openTimer);
    openTimer = window.setTimeout(() => openMenu(type), openDelay);
  };
  const isHeaderSearch = target => target?.closest?.('.mk-header-search, .mk-search');
  const scheduleClose = event => {
    if (!isDesktop() || activeType === 'catalog-action') return;
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    if (isHeaderSearch(event?.relatedTarget)) return;
    closeTimer = window.setTimeout(() => {
      if (!isHeaderSearch(document.activeElement)) closeMenu();
    }, closeDelay);
  };

  function bindMenuTrigger(link, type) {
    if (!type) return;
    const opensOnClick = type === 'catalog-action';
    if (opensOnClick) link.setAttribute('aria-controls', menu.id);
    else link.setAttribute('aria-haspopup', 'true');
    link.setAttribute('aria-expanded', 'false');
    menuTypes.set(link, type);
    if (opensOnClick) {
      link.addEventListener('click', event => {
        if (!isDesktop()) return;
        event.preventDefault();
        if (activeType === type) closeMenu();
        else openMenu(type);
      });
    } else {
      link.addEventListener('pointerenter', () => {
        moveNavIndicator(link);
        if (activeType === 'catalog-action') return;
        scheduleOpen(type);
      });
      link.addEventListener('focusin', () => {
        moveNavIndicator(link);
        if (activeType === 'catalog-action') return;
        openMenu(type);
      });
    }
    link.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown' || !isDesktop()) return;
      event.preventDefault();
      openMenu(type);
      window.requestAnimationFrame(() => menu.querySelector('a')?.focus());
    });
    link.addEventListener('focusout', event => {
      if (!menu.contains(event.relatedTarget)) scheduleClose(event);
    });
  }

  navLinks.forEach(link => {
    const type = typeForLabel(link.textContent.trim());
    if (!type) return;
    if (type === 'catalog') {
      if (link.closest('.mk-topbar .mk-nav')) link.classList.add('mk-header-product-link');
    }
    link.classList.add('mk-tag', 'mk-tag--header');
    link.href = routeForType(type);
    bindMenuTrigger(link, type);
  });

  navContainers.forEach(nav => {
    nav.addEventListener('pointerenter', () => window.clearTimeout(closeTimer));
    nav.addEventListener('pointerleave', event => {
      if (!menu.classList.contains('is-open')) clearNavIndicator(nav);
      scheduleClose(event);
    });
  });

  document.addEventListener('DOMContentLoaded', () => {
    const nav = header?.querySelector('.mk-nav');
    const search = header?.querySelector('.mk-search');
    const language = header?.querySelector('.mk-lang')?.cloneNode(true);
    if (!nav || !search) return;

    const actions = document.createElement('div');
    actions.className = 'mk-header-actions';
    const catalog = document.createElement('button');
    catalog.className = 'mk-tag mk-tag--on-dark mk-tag--active mk-header-catalog';
    catalog.type = 'button';
    const catalogIcon = document.createElement('span');
    catalogIcon.className = 'mk-menu-toggle__lines';
    catalogIcon.setAttribute('aria-hidden', 'true');
    const catalogLabel = document.createElement('span');
    catalogLabel.className = 'mk-tag__label';
    catalogLabel.textContent = menuTitles.catalog;
    catalog.append(catalogLabel, catalogIcon);
    navLinks.push(catalog);
    bindMenuTrigger(catalog, 'catalog-action');
    actions.addEventListener('pointerenter', () => window.clearTimeout(closeTimer));
    actions.addEventListener('pointerleave', scheduleClose);
    actions.addEventListener('focusin', () => window.clearTimeout(closeTimer));
    actions.addEventListener('focusout', event => {
      if (!actions.contains(event.relatedTarget) && !menu.contains(event.relatedTarget)) scheduleClose(event);
    });

    function syncHeaderGrid() {
      const desktop = desktopQuery.matches;
      header.classList.toggle('mk-topbar--centered', desktop);
      if (desktop) {
        // A second initialization/desktop transition can find search already
        // inside actions. Moving its parent before itself creates a DOM cycle.
        if (search.parentElement !== actions) search.before(actions);
        if (language) actions.append(language);
        actions.append(search, catalog);
      } else if (actions.isConnected) {
        actions.replaceWith(search);
      }
    }

    syncHeaderGrid();
    desktopQuery.addEventListener('change', syncHeaderGrid);
  });

  menu.addEventListener('pointerenter', () => {
    window.clearTimeout(closeTimer);
    navContainers.forEach(clearNavIndicator);
  });
  menu.addEventListener('pointerleave', scheduleClose);
  menu.addEventListener('focusin', () => window.clearTimeout(closeTimer));
  menu.addEventListener('focusout', event => {
    if (!event.relatedTarget?.closest?.('.mk-mega-menu')) scheduleClose(event);
  });
  document.addEventListener('pointerdown', event => {
    const isMenuTrigger = navLinks.some(link => link.contains(event.target)
      && (!isProductMenu(activeType) || menuTypes.get(link) === activeType));
    const isHeaderAction = event.target.closest?.('.mk-header-actions, .mk-header-search, .mk-search');
    if (menu.classList.contains('is-open') && !menu.contains(event.target) && !isMenuTrigger && !isHeaderAction) {
      closeMenu({ immediately: true });
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      const trigger = navLinks.find(link => menuTypes.get(link) === activeType);
      trigger?.focus();
      closeMenu({ immediately: true });
    }
  });
  window.matchMedia('(max-width: 1023px)').addEventListener('change', event => {
    if (event.matches) closeMenu({ immediately: true });
  });
}());

// Data integration only; the original footer markup stays unchanged.
import('./src/bootstrap/entries/forms.js').catch(error => console.error('Masterkit form initialization failed', error));
