import { escapeHtml } from '../components/html-escape.js';

function newsImagePath(file) {
  return file?.startsWith('https://') || file?.startsWith('/') ? file : `assets/figma/pages/${file}`;
}

/** Existing news DOM, templates, motion and responsive behavior. */
function createArticleParagraph(text, className = '') {
  const paragraph = document.createElement('p');
  if (className) paragraph.className = className;
  paragraph.textContent = text;
  return paragraph;
}

function createArticleHeading(text) {
  const heading = document.createElement('h2');
  heading.className = 'heading-3';
  heading.textContent = text;
  return heading;
}

function splitFirstSentence(text) {
  const match = text.match(/^(.+?[.!?…])(?:\s+|$)([\s\S]*)$/);
  return match ? [match[1], match[2]] : [text, ''];
}

function newsCardMarkup(story, layout, formatDate) {
  const date = `<time class="mk-card__meta" datetime="${escapeHtml(story.date)}">${formatDate(story)}</time>`;
  const indexDetails = '<span class="mk-tag label news-index-card__details"><span class="mk-tag__label">Подробнее</span></span>';
  const photo = story.image ? newsImagePath(story.image) : '';
  const heading = layout === 'spotlight' ? 'heading-2' : layout === 'index' ? 'heading-3' : 'mk-card__title';
  return `
    <a class="mk-card news-${layout}-card" href="masterkit-news-article.html?id=${encodeURIComponent(story.id)}">
      <div class="mk-card__body">
        <div class="mk-card__content">
          <h2 class="${heading}">${escapeHtml(story.title)}</h2>
          ${layout === 'index' ? `<p class="body news-index-card__preview">${escapeHtml(story.summary || story.detail || '')}</p>` : `<p class="body">${escapeHtml(story.summary || '')}</p>`}
        </div>
        ${layout === 'spotlight' ? '<span class="home-news-card__more label">Подробнее</span>' : ''}
        ${layout === 'index' ? `<div class="news-index-card__footer">${date}${indexDetails}</div>` : layout === 'spotlight' ? '' : `<div>${date}</div>`}
      </div>
      ${layout === 'lead' ? `<div class="news-lead-card__photo"><img class="mk-card__media" src="${escapeHtml(photo)}" alt=""></div>` : ''}
    </a>`;
}

function insertRelatedArticles(articleBody, stories, label, formatDate) {
  if (!stories.length) return;
  const related = document.createElement('nav');
  related.className = 'related news-index-related';
  related.setAttribute('aria-label', label);
  related.innerHTML = stories.map((story) => newsCardMarkup(story, 'index', formatDate)).join('');
  articleBody.after(related);
}

