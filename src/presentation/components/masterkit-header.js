/* Keep the first viewport visually stable while the shared fonts and visible
   images settle. The timeout is a safety net for offline or slow assets. */
(function () {
  ['fonts/Stapel_VF.woff', 'assets/fonts/Stapel_Semi-Expanded-Medium.ttf'].forEach(href => {
    if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'font';
    link.type = href.endsWith('.woff') ? 'font/woff' : 'font/ttf';
    link.crossOrigin = 'anonymous';
    link.href = href;
    document.head.append(link);
  });

  const loadImage = image => {
    if (image.complete && image.naturalWidth > 0) return Promise.resolve();
    return new Promise(resolve => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
    });
  };

  const visibleImages = [...document.images].filter(image => {
    const rect = image.getBoundingClientRect();
    return rect.top < window.innerHeight * 1.25 && rect.bottom > -window.innerHeight * .1;
  });
  const fontReady = document.fonts
    ? Promise.all([
        document.fonts.load('500 1em "Stapel Variable"'),
        document.fonts.load('500 1em "Stapel Semi Expanded"'),
        document.fonts.ready
      ])
    : Promise.resolve();
  const firstViewportReady = Promise.all([fontReady, ...visibleImages.map(loadImage)]);
  const safetyTimeout = new Promise(resolve => window.setTimeout(resolve, 1800));

  Promise.race([firstViewportReady, safetyTimeout]).then(() => {
    document.body.classList.add('mk-fonts-ready');
  });
})();

/* Use the shared catalog search as an actual header input, not a hover-only link. */
(function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let placeholderModules;

  document.querySelectorAll('.mk-search').forEach(search => {
    if (search instanceof HTMLFormElement) return;

    const form = document.createElement('form');
    form.className = `${search.className} mk-header-search`;
    form.action = search.getAttribute('href') || 'catalog-groups.third.html';
    form.method = 'get';
    form.setAttribute('role', 'search');
    form.setAttribute('aria-label', 'Поиск по каталогу');
    form.autocomplete = 'off';

    const icon = search.querySelector('img')?.cloneNode(true);
    if (icon) form.append(icon);

    const input = document.createElement('input');
    input.className = 'mk-header-search__input';
    input.type = 'search';
    input.name = 'q';
    const defaultPlaceholder = 'Поиск';
    const focusedPlaceholder = 'Артикул или марка';
    input.placeholder = defaultPlaceholder;
    input.setAttribute('aria-label', 'Поиск по каталогу');
    input.autocomplete = 'off';
    const arrow = document.createElement('button');
    arrow.className = 'home-arrow mk-header-search__arrow';
    arrow.type = 'submit';
    arrow.setAttribute('aria-label', 'Найти');
    let placeholderMotion;
    let isHovered = false;
    const showPlaceholder = (value, isErasing = false) => {
      input.placeholder = value;
      input.classList.toggle('is-erasing', isErasing);
    };
    const canAnimate = () => isHovered && !input.value && document.activeElement !== input && !reducedMotion.matches;
    const restorePlaceholder = () => {
      if (form.contains(document.activeElement)) {
        placeholderMotion?.stop();
        showPlaceholder(focusedPlaceholder);
      } else if (placeholderMotion) {
        placeholderMotion.restore(defaultPlaceholder);
      } else {
        showPlaceholder(defaultPlaceholder);
      }
    };

    form.addEventListener('pointerenter', async event => {
      if (event.pointerType === 'touch') return;
      isHovered = true;
      if (!canAnimate()) return;

      placeholderModules ??= Promise.all([
        import('./src/presentation/components/search-placeholder-motion.js'),
        import('./src/config/search.js')
      ]).catch(() => null);
      const modules = await placeholderModules;
      if (!modules || !canAnimate()) return;

      const [{ createSearchPlaceholderMotion }, { searchConfig }] = modules;
      const { part, machine, engine } = searchConfig.placeholderValuesByMode;
      placeholderMotion ??= createSearchPlaceholderMotion({
        getValues: () => [part[0], machine[0].split(' ')[0], engine[0]],
        canAnimate,
        render: showPlaceholder,
        eraseInitial: true
      });
      if (!placeholderMotion.running) placeholderMotion.start();
    });
    form.addEventListener('pointerleave', () => {
      isHovered = false;
      restorePlaceholder();
    });
    reducedMotion.addEventListener('change', () => restorePlaceholder());
    input.addEventListener('focus', restorePlaceholder);
    form.addEventListener('focusout', event => {
      if (form.contains(event.relatedTarget)) return;
      input.value = '';
      placeholderMotion?.stop();
      showPlaceholder(defaultPlaceholder);
    });
    form.append(input, arrow);
    arrow.addEventListener('pointerdown', event => event.preventDefault());
    form.addEventListener('pointerdown', event => {
      if (!arrow.contains(event.target) && document.activeElement !== input) input.focus();
    });
    search.replaceWith(form);
  });
})();

