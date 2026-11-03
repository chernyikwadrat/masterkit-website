(function () {
  // Homepage disclosures use the shared native `.accordion details` contract.
  // `masterkit-components.js` owns their state, motion and accessibility.
})();

(function () {
  const hero = document.querySelector('.home-hero');
  const heroImage = hero?.querySelector(':scope > img');
  const heroTitle = hero?.querySelector('[data-hero-title]');
  const currentNode = hero?.querySelector('[data-hero-current]');
  const totalNode = hero?.querySelector('[data-hero-total]');
  const controls = [...(hero?.querySelectorAll('[data-hero-direction]') || [])];
  if (!hero || !heroImage || !heroTitle || !currentNode || !totalNode || controls.length === 0) return;

  const slides = [
    { image: 'assets/figma/home/raw_image_7.png', title: ['Запчасти для', 'современных', 'автомобилей'] },
    { image: 'assets/figma/home/hero-assembled.png', title: ['Первая новинка наших', 'электрических', 'компонентов'] },
    { image: 'assets/figma/home/raw_image_12.png', title: ['Компоненты для систем', 'двигателя', 'автомобилей'] },
    { image: 'assets/figma/home/raw_image_8.png', title: ['Надёжные электрические', 'компоненты', 'для авто'] },
    { image: 'assets/figma/home/raw_image_18.png', title: ['Технологии для систем', 'автомобилей', 'и подвески'] }
  ];
  let activeIndex = 1;
  let transitionTimer = 0;
  let autoplayTimer = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const readTimeToken = (name, fallback) => {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const match = value.match(/^([\d.]+)(ms|s)$/);
    if (!match) return fallback;
    return Number(match[1]) * (match[2] === 's' ? 1000 : 1);
  };
  const transitionDuration = readTimeToken('--mk-motion-hero-slide', 360);
  const slideInterval = readTimeToken('--mk-motion-hero-slide-interval', 5000);
  totalNode.textContent = String(slides.length);

  const renderTitle = (lines) => {
    heroTitle.replaceChildren();
    const titleLines = document.createElement('span');
    titleLines.className = 'home-hero-title-lines';
    lines.forEach((line) => {
      const titleLine = document.createElement('span');
      titleLine.className = 'home-hero-title-line';
      titleLine.textContent = line;
      titleLines.append(titleLine);
    });
    heroTitle.append(titleLines);
  };

  const applySlide = (index) => {
    const slide = slides[index];
    heroImage.src = slide.image;
    heroImage.alt = slide.title.join(' ');
    renderTitle(slide.title);
    currentNode.textContent = String(activeIndex + 1);
  };

  const scheduleAutoplay = () => {
    window.clearTimeout(autoplayTimer);
    autoplayTimer = window.setTimeout(() => {
      renderSlide(activeIndex + 1);
    }, slideInterval);
  };

  const renderSlide = (index) => {
    activeIndex = (index + slides.length) % slides.length;
    window.clearTimeout(transitionTimer);
    if (reducedMotion) {
      applySlide(activeIndex);
      scheduleAutoplay();
      return;
    }
    hero.classList.add('is-hero-transitioning');
    transitionTimer = window.setTimeout(() => {
      applySlide(activeIndex);
      window.requestAnimationFrame(() => hero.classList.remove('is-hero-transitioning'));
    }, transitionDuration / 2);
    scheduleAutoplay();
  };

  controls.forEach((control) => control.addEventListener('click', () => {
    renderSlide(activeIndex + (control.dataset.heroDirection === 'next' ? 1 : -1));
  }));
  scheduleAutoplay();
})();

(function () {
  const mosaic = document.querySelector('.home-catalog-mosaic');
  if (!mosaic) return;

  mosaic.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile:not(.tile--space)');
    if (tile) window.location.href = 'catalog-search.html';
  });

  mosaic.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const tile = event.target.closest('.tile:not(.tile--space)');
    if (!tile || event.target !== tile) return;
    event.preventDefault();
    window.location.href = 'catalog-search.html';
  });
})();
