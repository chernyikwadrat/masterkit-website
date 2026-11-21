(function () {
  const section = document.querySelector('#philosophy');
  const image = section?.querySelector('.philosophy-image');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const watchMedia = (query, handler) => {
    if (typeof query.addEventListener === 'function') query.addEventListener('change', handler);
    else if (typeof query.addListener === 'function') query.addListener(handler);
  };

  if (!section || !image) return;

  const rootStyles = getComputedStyle(document.documentElement);
  const distance = parseFloat(rootStyles.getPropertyValue('--mk-parallax-max-offset')) || 0;
  let frame = 0;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  const update = () => {
    frame = 0;
    const sectionRect = section.getBoundingClientRect();
    const progress = clamp(
      (window.innerHeight - sectionRect.top) / (window.innerHeight + sectionRect.height),
      0,
      1
    );
    const offset = reducedMotion.matches ? 0 : (0.5 - progress) * distance;
    image.style.setProperty('--mk-parallax-offset', `${offset}px`);
  };

  const requestUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  watchMedia(reducedMotion, event => {
    if (event.matches) {
      image.style.setProperty('--mk-parallax-offset', '0px');
    }
    else requestUpdate();
  });
  requestUpdate();
})();

(function () {
  const carousel = document.querySelector('#partner-cards');
  const control = document.querySelector('.partner-slider-control');
  const thumb = control?.querySelector('.mk-card-carousel__thumb');
  if (!carousel || !control || !thumb) return;

  let frame = 0;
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
  const carousel = document.querySelector('#partner-cards');
  const tags = Array.from(document.querySelectorAll('.region-tag[data-partner-type]'));
  if (!carousel || !tags.length) return;

  const partnerSets = {
    wholesale: [
      ['AD MIKADO', 'Контактные данные будут добавлены после подтверждения.'],
      ['АВТОРУСЬ ЛОГИСТИКА', 'Регион и точки продаж уточняются.'],
      ['АвтоСпутник', 'Регион и точки продаж уточняются.']
    ],
    retail: [
      ['AD MIKADO', 'Подбор деталей для розничных клиентов уточняется.'],
      ['АВТОРУСЬ ЛОГИСТИКА', 'Точки продаж и условия заказа уточняются.'],
      ['АвтоСпутник', 'Регион и формат розничной покупки уточняются.']
    ],
    marketplaces: [
      ['Wildberries', 'Официальная витрина MasterKit.'],
      ['Ozon', 'Официальная витрина MasterKit.'],
      ['MasterKit', 'Онлайн-каталог продукции готовится к запуску.']
    ]
  };

  const renderCards = (type) => {
    const cards = partnerSets[type] || partnerSets.wholesale;
    const cardsForTwoScrolls = [...cards, ...cards, ...cards, ...cards];
    carousel.innerHTML = cardsForTwoScrolls.map(([name, description]) => (
      `<article class="partner-card"><strong class="heading-3">${name}</strong><p class="body body--tight">${description}</p></article>`
    )).join('');
    carousel.scrollLeft = 0;
    carousel.dispatchEvent(new Event('scroll'));
  };

  tags.forEach((tag) => {
    tag.addEventListener('click', () => {
      const type = tag.dataset.partnerType;
      tags.forEach((item) => {
        const active = item === tag;
        item.classList.toggle('mk-tag--active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderCards(type);
    });
  });

  renderCards('wholesale');
})();

(function () {
  const page = document.querySelector('.about-page');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!page) return;

  const watchMedia = (query, handler) => {
    if (typeof query.addEventListener === 'function') query.addEventListener('change', handler);
    else if (typeof query.addListener === 'function') query.addListener(handler);
  };

  const revealTargets = [
    {
      section: document.querySelector('#about-brand'),
      items: ['.media-column', '.content-column']
    },
    {
      section: document.querySelector('#quality'),
      items: ['.media-column', '.quality-heading', '.accordion']
    },
    {
      section: document.querySelector('#partners'),
      items: ['.partner-label', '.partner-content']
    },
    {
      section: document.querySelector('.numbers-label')?.closest('.split-section'),
      items: ['.numbers-label', '.numbers-list']
    },
    {
      section: document.querySelector('#contact'),
      items: ['.contact-brand', '.contact-content']
    }
  ].filter(({ section }) => section);
  const numbersSection = document.querySelector('.numbers-list')?.closest('.split-section');

  const readTimeToken = (name, fallback) => {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed)) return fallback;
    return value.endsWith('ms') ? parsed : parsed * 1000;
  };

  const startCounters = (section) => {
    section?.querySelectorAll('.numbers-list .stat-number').forEach((counter) => {
      if (counter.dataset.counterStarted === 'true') return;
      const textNode = Array.from(counter.childNodes).find((node) => node.nodeType === Node.TEXT_NODE);
      const source = textNode?.textContent.trim() || '';
      const match = source.match(/^(\d+)(.*)$/);
      if (!match || !textNode) return;

      const target = Number.parseInt(match[1], 10);
      const suffix = match[2];
      if (!Number.isFinite(target)) return;

      counter.dataset.counterStarted = 'true';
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
      };

      render(0);
      window.requestAnimationFrame(tick);
    });
  };

  let observer;

  const clearReveals = () => {
    observer?.disconnect();
    observer = undefined;
    page.classList.remove('has-about-scroll-motion', 'is-about-reveal-ready', 'is-about-reveal-hydrating');
    page.querySelectorAll('.about-scroll-reveal').forEach((section) => section.classList.remove('about-scroll-reveal', 'is-in-view'));
    page.querySelectorAll('.about-scroll-reveal-item').forEach((item) => {
      item.classList.remove('about-scroll-reveal-item');
      item.style.removeProperty('--mk-about-scroll-reveal-item-delay');
    });
  };

  const startReveals = () => {
    clearReveals();
    if (reducedMotionQuery.matches) return;

    const sections = revealTargets.map(({ section, items }) => {
      const revealItems = items.flatMap((selector) => Array.from(section.querySelectorAll(`:scope > ${selector}`))).filter(Boolean);
      revealItems.forEach((item, index) => {
        item.classList.add('about-scroll-reveal-item');
        item.style.setProperty('--mk-about-scroll-reveal-item-delay', `calc(var(--mk-motion-scroll-reveal-delay) * ${index})`);
      });
      section.classList.add('about-scroll-reveal');
      return section;
    });

    page.classList.add('has-about-scroll-motion');
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in-view');
        if (entry.target === numbersSection) startCounters(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });

    sections.forEach((section) => observer.observe(section));
    page.classList.add('is-about-reveal-hydrating');
    const revealRestoredViewport = () => {
      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          section.classList.add('is-in-view');
          if (section === numbersSection) startCounters(section);
        }
      });
    };
    revealRestoredViewport();
    window.requestAnimationFrame(() => {
      revealRestoredViewport();
      page.classList.remove('is-about-reveal-hydrating');
      page.classList.add('is-about-reveal-ready');
    });
  };

  watchMedia(reducedMotionQuery, startReveals);
  startReveals();
})();
