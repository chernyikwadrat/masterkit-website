(function () {
  const carousel = document.querySelector('#home-news-grid');
  const control = document.querySelector('.home-news-slider-control');
  const thumb = control?.querySelector('.mk-card-carousel__thumb');
  if (!carousel || !control || !thumb) return;

  const newsImagePath = (file) => file?.startsWith('https://') || file?.startsWith('/')
    ? file
    : file ? `assets/figma/pages/${file}` : '';
  const hydrateHomeNewsFromCms = (snapshot) => {
    try {
      const stories = snapshot;
      const cards = [...carousel.children];
      if (!stories.length) {
        cards.forEach(card => { card.hidden = true; });
        carousel.hidden = true;
        if (control) control.hidden = true;
        return;
      }
      carousel.hidden = false;
      if (control) control.hidden = false;
      stories.forEach((story, index) => {
        const card = cards[index];
        if (!card) return;
        const title = card.querySelector('.mk-card__title');
        const summary = card.querySelector('.home-news-card-copy .body');
        const date = card.querySelector('.home-news-card__date');
        const link = card.querySelector('.home-news-card__more');
        const image = newsImagePath(story.homeImage || story.image);
        if (title) title.textContent = story.title;
        if (summary) summary.textContent = story.summary || story.detail || '';
        if (date) { date.dateTime = story.date; date.textContent = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${story.date}T00:00:00Z`)); }
        if (link) link.href = `masterkit-news-article.html?id=${encodeURIComponent(story.id)}`;
        const isPromotion = story.layout === 'promotion' || story.category === 'promotions';
        card.classList.toggle('mk-promo-card', isPromotion);
        let media = card.querySelector('.mk-promo-card__media');
        if (isPromotion) card.querySelector('.home-news-card__media')?.remove();
        else card.querySelector('.mk-promo-card__media')?.remove();
        if (isPromotion && image && !media) {
          media = document.createElement('img');
          media.className = 'mk-promo-card__media';
          media.alt = '';
          media.loading = 'lazy';
          card.prepend(media);
        }
        if (!card.classList.contains('mk-promo-card') && image && !card.querySelector('.home-news-card__media')) {
          media = document.createElement('img');
          media.className = 'home-news-card__media';
          media.alt = '';
          media.loading = 'lazy';
          card.append(media);
        }
        if (media && image) media.src = image;
      });
      cards.forEach((card, index) => { card.hidden = index >= stories.length; });
    } catch (error) {
      console.error('MasterKit homepage news hydration failed', error);
    }
  };
  const storeReady = window.masterkitNewsStoreReady ?? import('./src/infrastructure/repositories/browser/news-repository.js')
    .then(({ readNewsStoriesSnapshot }) => readNewsStoriesSnapshot());
  window.masterkitNewsStoreReady = storeReady;
  Promise.all([storeReady, import('./src/domain/rules/news-home.js')])
    .then(([snapshot, { selectHomeNews }]) => hydrateHomeNewsFromCms(selectHomeNews(snapshot)))
    .catch(error => console.error('MasterKit homepage news hydration failed', error));
  const initialCards = [...carousel.children];
  initialCards.slice(0, 3).forEach((card) => {
    carousel.append(card.cloneNode(true));
  });

  let frame = 0;
  let locationSearchReached = false;
  const syncProgress = () => {
    frame = 0;
    const maxScroll = Math.max(0, carousel.scrollWidth - carousel.clientWidth);
    const viewportRatio = carousel.scrollWidth ? Math.min(1, carousel.clientWidth / carousel.scrollWidth) : 1;
    const progressRatio = maxScroll ? Math.min(1, carousel.scrollLeft / maxScroll) : 0;
    thumb.style.setProperty('--mk-carousel-thumb-width', `${viewportRatio * 100}%`);
    thumb.style.setProperty('--mk-carousel-thumb-offset', `${progressRatio * (100 - viewportRatio * 100)}%`);
    control.setAttribute('aria-valuenow', String(Math.round(progressRatio * 100)));
  };
  const scheduleProgress = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(syncProgress);
  };

  carousel.addEventListener('scroll', scheduleProgress, { passive: true });
  window.addEventListener('resize', scheduleProgress);
  window.requestAnimationFrame(syncProgress);

})();

(function () {
  const carousel = document.querySelector('.home-about-mobile-slider');
  const control = document.querySelector('.home-about-mobile-slider-control');
  const thumb = control?.querySelector('.mk-card-carousel__thumb');
  if (!carousel || !control || !thumb) return;

  const slides = [...carousel.children];
  const slideCount = slides.length;
  if (slideCount < 2) return;

  const loopSlide = slides[0].cloneNode(true);
  loopSlide.setAttribute('aria-hidden', 'true');
  carousel.append(loopSlide);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let activeIndex = 0;
  let resetTimer = 0;
  let autoAdvance = 0;

  const syncProgress = () => {
    frame = 0;
    const slideWidth = carousel.clientWidth;
    const rawIndex = slideWidth ? Math.round(carousel.scrollLeft / slideWidth) : activeIndex;
    const logicalIndex = rawIndex >= slideCount ? 0 : Math.min(rawIndex, slideCount - 1);
    const viewportRatio = 1 / slideCount;
    const progressRatio = slideCount > 1 ? logicalIndex / (slideCount - 1) : 0;
    thumb.style.setProperty('--mk-carousel-thumb-width', `${viewportRatio * 100}%`);
    thumb.style.setProperty('--mk-carousel-thumb-offset', `${progressRatio * (100 - viewportRatio * 100)}%`);
    control.setAttribute('aria-valuenow', String(Math.round(progressRatio * 100)));

    if (rawIndex >= slideCount && !resetTimer) {
      resetTimer = window.setTimeout(() => {
        resetTimer = 0;
        activeIndex = 0;
        carousel.scrollTo({ left: 0, behavior: 'auto' });
        scheduleProgress();
      }, reducedMotion.matches ? 0 : 420);
    }
  };
  const scheduleProgress = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(syncProgress);
  };
  const goTo = (index) => {
    activeIndex = index;
    carousel.scrollTo({
      left: carousel.clientWidth * index,
      behavior: reducedMotion.matches ? 'auto' : 'smooth'
    });
  };
  const advance = () => goTo(activeIndex === slideCount - 1 ? slideCount : activeIndex + 1);
  const startAutoAdvance = () => {
    if (autoAdvance || reducedMotion.matches) return;
    autoAdvance = window.setInterval(advance, 4200);
  };
  const stopAutoAdvance = () => {
    if (!autoAdvance) return;
    window.clearInterval(autoAdvance);
    autoAdvance = 0;
  };

  carousel.addEventListener('scroll', scheduleProgress, { passive: true });
  window.addEventListener('resize', scheduleProgress);
  carousel.scrollTo({ left: 0, behavior: 'auto' });
  window.requestAnimationFrame(syncProgress);

  if ('IntersectionObserver' in window) {
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) startAutoAdvance();
      else stopAutoAdvance();
    }, { threshold: 0.15 });
    visibilityObserver.observe(carousel);
  } else {
    startAutoAdvance();
  }
})();

(function () {
  // The shared controller owns disclosure states and motion. Reserve layout space
  // separately so opening, switching or closing a panel never moves the next section.
  const group = document.querySelector('.home-accordions');
  if (!group) return;
  let lastWidth = 0;
  const reserveHeight = () => {
    const width = group.getBoundingClientRect().width;
    if (!width) return;
    lastWidth = width;
    const measure = group.cloneNode(true);
    measure.classList.remove('home-scroll-reveal-item');
    measure.setAttribute('data-home-accordion-measure', '');
    measure.setAttribute('aria-hidden', 'true');
    measure.inert = true;
    measure.style.width = `${width}px`;
    measure.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    const items = [...measure.querySelectorAll(':scope > details')];
    items.forEach((item) => {
      item.open = false;
      item.classList.remove('is-open', 'is-pending');
      const panel = item.querySelector('.mk-disclosure-panel');
      if (panel) {
        panel.removeAttribute('style');
        panel.hidden = false;
      }
    });
    group.after(measure);
    let height = 0;
    items.forEach((item) => {
      item.open = true;
      height = Math.max(height, measure.getBoundingClientRect().height);
      item.open = false;
    });
    measure.remove();
    group.style.setProperty('--mk-home-accordion-reserved-height', `${Math.ceil(height)}px`);
  };
  reserveHeight();
  new ResizeObserver(() => {
    if (group.getBoundingClientRect().width !== lastWidth) reserveHeight();
  }).observe(group);
  document.fonts.ready.then(reserveHeight);
  document.fonts.addEventListener('loadingdone', reserveHeight);
})();

(function () {
  const desktopQuery = window.matchMedia('(min-width: 1024px)');
  const mobileHeaderQuery = window.matchMedia('(max-width: 650px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.home-hero');
  const header = hero?.querySelector('.mk-topbar');
  const page = document.querySelector('.home-page');
  if (!hero || !header || !page) return;

  const revealTargets = [
    '.home-catalog',
    '.home-about',
    '.home-club',
    '.home-news',
    '.home-cta',
    '.home-footer'
  ];
  let observer;
  let countersObserver;
  let scheduled = false;
  let lastScrollY = window.scrollY;
  let headerHidden = false;
  let headerStuck = false;
  // Keep the header in its original hero state until the first screen is
  // completely passed. The hero owns the viewport-height boundary; subtracting
  // the header height would make the sticky state appear too early.
  let stickyThreshold = hero.offsetHeight;
  let pendingDirection = 0;
  let scrollIntent = 0;
  let headerDirectionTimer;
  let headerCrossingTimer;
  let rootStyle = getComputedStyle(document.documentElement);

  const readNumberToken = (name, fallback) => {
    const value = Number.parseFloat(rootStyle.getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  };

  const readTimeToken = (name, fallback) => {
    const value = rootStyle.getPropertyValue(name).trim();
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed)) return fallback;
    return value.endsWith('ms') ? parsed : parsed * 1000;
  };

  const clearHeaderDirectionTimer = () => {
    if (!headerDirectionTimer) return;
    window.clearTimeout(headerDirectionTimer);
    headerDirectionTimer = undefined;
  };

  const clearHeaderCrossingTimer = () => {
    if (!headerCrossingTimer) return;
    window.clearTimeout(headerCrossingTimer);
    headerCrossingTimer = undefined;
  };

  const applyHeaderVisibility = (isPastHero) => {
    header.classList.toggle('is-home-header-stuck', isPastHero);
    header.classList.toggle('is-home-header-hidden', isPastHero && headerHidden);
  };

  const getRevealItems = (section) => {
    if (section.matches('.home-catalog')) return [
      section.querySelector('.home-catalog-heading'),
      ...section.querySelectorAll('.home-catalog-tags .mk-tag'),
      ...section.querySelectorAll('.home-catalog-mosaic .tile:not(.tile--space)'),
      section.querySelector('.home-catalog-link')
    ];
    if (section.matches('.home-about')) return [
      section.querySelector('.home-about-kicker'),
      section.querySelector('.home-about-heading'),
      section.querySelector('.home-about-media'),
      section.querySelector('.home-about-copy'),
      ...section.querySelectorAll('.home-stat'),
      section.querySelector('.home-accordions')
    ];
    if (section.matches('.home-club')) return [
      section.querySelector('.home-club-top'),
      section.querySelector('.home-club-content'),
      section.querySelector('.home-club-link')
    ];
    if (section.matches('.home-news')) return [
      section.querySelector('.home-news-kicker'),
      section.querySelector('.home-news-heading'),
      ...section.querySelectorAll('.home-news-card')
    ];
    if (section.matches('.home-cta')) return [
      section.querySelector('h2'),
      section.querySelector('.home-cta-search')
    ];
    if (section.matches('.home-footer')) return [
      section.querySelector('.home-footer-brand'),
      section.querySelector('.home-footer-contacts'),
      section.querySelector('.home-footer-products'),
      section.querySelector('.home-footer-policies'),
      section.querySelector('.home-footer-bottom'),
      section.querySelector('.home-footer-disclaimer')
    ];
    return [];
  };

  const startCounters = (section) => {
    section.querySelectorAll('.home-stat strong').forEach((counter) => {
      if (counter.dataset.counterStarted === 'true') return;
      const textNode = Array.from(counter.childNodes).find((node) => node.nodeType === Node.TEXT_NODE);
      const source = textNode?.textContent.trim() || '';
      const match = source.match(/^(\d+)(.*)$/);
      if (!match) return;
      const target = Number.parseInt(match[1], 10);
      const suffix = match[2];
      if (!Number.isFinite(target)) return;
      counter.dataset.counterStarted = 'true';
      if (!textNode) return;
      const render = (value) => { textNode.textContent = `${value}${suffix}`; };
      if (reducedMotionQuery.matches) {
        render(target);
        return;
      }
      const start = performance.now();
      const duration = readTimeToken('--mk-motion-scroll-reveal', 600);
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - ((1 - progress) ** 3);
        render(Math.round(target * eased));
        if (progress < 1) window.requestAnimationFrame(tick);
        else render(target);
      };
      render(0);
      window.requestAnimationFrame(tick);
    });
  };

  const prepareRevealItems = (section) => {
    const delayValue = getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-scroll-reveal-delay').trim();
    const delay = Number.parseFloat(delayValue) * (delayValue.endsWith('ms') ? 1 : 1000);
    getRevealItems(section).filter(Boolean).forEach((item, index) => {
      item.classList.add('home-scroll-reveal-item');
      item.classList.toggle('home-scroll-reveal-media', item.matches('.home-about-media, .home-news-card'));
      item.style.setProperty('--mk-home-scroll-reveal-item-delay', `${Math.min(index, 4) * delay}ms`);
    });
  };

  const updateHeader = () => {
    scheduled = false;
    if (mobileHeaderQuery.matches) {
      const currentScrollY = window.scrollY;
      const hysteresis = readNumberToken('--mk-home-header-sticky-hysteresis', 24);
      const stickyLead = readNumberToken('--mk-home-header-sticky-lead', 16);
      const wasPastHero = headerStuck;
      if (!headerStuck) {
        stickyThreshold = Math.max(hero.offsetHeight - stickyLead, 0);
        if (currentScrollY >= stickyThreshold) headerStuck = true;
      }
      if (headerStuck && currentScrollY <= Math.max(hero.offsetHeight - hysteresis, 0)) headerStuck = false;
      const isPastHero = headerStuck;
      const delta = currentScrollY - lastScrollY;
      const direction = delta > 0 ? 1 : delta < 0 ? -1 : 0;
      const threshold = readNumberToken('--mk-home-header-scroll-threshold', 8);
      const delay = readTimeToken('--mk-home-header-scroll-delay', 120);

      if (!wasPastHero && isPastHero && direction > 0) {
        clearHeaderDirectionTimer();
        headerHidden = true;
        pendingDirection = 0;
        scrollIntent = 0;
        clearHeaderCrossingTimer();
        header.classList.add('is-home-header-crossing');
        headerCrossingTimer = window.setTimeout(() => {
          headerCrossingTimer = undefined;
          header.classList.remove('is-home-header-crossing');
        }, readTimeToken('--mk-motion-header', 360));
      }

      if (!isPastHero) {
        clearHeaderDirectionTimer();
        headerHidden = false;
        pendingDirection = 0;
        scrollIntent = 0;
      } else if (direction) {
        if (direction !== pendingDirection) {
          clearHeaderDirectionTimer();
          pendingDirection = direction;
          scrollIntent = 0;
        }
        scrollIntent += Math.abs(delta);
        if (scrollIntent >= threshold && !headerDirectionTimer && (direction > 0) !== headerHidden) {
          headerDirectionTimer = window.setTimeout(() => {
            headerDirectionTimer = undefined;
            if (pendingDirection !== direction || scrollIntent < threshold || !mobileHeaderQuery.matches) return;
            headerHidden = direction > 0;
            scrollIntent = 0;
            applyHeaderVisibility(headerStuck);
          }, delay);
        }
      }

      applyHeaderVisibility(headerStuck);
      lastScrollY = currentScrollY;
      return;
    }
    if (!desktopQuery.matches) {
      clearHeaderDirectionTimer();
      headerHidden = false;
      headerStuck = false;
      pendingDirection = 0;
      scrollIntent = 0;
      header.classList.remove('is-home-header-stuck', 'is-home-header-hidden');
      return;
    }
    const currentScrollY = window.scrollY;
    const hysteresis = readNumberToken('--mk-home-header-sticky-hysteresis', 24);
    const wasPastHero = headerStuck;
    if (!headerStuck) {
      stickyThreshold = hero.offsetHeight;
      if (currentScrollY >= stickyThreshold) headerStuck = true;
    }
    if (headerStuck && currentScrollY <= Math.max(stickyThreshold - hysteresis, 0)) headerStuck = false;
    const isPastHero = headerStuck;
    const delta = currentScrollY - lastScrollY;
    const direction = delta > 0 ? 1 : delta < 0 ? -1 : 0;
    const threshold = readNumberToken('--mk-home-header-scroll-threshold', 8);
    const delay = readTimeToken('--mk-home-header-scroll-delay', 120);

    // Do not briefly reveal the sticky header while crossing the hero boundary
    // in the downward direction. The delayed response is kept for ordinary
    // direction changes after the header is already past the first screen.
    if (!wasPastHero && isPastHero && direction > 0) {
      clearHeaderDirectionTimer();
      headerHidden = true;
      pendingDirection = 0;
      scrollIntent = 0;
    }

    if (!isPastHero) {
      clearHeaderDirectionTimer();
      headerHidden = false;
      pendingDirection = 0;
      scrollIntent = 0;
    } else if (direction) {
      if (direction !== pendingDirection) {
        clearHeaderDirectionTimer();
        pendingDirection = direction;
        scrollIntent = 0;
      }
      scrollIntent += Math.abs(delta);
      if (scrollIntent >= threshold && !headerDirectionTimer && (direction > 0) !== headerHidden) {
        headerDirectionTimer = window.setTimeout(() => {
          headerDirectionTimer = undefined;
          if (pendingDirection !== direction || scrollIntent < threshold || !desktopQuery.matches) return;
          headerHidden = direction > 0;
          scrollIntent = 0;
          applyHeaderVisibility(headerStuck);
        }, delay);
      }
    }

    applyHeaderVisibility(isPastHero);
    lastScrollY = currentScrollY;
  };

  const requestHeaderUpdate = () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(updateHeader);
  };

  const stopReveals = () => {
    observer?.disconnect();
    observer = undefined;
    countersObserver?.disconnect();
    countersObserver = undefined;
    page.classList.remove('has-home-scroll-motion');
    page.classList.remove('is-home-reveal-ready');
    page.classList.remove('is-home-reveal-hydrating');
    document.querySelectorAll('.home-scroll-reveal').forEach((element) => element.classList.remove('home-scroll-reveal', 'is-in-view'));
    document.querySelectorAll('.home-scroll-reveal-item').forEach((element) => {
      element.classList.remove('home-scroll-reveal-item', 'home-scroll-reveal-media');
      element.style.removeProperty('--mk-home-scroll-reveal-item-delay');
    });
  };

  const startReveals = () => {
    stopReveals();
    const stats = page.querySelector('.home-stats');
    if (stats && !reducedMotionQuery.matches) {
      // Count when the numbers themselves enter the viewport, on every screen size.
      countersObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          startCounters(entry.target);
          countersObserver.unobserve(entry.target);
        });
      }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
      countersObserver.observe(stats);
    }
    if (!desktopQuery.matches || reducedMotionQuery.matches) return;
    const targets = revealTargets.map((selector) => document.querySelector(selector)).filter(Boolean);
    targets.forEach((element) => {
      prepareRevealItems(element);
      element.classList.add('home-scroll-reveal');
    });
    page.classList.add('has-home-scroll-motion');
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in-view');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    targets.forEach((element) => observer.observe(element));

    const revealRestoredViewport = () => {
      const viewportHeight = window.innerHeight;
      targets.forEach((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < viewportHeight) {
          element.classList.add('is-in-view');
        }
      });
    };

    page.classList.add('is-home-reveal-hydrating');
    revealRestoredViewport();
    window.requestAnimationFrame(() => {
      revealRestoredViewport();
      page.classList.remove('is-home-reveal-hydrating');
      page.classList.add('is-home-reveal-ready');
    });
  };

  const resetHeaderOnViewportChange = () => {
    rootStyle = getComputedStyle(document.documentElement);
    clearHeaderDirectionTimer();
    headerHidden = false;
    headerStuck = false;
    stickyThreshold = hero.offsetHeight;
    pendingDirection = 0;
    scrollIntent = 0;
    lastScrollY = window.scrollY;
    updateHeader();
    startReveals();
  };
  desktopQuery.addEventListener('change', resetHeaderOnViewportChange);
  mobileHeaderQuery.addEventListener('change', resetHeaderOnViewportChange);
  reducedMotionQuery.addEventListener('change', startReveals);
  window.addEventListener('scroll', requestHeaderUpdate, { passive: true });
  window.addEventListener('resize', requestHeaderUpdate);
  updateHeader();
  startReveals();
})();

(function () {
  const mobileQuery = window.matchMedia('(max-width: 650px)');
  const searchGroup = document.querySelector('.home-hero-search-group');
  const hero = document.querySelector('.home-hero');
  const locationSearch = document.querySelector('.home-cta');
  if (!searchGroup || !hero) return;

  let frame = 0;
  const compactButton = document.createElement('button');
  compactButton.type = 'button';
  compactButton.className = 'mk-tag body home-search-compact-button';
  const compactLabel = document.createElement('span');
  compactLabel.className = 'home-search-compact-button__label';
  compactLabel.textContent = 'Поиск по каталогу';
  compactButton.append(compactLabel);
  const compactIcon = document.createElement('img');
  compactIcon.src = 'assets/figma/search.svg';
  compactIcon.alt = '';
  compactButton.prepend(compactIcon);
  compactButton.setAttribute('aria-label', 'Развернуть поиск по каталогу');
  compactButton.hidden = true;
  document.body.append(compactButton);
  compactButton.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  const update = () => {
    frame = 0;
    const heroPassed = hero.getBoundingClientRect().bottom <= 0;
    const locationSearchVisible = locationSearch
      && getComputedStyle(locationSearch).display !== 'none'
      && (() => {
        const bounds = locationSearch.getBoundingClientRect();
        return bounds.top < window.innerHeight;
      })();
    if (locationSearchVisible) locationSearchReached = true;
    const footer = document.querySelector('.mk-site-footer');
    const footerVisible = footer && footer.getBoundingClientRect().top < window.innerHeight;
    compactButton.hidden = !(mobileQuery.matches && heroPassed && !locationSearchReached && !footerVisible);
  };
  const requestUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  mobileQuery.addEventListener('change', requestUpdate);
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  requestUpdate();
})();

(function () {
  // Keep the mobile scroll path free of per-frame image transforms. The large
  // hero bitmap is still rendered with the same static crop; only the desktop
  // presentation uses the dynamic background/object-position motion.
  const parallaxViewportQuery = window.matchMedia('(min-width: 651px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.home-hero');
  const club = document.querySelector('.home-club');
  const aboutMedia = document.querySelector('.home-about-media');
  if (!hero || !club || !aboutMedia) return;

  let frame = 0;
  const readNumberToken = (name, fallback) => {
    const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  };

  const updateParallax = () => {
    frame = 0;
    if (!parallaxViewportQuery.matches || reducedMotionQuery.matches) {
      hero.style.removeProperty('--mk-home-hero-parallax-offset');
      club.style.removeProperty('--mk-home-club-parallax-offset');
      aboutMedia.style.removeProperty('--mk-home-about-parallax-offset');
      return;
    }

    const factor = readNumberToken('--mk-home-parallax-factor', 0);
    const maxOffset = readNumberToken('--mk-parallax-max-offset', 0);
    const heroOffset = Math.max(-maxOffset, Math.min(maxOffset, window.scrollY * factor * -1));
    const clubOffset = Math.max(-maxOffset, Math.min(maxOffset, club.getBoundingClientRect().top * factor));
    const aboutOffset = Math.max(-maxOffset, Math.min(maxOffset, aboutMedia.getBoundingClientRect().top * factor));
    hero.style.setProperty('--mk-home-hero-parallax-offset', `${heroOffset}px`);
    club.style.setProperty('--mk-home-club-parallax-offset', `${clubOffset}px`);
    aboutMedia.style.setProperty('--mk-home-about-parallax-offset', `${aboutOffset}px`);
  };

  const requestParallaxUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(updateParallax);
  };

  parallaxViewportQuery.addEventListener('change', requestParallaxUpdate);
  reducedMotionQuery.addEventListener('change', requestParallaxUpdate);
  window.addEventListener('scroll', requestParallaxUpdate, { passive: true });
  window.addEventListener('resize', requestParallaxUpdate);
  requestParallaxUpdate();
})();

(function () {
  const mosaic = document.querySelector('.home-catalog-mosaic');
  if (!mosaic) return;

  const desktopQuery = window.matchMedia('(min-width: 1024px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let cursorSearchCleanup;

  const setupCursorSearch = () => {
    cursorSearchCleanup?.();
    if (!desktopQuery.matches || reducedMotionQuery.matches) return;

    const searchLink = document.createElement('a');
    searchLink.className = 'mk-tag mk-cursor-action home-catalog-cursor-search';
    searchLink.href = 'catalog-groups.third.html';
    searchLink.setAttribute('aria-label', 'Подобрать деталь');
    searchLink.textContent = 'Подобрать деталь';
    document.body.append(searchLink);

    let pointerFrame = 0;
    let repositionTimer = 0;
    let showTimer = 0;
    let hoveredTile = null;
    let placement = '';
    let latestPointerEvent;

    const hide = () => {
      window.clearTimeout(showTimer);
      showTimer = 0;
      hoveredTile = null;
      searchLink.classList.remove('is-visible');
    };

    const setPosition = (event, tile) => {
      const gap = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-catalog-cursor-gap'));
      const { width, height } = searchLink.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      const tileRect = tile?.getBoundingClientRect();
      const anchorX = tileRect ? tileRect.left + tileRect.width / 2 : event.clientX;
      const anchorY = tileRect ? tileRect.top + tileRect.height / 2 : event.clientY;
      const horizontalOrder = anchorX <= viewportWidth / 2 ? ['right', 'left'] : ['left', 'right'];
      const verticalOrder = anchorY <= viewportHeight / 2 ? ['bottom', 'top'] : ['top', 'bottom'];
      const candidate = (horizontal, vertical) => ({
        placement: `${horizontal}-${vertical}`,
        x: horizontal === 'right' ? event.clientX + gap : event.clientX - width - gap,
        y: vertical === 'bottom' ? event.clientY + gap : event.clientY - height - gap
      });
      const candidates = [
        candidate(horizontalOrder[0], verticalOrder[0]),
        candidate(horizontalOrder[0], verticalOrder[1]),
        candidate(horizontalOrder[1], verticalOrder[0]),
        candidate(horizontalOrder[1], verticalOrder[1])
      ];
      const position = candidates.find(({ x, y }) => (
        x >= 0 && y >= 0 && x + width <= viewportWidth && y + height <= viewportHeight
      )) || {
        placement: 'clamped',
        x: Math.min(Math.max(event.clientX + gap, 0), Math.max(viewportWidth - width, 0)),
        y: Math.min(Math.max(event.clientY + gap, 0), Math.max(viewportHeight - height, 0))
      };

      if (position.placement !== placement) {
        placement = position.placement;
        searchLink.classList.add('is-repositioning');
        window.clearTimeout(repositionTimer);
        repositionTimer = window.setTimeout(() => {
          searchLink.classList.remove('is-repositioning');
          repositionTimer = 0;
        }, Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-fast')) * 1000);
      }
      searchLink.style.setProperty('--mk-cursor-x', `${position.x}px`);
      searchLink.style.setProperty('--mk-cursor-y', `${position.y}px`);
    };

    const handlePointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      latestPointerEvent = event;
      if (pointerFrame) return;
      pointerFrame = window.requestAnimationFrame(() => {
        pointerFrame = 0;
        const currentEvent = latestPointerEvent;
        if (!currentEvent) return;
        const hoveredElement = document.elementFromPoint(currentEvent.clientX, currentEvent.clientY);
        const tile = hoveredElement?.closest('.home-catalog-mosaic .tile:not(.tile--space)');
        setPosition(currentEvent, tile);
        if (!tile || hoveredElement?.closest('.home-catalog-cursor-search')) {
          hide();
          return;
        }
        if (searchLink.classList.contains('is-visible')) {
          hoveredTile = tile;
          return;
        }
        if (hoveredTile === tile && showTimer) return;
        window.clearTimeout(showTimer);
        hoveredTile = tile;
        const delay = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-search-state')) * 1000;
        showTimer = window.setTimeout(() => {
          showTimer = 0;
          if (hoveredTile === tile && tile.isConnected) searchLink.classList.add('is-visible');
        }, Number.isFinite(delay) ? delay : 0);
      });
    };

    document.addEventListener('pointermove', handlePointerMove);
    cursorSearchCleanup = () => {
      document.removeEventListener('pointermove', handlePointerMove);
      window.cancelAnimationFrame(pointerFrame);
      window.clearTimeout(repositionTimer);
      window.clearTimeout(showTimer);
      searchLink.remove();
    };
  };

  mosaic.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile:not(.tile--space)');
    if (tile) window.location.href = 'catalog-groups.third.html';
  });

  mosaic.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const tile = event.target.closest('.tile:not(.tile--space)');
    if (!tile || event.target !== tile) return;
    event.preventDefault();
    window.location.href = 'catalog-groups.third.html';
  });

  desktopQuery.addEventListener('change', setupCursorSearch);
  reducedMotionQuery.addEventListener('change', setupCursorSearch);
  setupCursorSearch();
})();
