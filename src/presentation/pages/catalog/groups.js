import { catalogTileDetailClass } from '../../components/catalog-tile.js';
import { catalogCardKey } from '../../../domain/rules/catalog-card-id.js';
import { createCatalogLayoutResolver } from './group-layout.js';
import { bindCatalogTileActions } from './tile-actions.js';
import { resolveCatalogGroupPrefix } from '../../../domain/rules/search.js';
import { searchConfig } from '../../../config/search.js';

export function mountCatalogGroups({ productGroups, config, development }) {
  const { noveltiesData, imageMap, descriptionMap, sectionBrandMap, catalogLayoutPresets } = config;
  const catalogSearchHref = (name) => {
    const prefix = resolveCatalogGroupPrefix(name, searchConfig.catalogGroupPrefixes);
    if (!prefix) return 'catalog-groups.third.html';
    return `catalog-groups.third.html?${new URLSearchParams({ q: prefix, mode: 'part' })}`;
  };

  const catalogData = productGroups.filter((section) => section.visible !== false);
  const catalogBaseData = catalogData.map((section) => ({
    ...section,
    cards: section.cards.map((card) => [...card]),
  }));
  const catalogLayoutOverrides = new Map();
  const catalogNewCardNames = new Set([
    'Колодки тормозные барабанные',
    'Электропривод стояночного тормоза',
    'Топливный насос',
    'Комплекты ремней ГРМ',
    'Подшипники ступиц',
  ]);

  const escapeHtml = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[char]
    );
  let tileDescriptionId = 0;
  const cardMarkup = (card, placement, isNew = false, cardMeta = {}) => {
    const [name, type] = card;
    const override = cardMeta[catalogCardKey(card)] || {};
    const displayName = String(override.name || name);
    const modifier = type === 'space' ? '' : ` tile--${type}`;
    const image = type === 'space' ? '' : override.image || imageMap[name] || 'assets/catalog/product-03.png';
    const detailClass = catalogTileDetailClass(name);
    const descriptionEnabled = image && ['m-square', 'm-horizontal', 'm-wide', 'l'].includes(type);
    const descriptionId = descriptionEnabled ? `catalog-description-${++tileDescriptionId}` : '';
    const actionsMarkup = descriptionEnabled
      ? `<div class="tile-actions"><button class="mk-card__disclosure mk-catalog-card__disclosure catalog-card-action tile-description-toggle" type="button" aria-label="Открыть подробнее" aria-controls="${descriptionId}" aria-expanded="false">Подробнее</button></div>`
      : '';
    const renderedImage = image ? `<img class="tile-image" src="${escapeHtml(image)}" alt="">` : '';
    const newBadgeMarkup = isNew
      ? '<img class="mk-catalog-card-new-badge" src="assets/figma/masterkit-new.svg" alt="" aria-hidden="true">'
      : '';
    const renderedName =
      displayName === 'Моторчик стеклоочистителя' ? 'Моторчик<br>стеклоочистителя' : escapeHtml(displayName);
    const renderedDescription = descriptionEnabled
      ? `<div class="mk-card__description mk-catalog-card__description tile-description-panel" id="${descriptionId}" role="region" aria-hidden="true"><h2 class="mk-catalog-card__title${['m-square', 'm-horizontal', 'm-wide'].includes(type) ? ' mk-catalog-card__title--compact' : ''}">${escapeHtml(displayName)}</h2><p class="mk-catalog-card__copy">${escapeHtml(override.description || descriptionMap[name] || 'Деталь для обслуживания и ремонта соответствующего узла автомобиля.')}</p></div>`
      : '';
    const placementClass = placement
      ? ` tile-placement-column-${placement.column} tile-placement-row-${placement.row} tile-placement-span-${placement.span}`
      : '';
    const searchHref = type === 'space' ? '' : catalogSearchHref(displayName);
    const searchAttribute = searchHref ? ` data-catalog-search-href="${escapeHtml(searchHref)}"` : '';
    return `<article class="mk-card mk-catalog-card tile${type === 'space' ? ' tile--space' : modifier + detailClass}${placementClass}"${searchAttribute} tabindex="0"><div class="tile-visual">${newBadgeMarkup}<div class="tile-image-stage">${renderedImage}</div></div>${type === 'space' ? '' : `${actionsMarkup}<div class="tile-copy"><p class="tile-name catalog-tile-name">${renderedName}</p></div>${renderedDescription}`}</article>`;
  };
  const resolveSectionLayout = createCatalogLayoutResolver(catalogLayoutPresets, catalogLayoutOverrides);
  const tableMarkup = (rows) =>
    rows
      ? `<table class="mk-table mk-table--catalog catalog-table" aria-label="Подкатегории каталога"><caption class="sr-only">Подкатегории каталога</caption><tbody>${rows.map(([label, values]) => `<tr><th scope="row">${escapeHtml(label)}</th><td><ul class="mk-table__values">${values.map((value) => `<li>${escapeHtml(value)}</li>`).join('')}</ul></td></tr>`).join('')}</tbody></table>`
      : '';
  const sectionMarkup = (section) => {
    const { layout: cards, contentCardCount, hasManagedCardCount } = resolveSectionLayout(section);
    const description =
      '<p>Инструкции по установке и требования к обслуживанию оригинальной продукции MasterKit соблюдены. Детали подобраны для профессионального обслуживания автомобиля.</p><p>Продукция MasterKit разработана с учётом требований к совместимости, надёжности и корректной работе узлов автомобиля. Все комплектующие предназначены для профессионального ремонта.</p>';
    const mosaicId = `${section.id}-mosaic`;
    const showMoreMarkup = section.isNovelties
      ? ''
      : `<div class="load-more catalog-mosaic-load-more" data-mosaic-load-more hidden><button class="load-more-button search-mode-tag label" type="button" data-mosaic-toggle aria-controls="${mosaicId}" aria-expanded="false"><span class="mk-tag__label">Показать ещё</span></button></div>`;
    const noveltiesBadgeMarkup = section.isNovelties
      ? '<div class="catalog-novelties-badge"><img src="assets/figma/about/image-110.svg" alt="Новинки и качество"></div>'
      : '';
    const noveltiesSliderMarkup = section.isNovelties
      ? '<div class="mk-card-carousel__indicator novelties-slider-control" role="progressbar" aria-label="Положение в списке новинок" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="novelties-slider-track"><span class="mk-card-carousel__thumb novelties-slider-thumb"></span></div></div>'
      : '';
    const sectionModifier = section.isNovelties ? ' catalog-section--novelties' : '';
    const sectionLabelMarkup = section.isNovelties
      ? ''
      : `<aside class="section-label"><span class="catalog-section-title">${escapeHtml(section.title)}</span></aside>`;
    const mosaicModifier = section.isNovelties ? ' mk-card-carousel mosaic--novelties-carousel' : '';
    return `<section class="catalog-section${sectionModifier}" id="${section.id}" data-category="${escapeHtml(section.title.toLocaleLowerCase('ru'))}" data-card-count="${contentCardCount}" data-managed-layout="${hasManagedCardCount ? 'true' : 'false'}">${sectionLabelMarkup}<div class="section-content"><div>${noveltiesBadgeMarkup}<div class="mosaic-shell" data-mosaic-shell><div class="mosaic${mosaicModifier}" id="${mosaicId}" data-collapsible-mosaic>${cards.map(({ card, ...placement }) => cardMarkup(card, placement, !section.isNovelties && catalogNewCardNames.has(card[0]), section.cardMeta || {})).join('')}</div></div>${noveltiesSliderMarkup}${showMoreMarkup}<div class="section-description">${description}</div>${tableMarkup(section.tables)}</div></div></section>`;
  };

  const catalog = document.querySelector('#catalog');
  let initialTabNav = document.querySelector('.mk-sticky-nav__list');
  let tabNav = initialTabNav;
  let stickyTabsShell = document.querySelector('.catalog-sticky-tabs-shell');
  let sections = [];
  let sectionTabs = [];
  let collapsibleMosaics = [];
  let mosaicToggles = [];
  let mosaicResizeObserver;
  let noveltiesCarouselCleanup;
  let tileRevealVisibilityCleanup = () => {};
  let previousScrollY = window.scrollY;
  let scrollVisibilityFrame = 0;
  let stickyTabsVisibilityTarget = false;
  const sharedHeader = document.querySelector('.catalog-site-header');
  let updateSectionBrand = () => {};
  const rootStyles = getComputedStyle(document.documentElement);
  const tabsRevealDelay = parseFloat(rootStyles.getPropertyValue('--mk-catalog-tabs-reveal-delay')) || 100;
  const syncStickyTabsToHeader = () => {
    stickyTabsShell?.classList.toggle('is-scroll-visible', stickyTabsVisibilityTarget);
  };
  const requestStickyTabsVisibility = (visible) => {
    if (
      stickyTabsVisibilityTarget === visible &&
      stickyTabsShell?.classList.contains('is-scroll-visible') === visible
    )
      return;
    stickyTabsVisibilityTarget = visible;
    syncStickyTabsToHeader();
  };
  sharedHeader &&
    new MutationObserver(syncStickyTabsToHeader).observe(sharedHeader, {
      attributes: true,
      attributeFilter: ['class'],
    });
  const updateStickyTabsVisibility = () => {
    scrollVisibilityFrame = 0;
    const currentScrollY = window.scrollY;
    const scrollingDown = currentScrollY > previousScrollY;
    const atTop = currentScrollY <= 0;
    document.body.classList.toggle('catalog-scrolling-up', currentScrollY > 0 && !scrollingDown);
    const bodyInterior = sections.find((section) => section.id === 'body-interior');
    const bodyInteriorReached = Boolean(
      bodyInterior && bodyInterior.getBoundingClientRect().top <= window.innerHeight
    );
    const firstScreenPassed = currentScrollY >= window.innerHeight + tabsRevealDelay;
    const showingAfterBodyParts = bodyInteriorReached && firstScreenPassed && !atTop;
    requestStickyTabsVisibility(showingAfterBodyParts);
    previousScrollY = currentScrollY;
  };
  const handlePageScroll = () => {
    if (scrollVisibilityFrame) return;
    scrollVisibilityFrame = window.requestAnimationFrame(() => {
      updateStickyTabsVisibility();
      updateSectionBrand();
    });
  };
  window.addEventListener('scroll', handlePageScroll, { passive: true });
  updateStickyTabsVisibility();
  const mosaicMotionDuration = Math.round(
    parseFloat(rootStyles.getPropertyValue('--mk-motion-load-more')) * 1000
  );
  const mosaicFadeDuration = Math.round(
    parseFloat(rootStyles.getPropertyValue('--mk-motion-load-more-fade')) * 1000
  );
  const mosaicFadeDelay = Math.round(
    parseFloat(rootStyles.getPropertyValue('--mk-motion-load-more-delay')) * 1000
  );
  const mosaicMotion = { duration: mosaicMotionDuration, easing: 'cubic-bezier(.22,1,.36,1)' };
  let tileRevealObserver;
  const getMosaicRows = (mosaic) => {
    const tiles = [...mosaic.querySelectorAll('.tile')].filter(
      (tile) => tile.getBoundingClientRect().height > 0
    );
    const rowTops = [];
    tiles.forEach((tile) => {
      const top = Math.round(tile.getBoundingClientRect().top);
      if (!rowTops.some((rowTop) => Math.abs(rowTop - top) <= 1)) rowTops.push(top);
    });
    return { tiles, rowTops: rowTops.sort((a, b) => a - b) };
  };
  const renderCatalogDOM = () => {
    noveltiesCarouselCleanup?.();
    const tabsMarkup = `<div class="mk-sticky-nav catalog-sticky-tabs-shell"><nav class="mk-sticky-nav__list tabs" aria-label="Категории каталога">${catalogData.map((section, index) => `<a class="mk-tag label mk-tag--catalog tab${index === 0 ? ' active is-active' : ''}" href="#${section.id}"${index === 0 ? ' aria-current="location"' : ''}>${escapeHtml(section.title)}</a>`).join('')}</nav></div>`;
    document.querySelector('#catalog-featured').innerHTML = sectionMarkup(noveltiesData);
    catalog.innerHTML = tabsMarkup + catalogData.map(sectionMarkup).join('');
    initialTabNav = catalog.querySelector('.mk-sticky-nav__list');
    tabNav = initialTabNav;
    stickyTabsShell = catalog.querySelector('.catalog-sticky-tabs-shell');
    sections = [...document.querySelectorAll('.catalog-section:not(.catalog-section--novelties)')];
    sectionTabs = [...document.querySelectorAll('.tabs .tab')];
    collapsibleMosaics = [...document.querySelectorAll('[data-collapsible-mosaic]')];
    mosaicToggles = [...document.querySelectorAll('[data-mosaic-toggle]')];
    mosaicToggles.forEach((toggle) =>
      toggle.addEventListener('click', () => {
        revealMoreMosaic(toggle);
      })
    );
    mosaicResizeObserver?.disconnect();
    if ('ResizeObserver' in window) {
      mosaicResizeObserver = new ResizeObserver(() => window.requestAnimationFrame(syncMosaicCollapses));
      collapsibleMosaics.forEach((mosaic) => mosaicResizeObserver.observe(mosaic));
    }
    document.querySelectorAll('.mosaic img').forEach((image) =>
      image.addEventListener('load', () => window.requestAnimationFrame(syncMosaicCollapses), {
        once: true,
      })
    );
  };
  const setupNoveltiesCarousel = () => {
    const mosaic = document.querySelector('#novelties-mosaic');
    const control = mosaic?.closest('.catalog-section')?.querySelector('.novelties-slider-control');
    const thumb = control?.querySelector('.novelties-slider-thumb');
    if (!mosaic || !control || !thumb) return;
    let syncFrame = 0;
    const syncProgress = () => {
      syncFrame = 0;
      const maxScroll = Math.max(0, mosaic.scrollWidth - mosaic.clientWidth);
      const viewportRatio = mosaic.scrollWidth ? Math.min(1, mosaic.clientWidth / mosaic.scrollWidth) : 1;
      const progressRatio = maxScroll ? Math.min(1, mosaic.scrollLeft / maxScroll) : 0;
      const thumbWidth = viewportRatio * 100;
      const thumbOffset = progressRatio * (100 - thumbWidth);
      thumb.style.setProperty('--mk-carousel-thumb-width', `${thumbWidth}%`);
      thumb.style.setProperty('--mk-carousel-thumb-offset', `${thumbOffset}%`);
      thumb.style.setProperty('--novelties-thumb-width', `${thumbWidth}%`);
      thumb.style.setProperty('--novelties-thumb-offset', `${thumbOffset}%`);
      control.setAttribute('aria-valuenow', String(Math.round(progressRatio * 100)));
    };
    const scheduleProgress = () => {
      if (syncFrame) return;
      syncFrame = window.requestAnimationFrame(syncProgress);
    };
    mosaic.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress);
    requestAnimationFrame(syncProgress);
    noveltiesCarouselCleanup = () => {
      mosaic.removeEventListener('scroll', scheduleProgress);
      window.removeEventListener('resize', scheduleProgress);
      window.cancelAnimationFrame(syncFrame);
      syncFrame = 0;
    };
  };
  const setupTileReveal = () => {
    tileRevealObserver?.disconnect();
    tileRevealVisibilityCleanup();
    document.body.classList.add('catalog-reveal-ready');
    const tiles = [...document.querySelectorAll('.mosaic .tile:not(.tile--space)')];
    let previousTop = null;
    let rowIndex = 0;
    tiles.forEach((tile) => {
      const top = Math.round(tile.getBoundingClientRect().top);
      if (previousTop === null || Math.abs(top - previousTop) > 1) {
        previousTop = top;
        rowIndex = 0;
      }
      tile.classList.remove('is-revealed');
      tile.style.setProperty('--tile-reveal-index', String(Math.min(rowIndex, 3)));
      rowIndex += 1;
    });
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      tiles.forEach((tile) => tile.classList.add('is-revealed'));
      return;
    }
    tileRevealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          tileRevealObserver?.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );
    tiles.forEach((tile) => tileRevealObserver.observe(tile));

    /* On reload browsers restore scroll after the first observer pass. Scan
         the viewport again so cards already in view cannot remain as empty
         reveal placeholders while scrolling upward. */
    let visibilityFrame = 0;
    const revealVisibleTiles = () => {
      visibilityFrame = 0;
      tiles.forEach((tile) => {
        const rect = tile.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          tile.classList.add('is-revealed');
          tileRevealObserver?.unobserve(tile);
        }
      });
    };
    const scheduleVisibleReveal = () => {
      if (visibilityFrame) return;
      visibilityFrame = window.requestAnimationFrame(revealVisibleTiles);
    };
    window.addEventListener('scroll', scheduleVisibleReveal, { passive: true });
    window.addEventListener('pageshow', scheduleVisibleReveal);
    tileRevealVisibilityCleanup = () => {
      window.removeEventListener('scroll', scheduleVisibleReveal);
      window.removeEventListener('pageshow', scheduleVisibleReveal);
      window.cancelAnimationFrame(visibilityFrame);
      visibilityFrame = 0;
    };
    scheduleVisibleReveal();
    window.setTimeout(scheduleVisibleReveal, 0);
  };
  const syncMosaicCollapses = () => {
    collapsibleMosaics.forEach((mosaic) => {
      const isSixColumnMode = window.matchMedia('(min-width:901px) and (max-width:1200px)').matches;
      mosaic.classList.remove('has-multiple-rows');
      if (isSixColumnMode) {
        const initialRows = getMosaicRows(mosaic);
        mosaic.classList.toggle('has-multiple-rows', initialRows.rowTops.length > 1);
      }
      const toggle = document.querySelector(`[aria-controls="${mosaic.id}"]`);
      const shell = mosaic.closest('[data-mosaic-shell]');
      const footer = shell?.parentElement?.querySelector('[data-mosaic-load-more]');
      if (!toggle) return;
      const { tiles, rowTops } = getMosaicRows(mosaic);
      const isCollapsible = rowTops.length > 2;
      if (!shell || !footer) return;
      if (!isCollapsible) {
        shell.classList.remove('has-more', 'is-expanded');
        shell.style.removeProperty('--mosaic-collapsed-height');
        mosaic.classList.remove('is-expanded');
        footer.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        return;
      }
      if (mosaic.classList.contains('is-expanded')) {
        shell.classList.remove('has-more');
        footer.hidden = true;
        return;
      }
      shell.classList.add('has-more');
      footer.hidden = false;
      const secondRowTop = rowTops[1];
      const secondRowTiles = tiles.filter(
        (tile) => Math.abs(Math.round(tile.getBoundingClientRect().top) - secondRowTop) <= 1
      );
      const secondRowBottom = Math.max(...secondRowTiles.map((tile) => tile.getBoundingClientRect().bottom));
      const collapsedHeight = Math.max(0, secondRowBottom - mosaic.getBoundingClientRect().top);
      shell.style.setProperty('--mosaic-collapsed-height', `${collapsedHeight}px`);
    });
  };
  const revealMoreMosaic = async (toggle) => {
    if (toggle.disabled) return;
    const mosaic = document.getElementById(toggle.getAttribute('aria-controls'));
    const shell = mosaic?.closest('[data-mosaic-shell]');
    const footer = toggle.closest('[data-mosaic-load-more]');
    if (!mosaic || !shell || !footer) return;
    toggle.disabled = true;
    const { tiles, rowTops } = getMosaicRows(mosaic);
    const secondRowTop = rowTops[1];
    const hiddenTiles = tiles.filter(
      (tile) => Math.round(tile.getBoundingClientRect().top) > secondRowTop + 1
    );
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fromHeight = shell.getBoundingClientRect().height;
    shell.style.height = `${fromHeight}px`;
    shell.style.overflow = 'hidden';
    shell.classList.remove('has-more');
    shell.classList.add('is-expanded');
    mosaic.classList.add('is-expanded');
    const toHeight = mosaic.getBoundingClientRect().height;
    toggle.setAttribute('aria-expanded', 'true');
    if (reducedMotion) {
      shell.style.removeProperty('height');
      shell.style.removeProperty('overflow');
      footer.hidden = true;
      toggle.disabled = false;
      hiddenTiles[0]?.focus({ preventScroll: true });
      return;
    }
    const animations = [
      shell.animate([{ height: `${fromHeight}px` }, { height: `${toHeight}px` }], mosaicMotion),
    ];
    hiddenTiles.forEach((tile) =>
      animations.push(
        tile.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: mosaicFadeDuration,
          delay: mosaicFadeDelay,
          easing: 'ease-out',
        })
      )
    );
    const footerHeight = footer.getBoundingClientRect().height;
    const footerMargin = getComputedStyle(footer).marginTop;
    footer.style.minHeight = '0';
    footer.style.height = '0px';
    footer.style.marginTop = '0px';
    footer.style.opacity = '0';
    animations.push(
      footer.animate(
        [
          { height: `${footerHeight}px`, marginTop: footerMargin, opacity: 1 },
          { height: '0px', marginTop: '0px', opacity: 0 },
        ],
        mosaicMotion
      )
    );
    await Promise.all(animations.map((animation) => animation.finished.catch(() => {})));
    shell.style.removeProperty('height');
    shell.style.removeProperty('overflow');
    footer.style.minHeight = '';
    footer.style.height = '';
    footer.style.marginTop = '';
    footer.style.opacity = '';
    footer.hidden = true;
    toggle.disabled = false;
    hiddenTiles[0]?.focus({ preventScroll: true });
  };
  if (document.readyState !== 'complete')
    window.addEventListener('load', syncMosaicCollapses, { once: true });
  let mosaicLayoutWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === mosaicLayoutWidth) return;
    mosaicLayoutWidth = window.innerWidth;
    syncMosaicCollapses();
  });
  const sectionBrand = document.querySelector('#section-brand');
  const sectionColorBar = document.querySelector('#section-color-bar');

  const setSectionBrand = (id) => {
    if (!sectionBrand || !sectionColorBar) return;
    const brand = sectionBrandMap[id] || sectionBrandMap.engine;
    sectionColorBar.dataset.sectionColor = brand.colorToken;
    if (sectionBrand.src.endsWith(brand.src)) return;
    sectionBrand.src = brand.src;
    sectionBrand.alt = brand.alt;
  };
  Object.values(sectionBrandMap).forEach((brand) => {
    const preload = new Image();
    preload.src = brand.src;
  });
  let activeTabIndex = 0;
  let hasActiveTab = false;
  const scrollActiveTabIntoView = (index) => {
    const tab = sectionTabs[index];
    if (!tab || !tabNav) return;
    const maxScrollLeft = Math.max(0, tabNav.scrollWidth - tabNav.clientWidth);
    const centeredScrollLeft = tab.offsetLeft - (tabNav.clientWidth - tab.offsetWidth) / 2;
    const left = Math.max(0, Math.min(maxScrollLeft, centeredScrollLeft));
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    tabNav.scrollTo({ left, behavior });
  };
  const setActiveTab = (index, { scroll = false } = {}) => {
    const changed = !hasActiveTab || activeTabIndex !== index;
    activeTabIndex = index;
    hasActiveTab = true;
    sectionTabs.forEach((tab, tabIndex) => {
      const active = tabIndex === index;
      tab.classList.toggle('active', active);
      tab.classList.toggle('is-active', active);
      tab.classList.toggle('mk-tag--active', active);
      if (active) tab.setAttribute('aria-current', 'location');
      else tab.removeAttribute('aria-current');
    });
    if (scroll && changed) scrollActiveTabIntoView(index);
  };
  const updateTabOffset = () => {
    const tabHeight = Math.ceil(tabNav.getBoundingClientRect().height);
    const stickyHeight = `calc(var(--catalog-header-offset) + ${tabHeight}px)`;
    document.documentElement.style.setProperty('--catalog-tabs-height', stickyHeight);
    document.documentElement.style.setProperty('--catalog-sticky-height', stickyHeight);
  };
  tabNav.addEventListener('click', (event) => {
    const tab = event.target.closest('.tab');
    if (!tab || !tabNav.contains(tab)) return;
    event.preventDefault();
    const index = sectionTabs.indexOf(tab);
    const target = sections[index];
    setActiveTab(index, { scroll: true });
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  const setupTileCursorSearch = bindCatalogTileActions();
  let sectionObserver;
  const setupSectionObserver = () => {
    sectionObserver?.disconnect();
    const anchorY = Math.min(window.innerHeight * 0.34, 300);
    updateSectionBrand = () => {
      const active = sections.find((section) => {
        const rect = section.getBoundingClientRect();
        return !section.classList.contains('is-hidden') && rect.top <= anchorY && rect.bottom > anchorY;
      });
      if (!active) {
        const firstSectionTop = sections[0]?.getBoundingClientRect().top ?? 0;
        const lastSectionBottom = sections.at(-1)?.getBoundingClientRect().bottom ?? 0;
        const beforeCatalog = firstSectionTop > anchorY;
        const afterCatalog = lastSectionBottom <= anchorY;
        if (beforeCatalog || afterCatalog) sectionBrand?.classList.remove('is-visible');
        return;
      }
      setActiveTab(sections.indexOf(active), { scroll: true });
      setSectionBrand(active.id);
      sectionBrand?.classList.add('is-visible');
    };
    sectionObserver = new IntersectionObserver(() => updateSectionBrand(), {
      rootMargin: '0px',
      threshold: 0,
    });
    sections.forEach((section) => sectionObserver.observe(section));
    updateSectionBrand();
  };
  window.addEventListener('resize', () => {
    updateTabOffset();
    setupSectionObserver();
  });
  const cloneCatalogLayout = (layout) =>
    layout.map((item) => ({
      card: [...item.card],
      column: item.column,
      row: item.row,
      span: item.span,
    }));
  const getCatalogLayout = (sectionId) => {
    const section = catalogData.find((item) => item.id === sectionId);
    if (!section) return [];
    const arranged = resolveSectionLayout(section).layout;
    return cloneCatalogLayout(arranged);
  };
  const rerenderCatalog = () => {
    const activeSectionId = sections[activeTabIndex]?.id;
    renderCatalogDOM();
    setupNoveltiesCarousel();
    setupTileReveal();
    setupTileCursorSearch();
    setupSectionObserver();
    updateTabOffset();
    const nextIndex = Math.max(
      0,
      sections.findIndex((section) => section.id === activeSectionId)
    );
    setActiveTab(nextIndex);
    requestAnimationFrame(syncMosaicCollapses);
  };
  renderCatalogDOM();
  setupNoveltiesCarousel();
  setupTileReveal();
  setupTileCursorSearch();
  const catalogFirstScreen = document.querySelector('.catalog-first-screen');
  const catalogSearchInput = document.querySelector('#catalog-search-input');
  const catalogSearchSuggestions = document.querySelector('#search-suggestions');
  let catalogSearchRevealFrame = 0;
  let catalogSearchRevealExpanded = false;
  const syncCatalogSearchReveal = () => {
    catalogSearchRevealFrame = 0;
    if (!catalogSearchSuggestions || !catalogFirstScreen) return;
    const isMachineSuggestions = catalogSearchSuggestions.classList.contains('is-machine-suggestions');
    const suggestionRowLimit = isMachineSuggestions ? 5 : 2;
    const hasMoreThanAllowedRows =
      catalogSearchSuggestions.querySelectorAll(
        '.search-suggestion-row, .machine-suggestion-option, .machine-configurations-row:not(.is-header)'
      ).length > suggestionRowLimit;
    const isVisible = !catalogSearchSuggestions.hidden && catalogSearchSuggestions.textContent.trim();
    if (isVisible && hasMoreThanAllowedRows) catalogSearchRevealExpanded = true;
    catalogFirstScreen.classList.toggle('is-search-expanded', catalogSearchRevealExpanded);
    catalogSearchSuggestions.style.setProperty(
      '--catalog-search-suggestions-height',
      isVisible ? `${catalogSearchSuggestions.scrollHeight}px` : '0px'
    );
  };
  const scheduleCatalogSearchReveal = () => {
    if (catalogSearchRevealFrame) return;
    catalogSearchRevealFrame = window.requestAnimationFrame(syncCatalogSearchReveal);
  };
  const catalogSearchRevealObserver = new MutationObserver(scheduleCatalogSearchReveal);
  catalogSearchRevealObserver.observe(catalogSearchSuggestions, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden'],
  });
  catalogSearchInput?.addEventListener('input', scheduleCatalogSearchReveal);
  scheduleCatalogSearchReveal();
  const initialSection = sections.find((section) => section.id === location.hash.slice(1)) || sections[0];
  setSectionBrand(initialSection?.id);
  setActiveTab(Math.max(0, sections.indexOf(initialSection)));
  updateTabOffset();
  setupSectionObserver();
  if (development)
    window.masterkitCatalogDevApi = {
      getSections: () => catalogData.map((section) => ({ id: section.id, title: section.title })),
      getBaseCards: (sectionId) => {
        const section = catalogBaseData.find((item) => item.id === sectionId);
        return section ? section.cards.map((card) => [...card]) : [];
      },
      getAllProductCards: () => {
        const cards = [];
        const seen = new Set();
        catalogBaseData.forEach((section) =>
          section.cards.forEach(([name, type]) => {
            if (type === 'space' || seen.has(name)) return;
            seen.add(name);
            cards.push([name, type]);
          })
        );
        return cards;
      },
      getLayout: (sectionId) => getCatalogLayout(sectionId),
      getLayouts: () =>
        Object.fromEntries(catalogData.map((section) => [section.id, getCatalogLayout(section.id)])),
      applyLayouts: (layouts) => {
        catalogLayoutOverrides.clear();
        Object.entries(layouts || {}).forEach(([sectionId, layout]) => {
          if (!catalogData.some((section) => section.id === sectionId) || !Array.isArray(layout)) return;
          catalogLayoutOverrides.set(sectionId, cloneCatalogLayout(layout));
        });
        rerenderCatalog();
      },
      resetLayouts: () => {
        catalogLayoutOverrides.clear();
        rerenderCatalog();
      },
    };

  if (document.readyState === 'complete') syncMosaicCollapses();
}
