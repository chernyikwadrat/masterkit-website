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

/* Shared responsive behavior for the canonical .mk-topbar. */
(function () {
  const mobileBreakpoint = window.matchMedia('(max-width: 1023px)');

  if (document.querySelector('.mk-menu-toggle')) return;

  document.querySelectorAll('.mk-topbar').forEach((header, index) => {
    const navigation = header.querySelector('.mk-nav');
    if (!navigation) return;

    const toggle = document.createElement('button');
    const menu = document.createElement('div');
    const menuId = `mk-mobile-menu-${index + 1}`;
    const menuNavigation = navigation.cloneNode(true);
    const search = header.querySelector('.mk-search');

    toggle.className = 'mk-menu-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', menuId);
    toggle.setAttribute('aria-label', 'Открыть навигацию');
    toggle.innerHTML = '<span class="mk-menu-toggle__lines" aria-hidden="true"></span>';

    menu.className = 'mk-mobile-menu';
    menu.classList.toggle('mk-mobile-menu--on-dark', header.classList.contains('on-dark'));
    menu.id = menuId;
    menu.hidden = true;
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'true');
    menu.setAttribute('aria-label', 'Основная навигация');
    menuNavigation.className = 'mk-mobile-menu__nav';
    menu.append(menuNavigation);

    if (search) {
      const mobileSearch = search.cloneNode(true);
      mobileSearch.className = 'mk-mobile-menu__search';
      menu.append(mobileSearch);
    }

    header.append(toggle);
    document.body.append(menu);

    const close = ({ restoreFocus = false } = {}) => {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Открыть навигацию');
      menu.classList.remove('is-open');
      document.body.classList.remove('mk-mobile-menu-open');
      window.setTimeout(() => { if (!toggle.matches('[aria-expanded="true"]')) menu.hidden = true; }, 200);
      if (restoreFocus) toggle.focus();
    };

    const open = () => {
      menu.hidden = false;
      window.requestAnimationFrame(() => menu.classList.add('is-open'));
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Закрыть навигацию');
      document.body.classList.add('mk-mobile-menu-open');
      menu.querySelector('a')?.focus();
    };

    toggle.addEventListener('click', () => toggle.getAttribute('aria-expanded') === 'true' ? close() : open());
    menu.addEventListener('click', event => { if (event.target.closest('a')) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') close({ restoreFocus: true }); });
    mobileBreakpoint.addEventListener('change', event => { if (!event.matches) close(); });
  });
})();

/* Shared desktop header visibility follows the homepage interaction: after
   the initial position, downward scroll hides the fixed header and upward
   scroll reveals it again on every secondary page. */