/* Shared responsive behavior for the canonical .mk-topbar. */
(function () {
  const mobileBreakpoint = window.matchMedia('(max-width: 1023px)');

  if (window.parent !== window && new URLSearchParams(location.search).get('embed') === 'menu') return;
  if (document.querySelector('.mk-menu-toggle')) return;

  document.querySelectorAll('.mk-topbar').forEach((header, index) => {
    const navigation = header.querySelector('.mk-nav');
    if (!navigation) return;

    const toggle = document.createElement('button');
    const menu = document.createElement('div');
    const menuId = `mk-mobile-menu-${index + 1}`;
    const menuNavigation = navigation.cloneNode(true);
    const search = header.querySelector('.mk-search');
    const menuLinks = menuNavigation.querySelectorAll('a');
    const catalogLabel = document.createElement('button');
    catalogLabel.className = 'mk-mobile-menu__catalog-label label';
    catalogLabel.type = 'button';
    catalogLabel.setAttribute('aria-expanded', 'false');
    catalogLabel.textContent = 'Каталог';
    if (menuLinks[2]) menuLinks[2].textContent = 'Точки продаж';
    if (menuLinks[3]) {
      const loyaltyLink = document.createElement('a');
      loyaltyLink.href = 'masterkit-home.html#club';
      loyaltyLink.textContent = 'Программа лояльности';
      menuNavigation.insertBefore(loyaltyLink, menuLinks[3]);
    }
    const newsLink = document.createElement('a');
    newsLink.href = 'masterkit-news.html';
    newsLink.textContent = 'Новости и акции';
    menuNavigation.append(newsLink);

    toggle.className = 'mk-menu-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', menuId);
    toggle.setAttribute('aria-label', 'Открыть навигацию');
    toggle.innerHTML = '<span class="mk-menu-toggle__lines" aria-hidden="true"></span>';

    menu.className = 'mk-mobile-menu';
    menu.id = menuId;
    menu.hidden = true;
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'true');
    menu.setAttribute('aria-label', 'Основная навигация');
    menuNavigation.className = 'mk-mobile-menu__nav';
    menuNavigation.querySelectorAll('[aria-expanded]').forEach(link => link.removeAttribute('aria-expanded'));
    const mainScreen = document.createElement('div');
    mainScreen.className = 'mk-mobile-menu__screen mk-mobile-menu__screen--main';
    const catalogScreen = document.createElement('div');
    catalogScreen.className = 'mk-mobile-menu__screen mk-mobile-menu__screen--catalog';
    catalogScreen.hidden = true;
    const catalogScreenLabel = catalogLabel.cloneNode(true);
    catalogScreenLabel.classList.add('mk-mobile-menu__catalog-screen-label');
    catalogScreenLabel.setAttribute('aria-expanded', 'true');
    catalogScreenLabel.setAttribute('aria-label', 'Вернуться к разделам меню');
    catalogScreen.append(catalogScreenLabel);
    let mobileSearch;
    let mobilePlaceholderMotion;
    if (search) {
      mobileSearch = document.createElement('form');
      mobileSearch.className = 'mk-mobile-menu__search mk-catalog-search catalog-search-form';
      mobileSearch.action = 'catalog-groups.third.html';
      mobileSearch.method = 'get';
      mobileSearch.setAttribute('role', 'search');
      mobileSearch.setAttribute('aria-label', 'Поиск по каталогу');
      mobileSearch.autocomplete = 'off';
      mobileSearch.innerHTML = '<span class="mk-mobile-menu__search-label label">Поиск по каталогу</span><div class="search-line"><img class="search-large-icon" src="assets/figma/search-large.svg" alt=""><div class="search-input-wrap"><div class="search-input-suggestion-layer" aria-hidden="true"><span class="search-input-placeholder">77AP198</span><span class="search-input-ghost"></span></div><input class="search-input" name="q" type="search" placeholder="" aria-label="Поиск по каталогу" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="search"></div></div>';
      const mobileInput = mobileSearch.querySelector('.search-input');
      const mobilePlaceholder = mobileSearch.querySelector('.search-input-placeholder');
      const mobileReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const canAnimateMobilePlaceholder = () => menu.classList.contains('is-open') && !mobileInput.value && document.activeElement !== mobileInput && !mobileReducedMotion.matches;
      const renderMobilePlaceholder = (value, isErasing = false) => {
        mobilePlaceholder.textContent = value;
        mobilePlaceholder.classList.toggle('is-erasing', isErasing);
      };
      const startMobilePlaceholderMotion = async () => {
        if (!canAnimateMobilePlaceholder()) return;
        const modules = await Promise.all([
          import('./src/presentation/components/search-placeholder-motion.js'),
          import('./src/config/search.js')
        ]).catch(() => null);
        if (!modules || !canAnimateMobilePlaceholder()) return;
        const [{ createSearchPlaceholderMotion }, { searchConfig }] = modules;
        const { part, machine, engine } = searchConfig.placeholderValuesByMode;
        mobilePlaceholderMotion ??= createSearchPlaceholderMotion({
          getValues: () => [part[0], machine[0].split(' ')[0], engine[0]],
          canAnimate: canAnimateMobilePlaceholder,
          render: renderMobilePlaceholder,
          eraseInitial: true
        });
        if (!mobilePlaceholderMotion.running) mobilePlaceholderMotion.start();
      };
      mobileInput?.addEventListener('focus', () => mobilePlaceholderMotion?.stop());
      mobileInput?.addEventListener('input', () => {
        mobileSearch.toggleAttribute('data-has-value', Boolean(mobileInput.value));
      });
      mobileReducedMotion.addEventListener('change', () => {
        mobilePlaceholderMotion?.stop();
        renderMobilePlaceholder('77AP198');
      });
      mobileSearch.addEventListener('focusout', event => {
        if (mobileSearch.contains(event.relatedTarget)) return;
        mobileInput.value = '';
        mobileSearch.removeAttribute('data-has-value');
        renderMobilePlaceholder('77AP198');
      });
      mobileSearch.startPlaceholderMotion = startMobilePlaceholderMotion;
    }
    const renderMobileCatalog = groups => {
      const list = document.createElement('div');
      list.className = 'mk-mobile-catalog__list accordion';
      list.setAttribute('aria-label', 'Категории каталога');
      const setPanelState = (details, panel, open, immediate = false) => {
        if (panel._mkMobileTransitionFrame) cancelAnimationFrame(panel._mkMobileTransitionFrame);
        if (panel._mkMobileTransitionEnd) panel.removeEventListener('transitionend', panel._mkMobileTransitionEnd);
        details.open = true;
        if (open) panel.style.paddingBottom = '';
        const currentHeight = panel.getBoundingClientRect().height;
        if (!open) panel.style.paddingBottom = '0px';
        const targetHeight = open ? panel.scrollHeight : 0;
        panel.style.height = `${currentHeight}px`;
        panel.style.opacity = open ? '0' : '1';
        const complete = () => {
          panel.removeEventListener('transitionend', complete);
          panel._mkMobileTransitionEnd = null;
          panel.style.height = open ? 'auto' : '0px';
          panel.style.opacity = open ? '1' : '0';
          if (!open) details.open = false;
        };
        panel._mkMobileTransitionEnd = complete;
        panel.addEventListener('transitionend', complete);
        if ((!open && currentHeight === 0) || immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          complete();
          return;
        }
        panel._mkMobileTransitionFrame = requestAnimationFrame(() => {
          panel._mkMobileTransitionFrame = null;
          panel.style.height = `${targetHeight}px`;
          panel.style.opacity = open ? '1' : '0';
        });
      };
      (groups || []).forEach((group, groupIndex) => {
        const details = document.createElement('details');
        details.className = 'mk-mobile-catalog__item';
        const summary = document.createElement('summary');
        const title = document.createElement('span');
        title.textContent = group.title;
        const disclosure = document.createElement('span');
        disclosure.className = 'mk-disclosure-icon';
        disclosure.setAttribute('aria-hidden', 'true');
        disclosure.textContent = '+';
        summary.append(title, disclosure);
        details.append(summary);
        const panel = document.createElement('div');
        panel.className = 'mk-mobile-catalog__panel';
        const names = group.tables
          ? group.tables.map(([label]) => label)
          : group.cards.map(([name]) => name).filter(name => name !== 'Пустое пространство');
        [...new Set(names)].forEach(name => {
          const link = document.createElement('a');
          link.href = `catalog-groups.third.html?${new URLSearchParams({q: name})}`;
          link.textContent = name;
          panel.append(link);
        });
        details.append(panel);
        list.append(details);
        setPanelState(details, panel, false, true);
        summary.addEventListener('click', event => {
          event.preventDefault();
          const open = !details.open;
          list.querySelectorAll(':scope > details').forEach(other => {
            if (other === details) return;
            other.classList.remove('is-open');
            other.querySelector('.mk-disclosure-icon')?.classList.remove('is-open');
            setPanelState(other, other.querySelector('.mk-mobile-catalog__panel'), false);
          });
          setPanelState(details, panel, open);
          details.classList.toggle('is-open', open);
          disclosure.classList.toggle('is-open', open);
          summary.setAttribute('aria-expanded', String(open));
        });
        summary.setAttribute('aria-expanded', 'false');
        if (groupIndex === 0) details.setAttribute('data-first-category', 'true');
      });
      return list;
    };
    const catalogList = document.createElement('div');
    catalogList.className = 'mk-mobile-catalog__content';
    catalogList.setAttribute('aria-live', 'polite');
    const revealCatalogItems = () => {
      catalogScreen.classList.remove('is-catalog-revealed');
      catalogScreen.classList.add('is-catalog-revealing');
      window.requestAnimationFrame(() => catalogScreen.classList.add('is-catalog-revealed'));
    };
    const loadMobileCatalog = () => {
      if (window.masterkitProductGroups) {
        catalogList.replaceChildren(renderMobileCatalog(window.masterkitProductGroups));
        revealCatalogItems();
        return;
      }
      const productData = document.createElement('script');
      productData.src = 'masterkit-product-groups.js';
      productData.addEventListener('load', () => {
        if (window.masterkitProductGroups) {
          catalogList.replaceChildren(renderMobileCatalog(window.masterkitProductGroups));
          revealCatalogItems();
        }
      }, { once: true });
      document.head.append(productData);
    };
    catalogScreen.append(catalogList);
    if (mobileSearch) catalogScreen.append(mobileSearch);
    mainScreen.append(catalogLabel, menuNavigation);
    const footer = document.getElementById('mk-menu-footer-template');
    if (footer) mainScreen.append(footer.content.cloneNode(true));
    if (mobileSearch) mainScreen.append(mobileSearch);
    menu.append(mainScreen, catalogScreen);

    header.append(toggle);
    document.body.append(menu);

    const close = ({ restoreFocus = false } = {}) => {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Открыть навигацию');
      menu.classList.remove('is-open');
      menu.classList.remove('is-catalog-open');
      mainScreen.hidden = false;
      catalogScreen.hidden = true;
      catalogLabel.setAttribute('aria-expanded', 'false');
      catalogScreenLabel.setAttribute('aria-expanded', 'true');
      mobilePlaceholderMotion?.stop();
      document.body.classList.remove('mk-mobile-menu-open');
      const hideMenu = () => {
        if (!toggle.matches('[aria-expanded="true"]')) menu.hidden = true;
      };
      const transitionDuration = parseFloat(getComputedStyle(menu).transitionDuration) * 1000;
      if (transitionDuration > 0) {
        menu.addEventListener('transitionend', hideMenu, { once: true });
      } else {
        hideMenu();
      }
      if (restoreFocus) toggle.focus({ preventScroll: true });
    };

    const open = () => {
      menu.hidden = false;
      window.requestAnimationFrame(() => {
        menu.classList.add('is-open');
        mobileSearch?.startPlaceholderMotion?.();
      });
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Закрыть навигацию');
      document.body.classList.add('mk-mobile-menu-open');
    };

    toggle.addEventListener('click', () => toggle.getAttribute('aria-expanded') === 'true' ? close() : open());
    const showCatalog = () => {
      mainScreen.hidden = true;
      catalogScreen.hidden = false;
      if (mobileSearch) catalogScreen.append(mobileSearch);
      menu.classList.add('is-catalog-open');
      catalogLabel.setAttribute('aria-expanded', 'true');
      catalogScreenLabel.setAttribute('aria-expanded', 'false');
      loadMobileCatalog();
      mobileSearch?.startPlaceholderMotion?.();
    };
    const showMain = () => {
      mainScreen.hidden = false;
      catalogScreen.hidden = true;
      if (mobileSearch) mainScreen.append(mobileSearch);
      menu.classList.remove('is-catalog-open');
      catalogLabel.setAttribute('aria-expanded', 'false');
      catalogScreenLabel.setAttribute('aria-expanded', 'true');
      mobilePlaceholderMotion?.stop();
    };
    catalogLabel.addEventListener('click', showCatalog);
    catalogScreenLabel.addEventListener('click', showMain);
    let isNavigatingFromMenu = false;
    const navigateFromMenu = link => {
      if (isNavigatingFromMenu) return;
      const href = link.href;
      if (!href || link.target === '_blank' || link.hasAttribute('download')) return;
      const destination = new URL(href, window.location.href);
      if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname && destination.hash) return;

      isNavigatingFromMenu = true;
      close();
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const menuDuration = reducedMotion
        ? 0
        : parseFloat(getComputedStyle(menu).transitionDuration) * 1000;
      const pageTransitionDuration = reducedMotion
        ? 0
        : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-page-transition')) * 1000;
      const closeDuration = Number.isFinite(menuDuration) ? menuDuration : 0;
      const handoffDuration = Number.isFinite(pageTransitionDuration) ? pageTransitionDuration : 0;
      window.setTimeout(() => {
        document.body.classList.add('mk-page-exiting');
        window.setTimeout(() => { window.location.href = href; }, handoffDuration);
      }, closeDuration);
    };
    menu.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link) return;
      event.preventDefault();
      navigateFromMenu(link);
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') close({ restoreFocus: true }); });
    mobileBreakpoint.addEventListener('change', event => { if (!event.matches) close(); });
  });
})();