export function mountNews({ listing, article, categories, messages, dateConfig }) {
  const dateFormat = new Intl.DateTimeFormat(dateConfig.locale, dateConfig.options);
  const formatDate = (story) => dateFormat.format(new Date(story.date));
  const articleTitle = document.querySelector('[data-article-title]');
  if (articleTitle) {
    const { id, story, related = [] } = article;
    if (story) {
      const bodyParagraphs = [story.detail, ...(story.bodyParagraphs ?? [])].filter(Boolean);
      document.title = messages.pageTitle(story.title);
      const promoArticle = document.querySelector('[data-promo-article]');
      const isPromotion = story.category === 'promotions' && promoArticle;
      document.body.classList.toggle('promo-article-page', Boolean(isPromotion));
      const header = document.querySelector('.mk-topbar');
      header?.classList.toggle('on-dark', Boolean(isPromotion));
      header?.classList.toggle('on-light', !isPromotion);
      if (isPromotion) {
        document.querySelector('.article-title').hidden = true;
        document.querySelector('.article-body').hidden = true;
        promoArticle.hidden = false;
        promoArticle.querySelector('[data-promo-title]').textContent = story.title;
        promoArticle.querySelector('[data-promo-hero-image]').src = newsImagePath(story.promoImage ?? story.image);
        promoArticle.querySelector('[data-promo-meta]').textContent = messages.articleMeta(formatDate(story), categories[story.category]);
        promoArticle.querySelector('[data-promo-summary]').textContent = story.summary || '';
        const calloutTitle = promoArticle.querySelector('[data-promo-callout-title]');
        calloutTitle.textContent = story.title;
        promoArticle.querySelector('[data-promo-detail]').replaceChildren(
          calloutTitle,
          ...bodyParagraphs.map(text => createArticleParagraph(text, 'promo-article__copy'))
        );
        insertRelatedArticles(promoArticle.querySelector('.promo-article__body'), related, messages.relatedArticles, formatDate);
        return;
      }
      articleTitle.textContent = story.title;
      document.querySelector('[data-article-meta]').textContent =
        messages.articleMeta(categories[story.category], formatDate(story));
      const copy = document.querySelector('[data-article-copy]');
      const introText = story.summary || story.bodyParagraphs?.[0] || '';
      const remainingBodyParagraphs = story.summary ? (story.bodyParagraphs ?? []) : (story.bodyParagraphs ?? []).slice(1);
      const [leadSentence, leadRemainder] = splitFirstSentence(story.detail || '');
      copy.replaceChildren(
        ...(introText ? [createArticleParagraph(introText)] : []),
        ...(leadSentence ? [createArticleHeading(leadSentence)] : []),
        ...(leadRemainder ? [createArticleParagraph(leadRemainder)] : []),
        ...remainingBodyParagraphs.map(text => createArticleParagraph(text))
      );
      if (story.image) {
        const images = document.createElement('div');
        images.className = 'article-images';
        for (const file of new Set([story.image, story.articleImage].filter(Boolean))) {
          const image = document.createElement('img');
          image.src = newsImagePath(file);
          image.alt = '';
          images.append(image);
        }
        const textParagraphs = [...copy.querySelectorAll('p')];
        const imageAnchor = textParagraphs[1] || textParagraphs[0];
        if (imageAnchor) imageAnchor.after(images);
        else copy.append(images);
      }
      insertRelatedArticles(copy.closest('.article-body'), related, messages.relatedArticles, formatDate);
    } else if (id) {
      articleTitle.textContent = messages.notFound;
    }
    return;
  }

  const leads = document.querySelector('[data-news-leads]');
  if (!leads) return;
  const mobileHomeNews = document.querySelector('[data-news-home-carousel]');
  const index = document.querySelector('[data-news-index]');
  const indexShell = document.querySelector('[data-news-index-shell]');
  const indexLoadMore = document.querySelector('[data-news-load-more]');
  const indexLoadMoreToggle = document.querySelector('[data-news-load-more-toggle]');
  const spotlight = document.querySelector('[data-news-spotlight]');
  const slide = document.querySelector('[data-news-slide]');
  const position = document.querySelector('[data-news-position]');
  const indicator = document.querySelector('[data-news-indicator]');
  const indicatorThumb = document.querySelector('[data-news-indicator-thumb]');
  const status = document.querySelector('[data-news-status]');
  const filters = [...document.querySelectorAll('[data-news-filter]')];
  const spotlightStories = listing.spotlight;
  let slideIndex = 0;
  let indexExpanded = false;
  const loadMoreMotion = { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' };

  function getIndexRows() {
    const cards = [...index.querySelectorAll('.news-index-card')].filter((card) => card.getBoundingClientRect().height > 0);
    const rowTops = [];
    cards.forEach((card) => {
      const top = Math.round(card.getBoundingClientRect().top);
      if (!rowTops.some((rowTop) => Math.abs(rowTop - top) <= 1)) rowTops.push(top);
    });
    return { cards, rowTops: rowTops.sort((a, b) => a - b) };
  }

  function syncIndexCollapse() {
    if (!indexShell || !indexLoadMore || !indexLoadMoreToggle) return;
    const { cards, rowTops } = getIndexRows();
    const visibleRowCount = window.matchMedia('(max-width: 650px)').matches ? 4 : 2;
    const isCollapsible = rowTops.length > visibleRowCount;
    if (!isCollapsible) {
      indexExpanded = false;
      indexShell.classList.remove('has-more', 'is-expanded');
      indexShell.style.removeProperty('--news-index-collapsed-height');
      indexLoadMore.hidden = true;
      indexLoadMoreToggle.setAttribute('aria-expanded', 'false');
      return;
    }
    if (indexExpanded) {
      indexShell.classList.remove('has-more');
      indexLoadMore.hidden = true;
      return;
    }
    const lastVisibleRowTop = rowTops[visibleRowCount - 1];
    const lastVisibleRowCards = cards.filter((card) => Math.abs(Math.round(card.getBoundingClientRect().top) - lastVisibleRowTop) <= 1);
    const fadeHeight = parseFloat(getComputedStyle(indexShell).getPropertyValue('--mk-catalog-load-more-fade-height')) || 0;
    const fadeLift = window.matchMedia('(max-width: 650px)').matches
      ? parseFloat(getComputedStyle(indexShell).getPropertyValue('--mk-space-32')) || 0
      : 0;
    const indexTop = index.getBoundingClientRect().top;
    const lastVisibleRowBottom = Math.max(...lastVisibleRowCards.map((card) => card.getBoundingClientRect().bottom));
    const collapsedHeight = lastVisibleRowBottom + fadeHeight - fadeLift - indexTop;
    indexShell.style.setProperty('--news-index-collapsed-height', `${Math.max(0, collapsedHeight)}px`);
    indexShell.classList.add('has-more');
    indexLoadMore.hidden = false;
    indexLoadMoreToggle.setAttribute('aria-expanded', 'false');
  }

  async function revealMoreIndex() {
    if (!indexShell || !indexLoadMore || !indexLoadMoreToggle || indexLoadMoreToggle.disabled) return;
    indexLoadMoreToggle.disabled = true;
    const fromHeight = indexShell.getBoundingClientRect().height - indexLoadMore.getBoundingClientRect().height - parseFloat(getComputedStyle(indexLoadMore).marginBlockStart || '0');
    indexShell.style.blockSize = `${Math.max(0, fromHeight)}px`;
    indexShell.style.overflow = 'hidden';
    indexShell.classList.remove('has-more');
    indexShell.classList.add('is-expanded');
    indexExpanded = true;
    const toHeight = index.getBoundingClientRect().height;
    indexLoadMoreToggle.setAttribute('aria-expanded', 'true');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      indexShell.style.removeProperty('block-size');
      indexShell.style.removeProperty('overflow');
      indexLoadMore.hidden = true;
      indexLoadMoreToggle.disabled = false;
      return;
    }
    const finishReveal = () => {
      indexShell.style.removeProperty('block-size');
      indexShell.style.removeProperty('overflow');
      indexLoadMore.hidden = true;
      indexLoadMoreToggle.disabled = false;
    };
    const animation = indexShell.animate([{ blockSize: `${Math.max(0, fromHeight)}px` }, { blockSize: `${toHeight}px` }], loadMoreMotion);
    animation.addEventListener('finish', finishReveal, { once: true });
  }

  const homeNewsIds = ['winter-promo', 'service-promo', 'winter-check', 'packaging'];
  const homeNewsPresentation = {
    'winter-promo': {
      summary: 'До 31 декабря — специальные цены на детали для сезонного ТО.',
      image: 'assets/figma/pages/promo-detail-brake-portrait.png'
    },
    'service-promo': {
      summary: 'Как подготовить заявку от сервисной станции: указать автомобиль, перечень работ и артикулы, разделить срочные и плановые позиции. Рассказываем, какие данные помогут согласовать комплектность и условия поставки.',
      image: 'assets/figma/pages/tryon-service-daylight.png'
    },
    'winter-check': {
      summary: 'Пыльники ШРУСов, втулки стабилизатора, шаровые опоры и крепёж: что включить в список для диагностики перед холодным сезоном. Разбираем признаки износа и вопросы, которые стоит обсудить с мастером.',
      image: 'assets/figma/pages/tryon-winter-suspension.png'
    },
    packaging: {
      summary: 'Где найти артикул и номер партии, как сверить содержимое комплекта и какие фотографии сохранить до установки. Объясняем, какая информация понадобится при подборе детали или обращении в поддержку.',
      image: 'assets/figma/pages/tryon-packaging.png'
    }
  };

  function homeNewsCard(story) {
    const presentation = homeNewsPresentation[story.id] ?? {};
    const isPromotion = story.id === 'winter-promo';
    const media = isPromotion
      ? `<img class="mk-promo-card__media" src="${escapeHtml(presentation.image)}" alt="" loading="lazy">`
      : '';
    const body = `
      <div class="mk-card__body copy">
        <div class="home-news-card-copy">
          <h3 class="mk-card__title heading-3">${escapeHtml(story.title)}</h3>
          <p class="body">${escapeHtml(presentation.summary ?? story.summary ?? '')}</p>
        </div>
        <time class="mk-card__meta home-news-card__date label" datetime="${escapeHtml(story.date)}">${formatDate(story)}</time>
        <a class="mk-card__meta home-news-card__more label" href="masterkit-news-article.html?id=${encodeURIComponent(story.id)}">Подробнее</a>
      </div>`;
    return `<article class="mk-card mk-card--news home-news-card${isPromotion ? ' mk-promo-card' : ''}">${media}${body}</article>`;
  }

  function renderMobileHomeNews() {
    if (!mobileHomeNews) return;
    const storiesById = new Map([...listing.leads, ...(listing.indices.all ?? [])].map(story => [story.id, story]));
    const stories = homeNewsIds.map(id => storiesById.get(id)).filter(Boolean);
    if (!stories.length) {
      mobileHomeNews.replaceChildren();
      return;
    }
    mobileHomeNews.innerHTML = `
      <div class="home-news-carousel">
        <div class="home-news-grid mk-card-carousel" id="home-news-grid">
          ${stories.map(homeNewsCard).join('')}
        </div>
        <div class="home-news-slider-control mk-card-carousel__indicator" role="progressbar" aria-label="Положение в списке новостей" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="mk-card-carousel__thumb"></span></div>
      </div>`;

    const carousel = mobileHomeNews.querySelector('#home-news-grid');
    const control = mobileHomeNews.querySelector('.home-news-slider-control');
    const thumb = control?.querySelector('.mk-card-carousel__thumb');
    if (!carousel || !control || !thumb) return;

    const initialCards = [...carousel.children];
    initialCards.forEach((card) => {
      if (card.classList.contains('mk-promo-card')) return;
      const articleLink = card.querySelector('a[href^="masterkit-news-article.html?"]');
      const storyId = articleLink ? new URL(articleLink.href).searchParams.get('id') : null;
      const source = homeNewsPresentation[storyId]?.image;
      if (!source) return;
      const media = document.createElement('img');
      media.className = 'home-news-card__media';
      media.src = source;
      media.alt = '';
      media.loading = 'lazy';
      card.append(media);
    });
    initialCards.slice(0, 3).forEach((card) => carousel.append(card.cloneNode(true)));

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
  }

  function renderSpotlightSlider() {
    if (!slide || !spotlightStories.length) return;

    if (window.matchMedia('(min-width: 651px)').matches) {
      let desktopIndex = 0;
      let switching = false;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const fadePreviousProgress = () => {
        if (reducedMotion.matches || !indicatorThumb.classList.contains('is-progressing')) return;
        const fill = getComputedStyle(indicatorThumb, '::after').transform;
        const outgoing = indicatorThumb.cloneNode(false);
        outgoing.removeAttribute('data-news-indicator-thumb');
        outgoing.classList.replace('is-progressing', 'is-progress-leaving');
        outgoing.style.left = getComputedStyle(indicatorThumb).left;
        outgoing.style.setProperty('--mk-spotlight-outgoing-fill', fill);
        indicatorThumb.before(outgoing);
        const [fade] = outgoing.getAnimations();
        if (fade) fade.finished.then(() => outgoing.remove(), () => outgoing.remove());
        else outgoing.remove();
      };

      const renderDesktopSlide = async () => {
        const story = spotlightStories[desktopIndex];
        let panel = slide.firstElementChild;
        const previousPhoto = panel?.querySelector('.news-spotlight__photo');
        const photo = new Image();
        photo.className = 'news-spotlight__photo';
        photo.alt = '';
        photo.src = newsImagePath(story.spotlightImage ?? story.image);

        if (previousPhoto) {
          switching = true;
          await photo.decode().catch(() => {});
          if (photo.naturalWidth && !reducedMotion.matches) photo.classList.add('is-entering');
          panel.querySelector('.news-spotlight-card').remove();
        } else {
          panel = document.createElement('div');
          panel.className = 'news-spotlight-slide';
          slide.append(panel);
        }
        panel.append(photo);
        panel.insertAdjacentHTML('beforeend', newsCardMarkup(story, 'spotlight', formatDate));
        const [fade] = photo.getAnimations();
        const finishTransition = () => {
          previousPhoto?.remove();
          switching = false;
        };
        if (fade) fade.finished.then(finishTransition, finishTransition);
        else finishTransition();
        position.textContent = `${desktopIndex + 1}/${spotlightStories.length}`;
        position.setAttribute('aria-label', messages.slideLabel(desktopIndex + 1, spotlightStories.length, story.title));
        const thumbWidth = 100 / spotlightStories.length;
        fadePreviousProgress();
        indicatorThumb.style.setProperty('--mk-carousel-thumb-width', `${thumbWidth}%`);
        indicatorThumb.style.setProperty('--mk-carousel-thumb-offset', `${desktopIndex * thumbWidth}%`);
        indicatorThumb.classList.remove('is-progressing');
        void indicatorThumb.offsetWidth;
        indicatorThumb.classList.add('is-progressing');
        indicator.setAttribute('aria-valuenow', String(Math.round((desktopIndex / Math.max(1, spotlightStories.length - 1)) * 100)));
      };
      renderDesktopSlide();
      const spotlightAutoplayDelay = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-news-carousel-autoplay-delay')) * 1000;
      if (!reducedMotion.matches && spotlightStories.length > 1 && spotlightAutoplayDelay > 0) {
        window.setInterval(() => {
          if (switching || reducedMotion.matches || spotlight.hidden || spotlight.contains(document.activeElement)) return;
          desktopIndex = (desktopIndex + 1) % spotlightStories.length;
          renderDesktopSlide();
        }, spotlightAutoplayDelay);
      }
      return;
    }

    slide.innerHTML = spotlightStories.map((story) => `
      <div class="news-spotlight-slide">
        <img class="news-spotlight__photo" src="${escapeHtml(newsImagePath(story.spotlightImage ?? story.image))}" alt="" loading="lazy">
        ${newsCardMarkup(story, 'spotlight', formatDate)}
      </div>`).join('');

    if (spotlightStories.length > 1) {
      const slides = [...slide.children];
      const firstClone = slides[0].cloneNode(true);
      const lastClone = slides[slides.length - 1].cloneNode(true);
      firstClone.setAttribute('aria-hidden', 'true');
      lastClone.setAttribute('aria-hidden', 'true');
      slide.prepend(lastClone);
      slide.append(firstClone);
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let activeIndex = 0;
    let resetTimer = 0;

    const syncProgress = () => {
      frame = 0;
      const slideWidth = slide.clientWidth;
      const rawIndex = slideWidth ? Math.round(slide.scrollLeft / slideWidth) : activeIndex;
      const logicalIndex = rawIndex <= 0
        ? spotlightStories.length - 1
        : rawIndex >= spotlightStories.length + 1
          ? 0
          : Math.min(rawIndex - 1, spotlightStories.length - 1);
      const viewportRatio = 1 / spotlightStories.length;
      const progressRatio = spotlightStories.length > 1 ? logicalIndex / (spotlightStories.length - 1) : 0;
      const story = spotlightStories[logicalIndex];
      position.textContent = `${logicalIndex + 1}/${spotlightStories.length}`;
      position.setAttribute('aria-label', messages.slideLabel(logicalIndex + 1, spotlightStories.length, story.title));
      indicatorThumb.style.setProperty('--mk-carousel-thumb-width', `${viewportRatio * 100}%`);
      indicatorThumb.style.setProperty('--mk-carousel-thumb-offset', `${progressRatio * (100 - viewportRatio * 100)}%`);
      indicator.setAttribute('aria-valuenow', String(Math.round(progressRatio * 100)));
      if ((rawIndex <= 0 || rawIndex >= spotlightStories.length + 1) && !resetTimer) {
        resetTimer = window.setTimeout(() => {
          resetTimer = 0;
          activeIndex = rawIndex <= 0 ? spotlightStories.length - 1 : 0;
          slide.scrollTo({ left: slideWidth * (activeIndex + 1), behavior: 'auto' });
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
      slide.scrollTo({
        left: slide.clientWidth * (index + 1),
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      });
    };

    slide.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress);
    window.requestAnimationFrame(() => {
      slide.scrollLeft = spotlightStories.length > 1 ? slide.clientWidth : 0;
      syncProgress();
    });

    const spotlightAutoplayDelay = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-news-carousel-autoplay-delay')) * 1000;
    if (!reducedMotion.matches && spotlightStories.length > 1 && spotlightAutoplayDelay > 0) {
      window.setInterval(() => {
        if (spotlight.hidden || spotlight.contains(document.activeElement)) return;
        goTo(activeIndex === spotlightStories.length - 1 ? spotlightStories.length : activeIndex + 1);
      }, spotlightAutoplayDelay);
    }
  }

  function renderFilter(filter) {
    const all = filter === 'all';
    const matching = listing.indices[filter] || [];
    leads.hidden = spotlight.hidden = !all;
    index.innerHTML = matching.map((story) => newsCardMarkup(story, 'index', formatDate)).join('');
    indexExpanded = false;
    syncIndexCollapse();
    status.textContent = all ? messages.allPublications : messages.categoryCount(matching.length);
    for (const button of filters) {
      const active = button.dataset.newsFilter === filter;
      button.classList.toggle('mk-tag--active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  leads.innerHTML = listing.leads.map((story) => newsCardMarkup(story, 'lead', formatDate)).join('');
  renderMobileHomeNews();
  filters.forEach((button) => {
    button.addEventListener('click', () => renderFilter(button.dataset.newsFilter));
  });
  indexLoadMoreToggle?.addEventListener('click', revealMoreIndex);
  window.addEventListener('resize', syncIndexCollapse);
  renderSpotlightSlider();
  const requestedCategory = new URLSearchParams(location.search).get('category');
  const initialFilter = filters.find(button => button.dataset.newsFilter === requestedCategory);
  renderFilter(initialFilter?.dataset.newsFilter ?? 'all');

  // Match the scroll progress of the full-width Philosophy block.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const distance = parseFloat(getComputedStyle(spotlight).getPropertyValue('--mk-parallax-max-offset')) || 0;
  let parallaxFrame = 0;

  function updateParallax() {
    parallaxFrame = 0;
    if (reducedMotion.matches || spotlight.hidden) {
      spotlight.style.removeProperty('--mk-parallax-offset');
      return;
    }

    const rect = spotlight.getBoundingClientRect();
    const progress = Math.min(Math.max((window.innerHeight - rect.top) / (window.innerHeight + rect.height), 0), 1);
    spotlight.style.setProperty('--mk-parallax-offset', `${(0.5 - progress) * distance}px`);
  }

  function requestParallaxUpdate() {
    if (!parallaxFrame) parallaxFrame = window.requestAnimationFrame(updateParallax);
  }

  window.addEventListener('scroll', requestParallaxUpdate, { passive: true });
  window.addEventListener('resize', requestParallaxUpdate);
  reducedMotion.addEventListener('change', requestParallaxUpdate);
  new ResizeObserver(requestParallaxUpdate).observe(spotlight);
  requestParallaxUpdate();
}