(function () {
  const page = document.querySelector('body:not(.home-page)');
  const header = page?.querySelector(':scope > .mk-topbar');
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
    header.classList.toggle('is-shared-header-hiding', isStickyHeaderViewport && isScrolled && (headerHidden || headerHidePending));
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
    const threshold = readNumberToken('--mk-home-header-scroll-threshold', 8);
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

/* Local design-system inspection layer. It is available on local/file builds
   and can be explicitly enabled in another environment with ?dev=1. */
(function () {
  if (window.__mkDevLayerInitialized === 2) return;
  window.__mkDevLayerInitialized = 2;
  const isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:';
  const params = new URLSearchParams(window.location.search);
  if (!isLocal || !params.has('dev')) return;

  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = 'masterkit-dev.css?v=14';
  document.head.append(style);

  const storageKey = 'masterkit-dev-layer';
  const toggle = document.createElement('button');
  const inspector = document.createElement('aside');
  const gridOverlay = document.createElement('div');
  const candidateSelector = 'a,button,input,textarea,select,details,summary,article,form,[role],div,section,header,footer,nav,p,span,strong,small,em,b,i,h1,h2,h3,h4,h5,h6,label';
  const textOnlyTags = new Set(['P', 'SPAN', 'STRONG', 'SMALL', 'EM', 'B', 'I', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LABEL']);
  let inspected = null;
  let inspectorHovered = false;
  let hoverTimer = null;
  let hideTimer = null;
  let enabled = window.localStorage.getItem(storageKey) === 'on';
  let ruleCache = null;

  toggle.className = 'mk-dev-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-pressed', String(enabled));
  toggle.textContent = enabled ? 'DEV слой: вкл.' : 'DEV слой: выкл.';
  gridOverlay.className = `mk-dev-grid${enabled ? ' is-visible' : ''}`;
  gridOverlay.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 6; index += 1) {
    const column = document.createElement('span');
    column.className = 'mk-dev-grid__column';
    gridOverlay.append(column);
  }
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    window.localStorage.setItem(storageKey, enabled ? 'on' : 'off');
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? 'DEV слой: вкл.' : 'DEV слой: выкл.';
    gridOverlay.classList.toggle('is-visible', enabled);
    refreshCandidates();
    if (!enabled) hideInspector();
  });

  inspector.className = 'mk-dev-inspector';
  inspector.setAttribute('aria-live', 'polite');
  inspector.addEventListener('pointerenter', () => {
    inspectorHovered = true;
    if (hideTimer) window.clearTimeout(hideTimer);
  });
  inspector.addEventListener('pointerleave', () => {
    inspectorHovered = false;
    hideInspector();
  });
  document.body.append(gridOverlay, toggle, inspector);

  function hideInspector() {
    if (hoverTimer) window.clearTimeout(hoverTimer);
    if (hideTimer) window.clearTimeout(hideTimer);
    if (inspected) inspected.classList.remove('mk-dev-inspected', 'mk-dev-unbound');
    inspected = null;
    inspector.classList.remove('is-visible');
  }

  function inspectElement(element) {
    if (inspected === element) return;
    if (inspected) inspected.classList.remove('mk-dev-inspected', 'mk-dev-unbound');
    inspected = element;
    inspected.classList.add('mk-dev-inspected');
    renderInspector(element);
    const rect = element.getBoundingClientRect();
    const rootStyles = getComputedStyle(document.documentElement);
    const space = parseFloat(rootStyles.getPropertyValue('--mk-space-8')) || 0;
    const panelWidth = parseFloat(rootStyles.getPropertyValue('--mk-dev-panel-width')) || window.innerWidth;
    const panelHeight = inspector.offsetHeight;
    const left = Math.min(Math.max(space, rect.left), window.innerWidth - panelWidth - space);
    inspector.style.left = `${Math.max(space, left)}px`;
    inspector.style.top = `${Math.min(Math.max(space, rect.bottom), window.innerHeight - panelHeight - space)}px`;
    inspector.classList.add('is-visible');
    if (!componentFor(element)) element.classList.add('mk-dev-unbound');
  }

  function isDevElement(element) {
    return element.closest('.mk-dev-toggle, .mk-dev-inspector') || /^(SCRIPT|STYLE|LINK|HTML|BODY)$/.test(element.tagName);
  }

  function refreshCandidates() {
    document.querySelectorAll('.mk-dev-candidate').forEach(element => element.classList.remove('mk-dev-candidate'));
    if (!enabled) return;
    document.querySelectorAll(candidateSelector).forEach(element => {
      if (isDevElement(element) || componentFor(element)) return;
      element.classList.add('mk-dev-candidate');
    });
  }

  function collectRules() {
    if (ruleCache) return ruleCache;
    ruleCache = [];
    Array.from(document.styleSheets).forEach(sheet => {
      let rules;
      try { rules = sheet.cssRules; } catch (error) { return; }
      Array.from(rules || []).forEach(rule => {
        if (rule.type === CSSRule.STYLE_RULE) ruleCache.push(rule);
      });
    });
    return ruleCache;
  }

  function componentFor(element) {
    const current = componentNode(element);
    return current ? componentContract(current) : null;
  }

  function isCanonicalClass(name) {
    return !/-page$/.test(name) && (/^mk-(?!dev-)/.test(name) || /^(home|catalog|about|search|section)-/.test(name) || componentAliases[name]);
  }

  const componentAliases = {
    'partner-card': '.mk-card',
    'contact-card': '.mk-card',
    'news-tile': '.mk-card',
    'related-card': '.mk-card',
    'market-card': '.mk-card',
    'warranty-card': '.mk-card',
    'promo-callout': '.mk-card',
    'home-news-card': '.mk-card',
    'home-button': '.mk-button',
    'home-catalog-link': '.mk-button',
    'home-club-link': '.mk-button',
    'search-mode-tag': '.mk-tag',
    'home-disclosure': '.mk-disclosure'
  };

  function componentContract(element) {
    const explicit = element.dataset.mkComponent || element.dataset.component;
    if (explicit) return `[${explicit}]`;
    const canonical = Array.from(element.classList || []).find(isCanonicalClass);
    return canonical ? (componentAliases[canonical] || `.${canonical}`) : null;
  }

  function componentNode(element) {
    let current = element;
    while (current && current !== document.body) {
      const explicit = current.dataset.mkComponent || current.dataset.component;
      const canonical = Array.from(current.classList || []).find(isCanonicalClass);
      if (explicit || canonical) return current;
      current = current.parentElement;
    }
    return null;
  }

  refreshCandidates();
  new MutationObserver(refreshCandidates).observe(document.body, { childList: true, subtree: true });

  function tokensFor(element) {
    const tokens = new Set();
    const inline = element.getAttribute('style') || '';
    (inline.match(/--mk-[a-z0-9-]+/gi) || []).forEach(token => tokens.add(token));
    collectRules().forEach(rule => {
      let matches = false;
      try { matches = element.matches(rule.selectorText); } catch (error) { return; }
      if (!matches) return;
      (rule.cssText.match(/--mk-[a-z0-9-]+/gi) || []).forEach(token => tokens.add(token));
    });
    return Array.from(tokens).sort();
  }

  function tokenForProperty(element, property) {
    let current = element;
    while (current && current !== document.body.parentElement) {
      const inline = current.style && current.style.getPropertyValue(property);
      const inlineMatch = inline && inline.match(/var\((--mk-[a-z0-9-]+)/i);
      if (inlineMatch) return inlineMatch[1];
      for (const rule of collectRules()) {
        const matches = ruleMatchesElement(rule, current);
        if (!matches) continue;
        const declaration = rule.style && rule.style.getPropertyValue(property);
        const match = declaration && declaration.match(/var\((--mk-[a-z0-9-]+)/i);
        if (match) return match[1];
      }
      current = current.parentElement;
    }
    return null;
  }

  function ruleMatchesElement(rule, element) {
    if (!rule.selectorText) return false;
    try {
      return Array.from(document.querySelectorAll(rule.selectorText)).includes(element);
    } catch (error) {
      try { return element.matches(rule.selectorText); } catch (fallbackError) { return false; }
    }
  }

  function renderInspector(element) {
    const component = componentContract(componentNode(element) || element);
    const isTextLayer = textOnlyTags.has(element.tagName);
    inspector.innerHTML = '';
    const kicker = document.createElement('p');
    kicker.className = 'mk-dev-inspector__kicker';
    kicker.textContent = isTextLayer ? 'Текстовый стиль' : 'Design system';
    inspector.append(kicker);
    inspector.append(row('Компонент', component ? `да · ${component}` : 'нет')); 
    inspector.append(row('Элемент', element.tagName.toLowerCase()));
    inspector.append(row('Padding', paddingStyle(element)));
    if (isTextLayer) {
      inspector.append(row('Текстовый стиль', textStyleClass(element)));
    }
  }

  function paddingStyle(element) {
    const computed = getComputedStyle(element);
    const values = ['top', 'right', 'bottom', 'left'].map(side => computed.getPropertyValue(`padding-${side}`).trim());
    const tokens = new Set();
    const collect = declaration => {
      (declaration.match(/var\((--mk-[a-z0-9-]+)/gi) || []).forEach(token => tokens.add(token.replace(/^var\(/i, '')));
    };
    const inline = element.getAttribute('style') || '';
    collect(inline);
    collectRules().forEach(rule => {
      if (!ruleMatchesElement(rule, element)) return;
      ['padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'padding-inline', 'padding-block'].forEach(property => {
        collect(rule.style && rule.style.getPropertyValue(property));
      });
    });
    const tokenLabel = tokens.size ? ` · ${Array.from(tokens).join(', ')}` : '';
    return `${values.join(' / ')}${tokenLabel}`;
  }

  function textStyleClass(element) {
    const classes = Array.from(element.classList || []).filter(name => !/^mk-dev-/.test(name));
    if (classes.length) return classes.map(name => `.${name}`).join(' ');
    const typographyProperties = ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing'];
    let matched = '';
    let matchedSpecificity = -1;
    for (const rule of collectRules()) {
      const selector = matchingSelectorForRule(rule, element);
      if (!selector) continue;
      if (!typographyProperties.some(property => rule.style && rule.style.getPropertyValue(property))) continue;
      const specificity = selectorSpecificity(selector);
      if (specificity >= matchedSpecificity) {
        matched = selector;
        matchedSpecificity = specificity;
      }
    }
    return matched || 'класс не найден';
  }

  function matchingSelectorForRule(rule, element) {
    if (!rule.selectorText) return '';
    const selectors = rule.selectorText.split(',').map(selector => selector.trim()).filter(Boolean);
    for (const selector of selectors) {
      try {
        if (Array.from(document.querySelectorAll(selector)).includes(element)) return selector;
      } catch (error) {
        try { if (element.matches(selector)) return selector; } catch (fallbackError) {}
      }
    }
    return '';
  }

  function selectorSpecificity(selector) {
    const ids = (selector.match(/#[a-z0-9_-]+/gi) || []).length;
    const classes = (selector.match(/\.[a-z0-9_-]+|\[[^\]]+\]|:(?!:)[a-z-]+/gi) || []).length;
    const elements = (selector.replace(/#[a-z0-9_-]+|\.[a-z0-9_-]+|\[[^\]]+\]|:[a-z-]+/gi, '').match(/[a-z][a-z0-9-]*/gi) || []).length;
    return ids * 100 + classes * 10 + elements;
  }

  function row(label, value) {
    const wrapper = document.createElement('div');
    wrapper.className = 'mk-dev-inspector__row';
    const title = document.createElement('span');
    title.className = 'mk-dev-inspector__label';
    title.textContent = label;
    const content = document.createElement('code');
    content.textContent = value;
    wrapper.append(title, content);
    return wrapper;
  }

  document.addEventListener('pointerover', event => {
    const rawElement = event.target;
    if (!(rawElement instanceof Element)) return;
    if (!enabled || inspectorHovered || rawElement.closest('.mk-dev-toggle, .mk-dev-inspector')) return;
    const element = textOnlyTags.has(rawElement.tagName) ? rawElement : (componentNode(rawElement) || rawElement);
    if (element.closest('.mk-dev-toggle, .mk-dev-inspector')) return;
    if (event.relatedTarget instanceof Element && element.contains(event.relatedTarget)) return;
    if (inspected === element) return;
    if (hideTimer) window.clearTimeout(hideTimer);
    if (hoverTimer) window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(() => inspectElement(element), 220);
  });
  document.addEventListener('pointerout', event => {
    if (!enabled || !inspected || inspectorHovered || event.relatedTarget === inspector || event.relatedTarget === toggle) return;
    if (event.relatedTarget instanceof Element && event.relatedTarget.closest('.mk-dev-inspector, .mk-dev-toggle')) return;
    /* Keep the last inspected object visible while the pointer travels between
       the object and the action panel. A new stable pointerover replaces it. */
    if (hideTimer) window.clearTimeout(hideTimer);
  });
})();