/* Shared desktop header visibility follows the homepage interaction: after
   the initial position, downward scroll hides the fixed header and upward
   scroll reveals it again on every secondary page. */
(function () {
  const page = document.querySelector('body:not(.home-page)');
  const header = page
    ? [...page.querySelectorAll('.mk-topbar')].find(candidate => !candidate.closest('.mk-system-component-preview'))
    : null;
  if (!page || !header) return;

  const stickyHeaderQuery = window.matchMedia('(min-width: 0px)');
  const readNumberToken = (name, fallback) => {
    const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  };
  const readTimeToken = (name, fallback) => {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed)) return fallback;
    return value.endsWith('ms') ? parsed : parsed * 1000;
  };

  let lastScrollY = window.scrollY;
  let headerHidden = false;
  let headerHidePending = false;
  let scrollIntent = 0;
  let pendingDirection = 0;
  let directionTimer;
  let frame = 0;

  const clearTimer = () => {
    if (!directionTimer) return;
    window.clearTimeout(directionTimer);
    directionTimer = undefined;
  };

  const apply = () => {
    const isStickyHeaderViewport = stickyHeaderQuery.matches;
    const isScrolled = window.scrollY > 0;
    header.classList.toggle('is-shared-header-stuck', isStickyHeaderViewport && isScrolled);
    header.classList.toggle('is-shared-header-hidden', isStickyHeaderViewport && isScrolled && headerHidden);
  };

  const update = () => {
    frame = 0;
    if (!stickyHeaderQuery.matches) {
      clearTimer();
      headerHidden = false;
      headerHidePending = false;
      pendingDirection = 0;
      scrollIntent = 0;
      apply();
      lastScrollY = window.scrollY;
      return;
    }

    const currentScrollY = window.scrollY;
    const delta = currentScrollY - lastScrollY;
    const direction = delta > 0 ? 1 : delta < 0 ? -1 : 0;
    const thresholdToken = direction < 0
      ? '--mk-home-header-scroll-reveal-threshold'
      : '--mk-home-header-scroll-threshold';
    const threshold = readNumberToken(thresholdToken, 8);
    const delay = readTimeToken('--mk-home-header-scroll-delay', 120);

    if (currentScrollY <= 0) {
      clearTimer();
      headerHidden = false;
      headerHidePending = false;
      pendingDirection = 0;
      scrollIntent = 0;
    } else if (direction) {
      if (direction !== pendingDirection) {
        clearTimer();
        pendingDirection = direction;
        headerHidePending = false;
        scrollIntent = 0;
      }
      headerHidePending = direction > 0;
      apply();
      scrollIntent += Math.abs(delta);
      if (scrollIntent >= threshold && !directionTimer && (direction > 0) !== headerHidden) {
        directionTimer = window.setTimeout(() => {
          directionTimer = undefined;
          if (pendingDirection !== direction || scrollIntent < threshold || !stickyHeaderQuery.matches) return;
          headerHidePending = false;
          headerHidden = direction > 0;
          scrollIntent = 0;
          apply();
        }, delay);
      }
    }

    apply();
    lastScrollY = currentScrollY;
  };

  const requestUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  };

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  stickyHeaderQuery.addEventListener('change', requestUpdate);
  requestUpdate();
})();

