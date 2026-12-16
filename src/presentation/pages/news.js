import { escapeHtml } from '../components/html-escape.js';
import { selectHomeNews } from '../../domain/rules/news-home.js';
import { newsImagePath, newsCardMarkup } from './news/card-markup.js';
import { renderNewsArticle } from './news/article.js';
import { renderSpotlightSlider } from './news/spotlight-slider.js';

export function mountNews({ listing, article, categories, messages, dateConfig }) {
  const dateFormat = new Intl.DateTimeFormat(dateConfig.locale, dateConfig.options);
  const formatDate = (story) => dateFormat.format(new Date(story.date));
  const articleTitle = document.querySelector('[data-article-title]');
  if (articleTitle) return renderNewsArticle({ articleTitle, article, categories, messages, formatDate });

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
  let indexExpanded = false;
  const loadMoreMotion = { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' };

  function getIndexRows() {
    const cards = [...index.querySelectorAll('.news-index-card')].filter(
      (card) => card.getBoundingClientRect().height > 0
    );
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
    const lastVisibleRowCards = cards.filter(
      (card) => Math.abs(Math.round(card.getBoundingClientRect().top) - lastVisibleRowTop) <= 1
    );
    const fadeHeight =
      parseFloat(getComputedStyle(indexShell).getPropertyValue('--mk-catalog-load-more-fade-height')) || 0;
    const fadeLift = window.matchMedia('(max-width: 650px)').matches
      ? parseFloat(getComputedStyle(indexShell).getPropertyValue('--mk-space-32')) || 0
      : 0;
    const indexTop = index.getBoundingClientRect().top;
    const lastVisibleRowBottom = Math.max(
      ...lastVisibleRowCards.map((card) => card.getBoundingClientRect().bottom)
    );
    const collapsedHeight = lastVisibleRowBottom + fadeHeight - fadeLift - indexTop;
    indexShell.style.setProperty('--news-index-collapsed-height', `${Math.max(0, collapsedHeight)}px`);
    indexShell.classList.add('has-more');
    indexLoadMore.hidden = false;
    indexLoadMoreToggle.setAttribute('aria-expanded', 'false');
  }

  async function revealMoreIndex() {
    if (!indexShell || !indexLoadMore || !indexLoadMoreToggle || indexLoadMoreToggle.disabled) return;
    indexLoadMoreToggle.disabled = true;
    const fromHeight =
      indexShell.getBoundingClientRect().height -
      indexLoadMore.getBoundingClientRect().height -
      parseFloat(getComputedStyle(indexLoadMore).marginBlockStart || '0');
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
    const animation = indexShell.animate(
      [{ blockSize: `${Math.max(0, fromHeight)}px` }, { blockSize: `${toHeight}px` }],
      loadMoreMotion
    );
    animation.addEventListener('finish', finishReveal, { once: true });
  }

  function homeNewsCard(story) {
    const isPromotion = story.layout === 'promotion' || story.category === 'promotions';
    const image = story.homeImage ?? story.image;
    const media = isPromotion
      ? `<img class="mk-promo-card__media" src="${escapeHtml(newsImagePath(image))}" alt="" loading="lazy">`
      : '';
    const body = `
      <div class="mk-card__body copy">
        <div class="home-news-card-copy">
          <h3 class="mk-card__title heading-3">${escapeHtml(story.title)}</h3>
          <p class="body">${escapeHtml(story.summary ?? story.detail ?? '')}</p>
        </div>
        <time class="mk-card__meta home-news-card__date label" datetime="${escapeHtml(story.date)}">${formatDate(story)}</time>
        <a class="mk-card__meta home-news-card__more label" href="masterkit-news-article.html?id=${encodeURIComponent(story.id)}">Подробнее</a>
      </div>`;
    return `<article class="mk-card mk-card--news home-news-card${isPromotion ? ' mk-promo-card' : ''}">${media}${body}</article>`;
  }

  function renderMobileHomeNews() {
    if (!mobileHomeNews) return;
    const storiesById = new Map(
      [...listing.leads, ...(listing.indices.all ?? [])].map((story) => [story.id, story])
    );
    const stories = selectHomeNews([...storiesById.values()]);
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
      const sourceStory = storiesById.get(storyId);
      const source = newsImagePath(sourceStory?.homeImage ?? sourceStory?.image);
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
      const viewportRatio = carousel.scrollWidth
        ? Math.min(1, carousel.clientWidth / carousel.scrollWidth)
        : 1;
      const progressRatio = maxScroll ? Math.min(1, carousel.scrollLeft / maxScroll) : 0;
      thumb.style.setProperty('--mk-carousel-thumb-width', `${viewportRatio * 100}%`);
      thumb.style.setProperty(
        '--mk-carousel-thumb-offset',
        `${progressRatio * (100 - viewportRatio * 100)}%`
      );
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
  renderSpotlightSlider({
    slide,
    spotlight,
    spotlightStories,
    position,
    indicator,
    indicatorThumb,
    messages,
    formatDate,
  });
  const requestedCategory = new URLSearchParams(location.search).get('category');
  const initialFilter = filters.find((button) => button.dataset.newsFilter === requestedCategory);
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
    const progress = Math.min(
      Math.max((window.innerHeight - rect.top) / (window.innerHeight + rect.height), 0),
      1
    );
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
