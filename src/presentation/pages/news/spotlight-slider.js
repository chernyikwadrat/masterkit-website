import { escapeHtml } from '../../components/html-escape.js';
import { newsImagePath, newsCardMarkup } from './card-markup.js';

export function renderSpotlightSlider({
  slide,
  spotlight,
  spotlightStories,
  position,
  indicator,
  indicatorThumb,
  messages,
  formatDate,
}) {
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
      if (fade)
        fade.finished.then(
          () => outgoing.remove(),
          () => outgoing.remove()
        );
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
      position.setAttribute(
        'aria-label',
        messages.slideLabel(desktopIndex + 1, spotlightStories.length, story.title)
      );
      const thumbWidth = 100 / spotlightStories.length;
      fadePreviousProgress();
      indicatorThumb.style.setProperty('--mk-carousel-thumb-width', `${thumbWidth}%`);
      indicatorThumb.style.setProperty('--mk-carousel-thumb-offset', `${desktopIndex * thumbWidth}%`);
      indicatorThumb.classList.remove('is-progressing');
      void indicatorThumb.offsetWidth;
      indicatorThumb.classList.add('is-progressing');
      indicator.setAttribute(
        'aria-valuenow',
        String(Math.round((desktopIndex / Math.max(1, spotlightStories.length - 1)) * 100))
      );
    };
    renderDesktopSlide();
    const spotlightAutoplayDelay =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--mk-news-carousel-autoplay-delay')
      ) * 1000;
    if (!reducedMotion.matches && spotlightStories.length > 1 && spotlightAutoplayDelay > 0) {
      window.setInterval(() => {
        if (
          switching ||
          reducedMotion.matches ||
          spotlight.hidden ||
          spotlight.contains(document.activeElement)
        )
          return;
        desktopIndex = (desktopIndex + 1) % spotlightStories.length;
        renderDesktopSlide();
      }, spotlightAutoplayDelay);
    }
    return;
  }

  slide.innerHTML = spotlightStories
    .map(
      (story) => `
      <div class="news-spotlight-slide">
        <img class="news-spotlight__photo" src="${escapeHtml(newsImagePath(story.spotlightImage ?? story.image))}" alt="" loading="lazy">
        ${newsCardMarkup(story, 'spotlight', formatDate)}
      </div>`
    )
    .join('');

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
    const logicalIndex =
      rawIndex <= 0
        ? spotlightStories.length - 1
        : rawIndex >= spotlightStories.length + 1
          ? 0
          : Math.min(rawIndex - 1, spotlightStories.length - 1);
    const viewportRatio = 1 / spotlightStories.length;
    const progressRatio = spotlightStories.length > 1 ? logicalIndex / (spotlightStories.length - 1) : 0;
    const story = spotlightStories[logicalIndex];
    position.textContent = `${logicalIndex + 1}/${spotlightStories.length}`;
    position.setAttribute(
      'aria-label',
      messages.slideLabel(logicalIndex + 1, spotlightStories.length, story.title)
    );
    indicatorThumb.style.setProperty('--mk-carousel-thumb-width', `${viewportRatio * 100}%`);
    indicatorThumb.style.setProperty(
      '--mk-carousel-thumb-offset',
      `${progressRatio * (100 - viewportRatio * 100)}%`
    );
    indicator.setAttribute('aria-valuenow', String(Math.round(progressRatio * 100)));
    if ((rawIndex <= 0 || rawIndex >= spotlightStories.length + 1) && !resetTimer) {
      resetTimer = window.setTimeout(
        () => {
          resetTimer = 0;
          activeIndex = rawIndex <= 0 ? spotlightStories.length - 1 : 0;
          slide.scrollTo({ left: slideWidth * (activeIndex + 1), behavior: 'auto' });
          scheduleProgress();
        },
        reducedMotion.matches ? 0 : 420
      );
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
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  };

  slide.addEventListener('scroll', scheduleProgress, { passive: true });
  window.addEventListener('resize', scheduleProgress);
  window.requestAnimationFrame(() => {
    slide.scrollLeft = spotlightStories.length > 1 ? slide.clientWidth : 0;
    syncProgress();
  });

  const spotlightAutoplayDelay =
    parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--mk-news-carousel-autoplay-delay')
    ) * 1000;
  if (!reducedMotion.matches && spotlightStories.length > 1 && spotlightAutoplayDelay > 0) {
    window.setInterval(() => {
      if (spotlight.hidden || spotlight.contains(document.activeElement)) return;
      goTo(activeIndex === spotlightStories.length - 1 ? spotlightStories.length : activeIndex + 1);
    }, spotlightAutoplayDelay);
  }
}