/* Keep the compact catalog-search affordance available after the first
   viewport on every page, but remove it before the shared footer enters the
   viewport so the two surfaces never overlap. */
(function () {
  const page = document.body;
  const mobileQuery = window.matchMedia('(max-width: 650px)');
  const footer = document.querySelector('.mk-site-footer');
  const footerBoundary = document.querySelector('.mk-site-footer__boundary');
  if (!page || page.classList.contains('dealers-page') || document.querySelector('.home-search-compact-button')) return;

  const compactButton = document.createElement('a');
  compactButton.className = 'mk-tag body home-search-compact-button';
  compactButton.href = 'catalog-groups.third.html';
  compactButton.setAttribute('aria-label', 'Открыть поиск по каталогу');
  compactButton.hidden = true;

  const compactLabel = document.createElement('span');
  compactLabel.className = 'home-search-compact-button__label';
  compactLabel.textContent = 'Поиск по каталогу';

  const compactIcon = document.createElement('img');
  compactIcon.src = 'assets/figma/search.svg';
  compactIcon.alt = '';

  compactButton.append(compactIcon, compactLabel);
  document.body.append(compactButton);

  let frame = 0;
  const update = () => {
    frame = 0;
    const viewportHeight = window.visualViewport?.height ?? document.documentElement.clientHeight;
    const footerRect = footer?.getBoundingClientRect();
    const boundaryRect = footerBoundary?.getBoundingClientRect();
    const footerVisible = footer
      ? footer.classList.contains('is-revealing')
        ? Boolean(boundaryRect && boundaryRect.top < viewportHeight && boundaryRect.bottom > 0)
        : Boolean(footerRect && footerRect.top < viewportHeight && footerRect.bottom > 0)
      : false;
    compactButton.hidden = !(mobileQuery.matches && window.scrollY >= viewportHeight && !footerVisible);
  };
  const requestUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  mobileQuery.addEventListener('change', requestUpdate);
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.visualViewport?.addEventListener('resize', requestUpdate);
  if (footer) new MutationObserver(requestUpdate).observe(footer, { attributes: true, attributeFilter: ['class', 'style'] });
  requestUpdate();
})();

/* Hide the header while the shared footer is visible. */
(function () {
  const header = [...document.querySelectorAll('.mk-topbar')]
    .find(candidate => !candidate.closest('.mk-system-component-preview'));
  const footer = document.querySelector('.mk-site-footer');
  const footerBoundary = document.querySelector('.mk-site-footer__boundary');
  if (!header || !footer) return;

  let frame = 0;
  const update = () => {
    frame = 0;
    const viewportHeight = window.visualViewport?.height ?? document.documentElement.clientHeight;
    const footerRect = footer.getBoundingClientRect();
    const boundaryRect = footerBoundary?.getBoundingClientRect();
    const isFooterVisible = footer.classList.contains('is-revealing')
      ? Boolean(boundaryRect && boundaryRect.top < viewportHeight && boundaryRect.bottom > 0)
      : footerRect.top < viewportHeight && footerRect.bottom > 0;
    // On short pages the footer can enter the viewport before any scrolling.
    const hasScrolledPastHeader = window.scrollY >= header.offsetHeight;
    header.classList.toggle('is-footer-visible', hasScrolledPastHeader && isFooterVisible);
  };
  const requestUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  };

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.visualViewport?.addEventListener('resize', requestUpdate);
  new MutationObserver(requestUpdate).observe(footer, { attributes: true, attributeFilter: ['class', 'style'] });
  requestUpdate();
})();
