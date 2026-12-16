import { readCatalogVehicle } from '../../view-models/catalog.js';
import {
  createCatalogResultMarkup,
  loadMoreLabel,
  renderCatalogSections,
} from '../../components/catalog-result-markup.js';
import { createCatalogSearchField } from '../../components/catalog-search-field.js';
import { catalogPresentation } from '../../../config/catalog.js';
import { selectCatalogSections } from '../../../application/catalog/sections.js';
import { createPartsResponsiveTable } from '../../components/parts-responsive-table.js';
import { mountPartsCompatibilityDialog } from './parts-compatibility-dialog.js';
import { createPartsResultAccordion } from './parts-result-accordion.js';
import { createPartsFitList } from './parts-fit-list.js';

export function mountPartsCatalog({ catalogData, applicabilityData, sourceMode }) {
  const { loadMoreCount } = catalogPresentation;

  if (!catalogData) throw new Error('MasterKit catalog data is missing');

  const catalog = document.querySelector('.right');
  const tabNav = document.querySelector('.tabs');
  const { activeVehicle, hasVehicleQuery, hasEngineQuery, selectedVehicle, selectedVehicleMeta } =
    readCatalogVehicle(catalogData.vehicle, new URLSearchParams(window.location.search), {
      sourceMode,
      applicability: applicabilityData,
    });
  const fitStatus = hasEngineQuery
    ? `* Подходит к двигателю ${selectedVehicle}`
    : `* Подходит к ${selectedVehicle}`;
  const resultSearchMode = hasEngineQuery ? 'engine' : 'machine';
  document.querySelectorAll('[data-results-search-mode]').forEach((button) => {
    const isActive = button.dataset.resultsSearchMode === resultSearchMode;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-selected', String(isActive));
  });

  const syncVehiclePresentation = () => {
    const resultSearchInput = document.querySelector('#catalog-search-input');
    const resultSearchForm = document.querySelector('#catalog-search-form');
    const resultSearchPlaceholder = document.querySelector('#catalog-search-placeholder');
    const resultSearchGhost = resultSearchForm?.querySelector('.search-input-ghost');
    const vehicleLabel = document.querySelector('#vehicle-label');
    const fullTitle = [selectedVehicle, selectedVehicleMeta].filter(Boolean).join(' · ');
    const searchModeLabel = hasEngineQuery ? 'Поиск по двигателю' : 'Поиск по машине';
    resultSearchForm?.setAttribute('aria-label', searchModeLabel);
    resultSearchInput?.setAttribute('aria-label', searchModeLabel);
    if (resultSearchInput) resultSearchInput.value = selectedVehicle;
    if (resultSearchPlaceholder) {
      resultSearchPlaceholder.textContent = selectedVehicle
        ? ''
        : hasEngineQuery
          ? 'Поиск по двигателю'
          : 'Поиск по машине';
    }
    if (resultSearchGhost) {
      resultSearchGhost.textContent = '';
      resultSearchGhost.classList.remove('is-visible');
    }
    const syncResultSearchState = () => {
      const hasValue = Boolean(resultSearchInput?.value.trim());
      const isFocused = document.activeElement === resultSearchInput;
      resultSearchForm?.toggleAttribute('data-has-value', hasValue);
      resultSearchPlaceholder?.classList.toggle('is-hidden', hasValue || isFocused);
      if (resultSearchGhost) {
        resultSearchGhost.textContent = '';
        resultSearchGhost.classList.remove('is-visible');
      }
    };
    resultSearchInput?.addEventListener('input', syncResultSearchState);
    resultSearchInput?.addEventListener('focus', syncResultSearchState);
    resultSearchInput?.addEventListener('blur', syncResultSearchState);
    syncResultSearchState();
    if (vehicleLabel) vehicleLabel.textContent = fullTitle;
    document.title = hasEngineQuery
      ? `MasterKit — каталог деталей для двигателя ${selectedVehicle}`
      : `MasterKit — каталог деталей ${selectedVehicle}`;
  };
  if (!document.body.dataset.productPopupOnly) syncVehiclePresentation();
  const createSearchFieldMotion = (options) => createCatalogSearchField(options, { trimValue: true });
  const bindResultSearchField = () => {
    const field = document.querySelector('#catalog-search-input');
    const form = document.querySelector('#catalog-search-form');
    const placeholder = document.querySelector('#catalog-search-placeholder');
    const ghost = form?.querySelector('.search-input-ghost');
    if (!field || !form || !placeholder || !ghost) return null;
    const examples = [
      selectedVehicle,
      'AUDI A1 SPORTBACK (8XA, 8XF)',
      'VOLKSWAGEN PASSAT B8 (3G2, 3G5)',
      'BMW 3 SERIES (F30, F31)',
    ].filter(Boolean);
    return createSearchFieldMotion({
      field,
      container: form,
      placeholderNode: placeholder,
      ghostNode: ghost,
      getAnimatedValues: () => examples,
      getGhostMatch: (value) =>
        examples.find(
          (example) =>
            example.toLocaleUpperCase('ru').startsWith(value.toLocaleUpperCase('ru')) &&
            example.length > value.length
        ) || '',
      placeholderText: hasEngineQuery ? 'Поиск по двигателю' : 'Поиск по машине',
      hidePlaceholderOnFocus: true,
    });
  };
  bindResultSearchField();

  const resultMarkup = createCatalogResultMarkup(
    fitStatus,
    'mk-machine-row__disclosure compat-group-disclosure mk-disclosure',
    sourceMode
  );
  const selection = selectCatalogSections(catalogData, activeVehicle, hasVehicleQuery, {
    sourceMode,
    applicability: applicabilityData,
  });
  const { hasAllTab, productMatchesActiveVehicle } = selection;
  const {
    tabs: tabsMarkup,
    sections: sectionsMarkup,
    products,
  } = renderCatalogSections(selection, resultMarkup);
  tabNav.innerHTML = tabsMarkup;
  catalog.innerHTML = sectionsMarkup;

  const prepareMobilePartsTable = createPartsResponsiveTable(catalog);
  prepareMobilePartsTable();
  window.addEventListener('resize', prepareMobilePartsTable);

  const motionSeconds = (name) =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0.2;
  const accordionDuration = Math.round(motionSeconds('--mk-motion-accordion') * 1000);
  const accordionCloseDuration = Math.round(motionSeconds('--mk-motion-accordion-close') * 1000);
  const accordionCloseLeadDuration = Math.round(motionSeconds('--mk-motion-accordion-close-lead') * 1000);
  const openCompatibility = mountPartsCompatibilityDialog({
    catalogData,
    applicabilityData,
    sourceMode,
    products,
    resultMarkup,
    createSearchFieldMotion,
    motionSeconds,
    accordionDuration,
    accordionCloseDuration,
    accordionCloseLeadDuration,
  });
  const sections = [...catalog.querySelectorAll('.catalog-section')];
  const sectionTabs = [...tabNav.querySelectorAll('.search-mode-tag')];
  const scrollResultsToTop = () => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  const { renderFits, toggleFits } = createPartsFitList({
    catalog,
    catalogData,
    applicabilityData,
    products,
    hasEngineQuery,
    selectedVehicle,
    productMatchesActiveVehicle,
  });
  const { openRow, closeRow, refreshOpenHeights } = createPartsResultAccordion({
    catalog,
    renderFits,
    accordionDuration,
    accordionCloseDuration,
  });
  const setActiveTab = (index) => {
    sectionTabs.forEach((tab, tabIndex) => {
      const active = tabIndex === index;
      tab.classList.toggle('is-active', active);
      if (active) tab.setAttribute('aria-current', 'location');
      else tab.removeAttribute('aria-current');
    });
    const showAll = hasAllTab && index === 0;
    const activeSectionIndex = showAll ? -1 : index - (hasAllTab ? 1 : 0);
    catalog.classList.toggle('show-all-sections', showAll);
    sections.forEach((section, sectionIndex) => {
      const visible = showAll || sectionIndex === activeSectionIndex;
      section.hidden = !visible;
      section.setAttribute('aria-hidden', String(!visible));
      section.style.minHeight = showAll ? '0px' : '';
      section.classList.toggle('is-tab-active-section', !showAll && sectionIndex === activeSectionIndex);
    });
  };
  const updateActiveTab = (index) => {
    setActiveTab(index);
  };
  const updateTabOffset = () => {
    document.documentElement.style.setProperty(
      '--catalog-tabs-height',
      `${Math.ceil(tabNav.getBoundingClientRect().height)}px`
    );
  };
  sectionTabs.forEach((tab, index) =>
    tab.addEventListener('click', (event) => {
      event.preventDefault();
      scrollResultsToTop();
      updateActiveTab(index);
      const href = tab.getAttribute('href');
      if (href && href.startsWith('#') && window.location.hash !== href) history.pushState(null, '', href);
    })
  );
  updateTabOffset();
  document.fonts?.ready.then(updateTabOffset);
  window.addEventListener('resize', () => {
    updateTabOffset();
    refreshOpenHeights();
  });

  const revealMoreProducts = async (button) => {
    if (button.disabled) return;
    button.disabled = true;
    const section = button.closest('.catalog-section');
    const shell = section.querySelector('.products-shell');
    const footer = section.querySelector('.load-more');
    const hiddenRows = [...section.querySelectorAll('.products .item[hidden]')];
    const newRows = hiddenRows.slice(0, loadMoreCount);
    const remaining = hiddenRows.length - newRows.length;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fromHeight = shell.getBoundingClientRect().height;
    if (!reducedMotion) {
      shell.style.height = `${fromHeight}px`;
      shell.style.overflow = 'hidden';
    }
    newRows.forEach((item) => {
      item.hidden = false;
    });
    section.querySelectorAll('.mk-parts-mobile-group').forEach((group) => {
      group.hidden = ![...group.querySelectorAll('.item')].some((item) => !item.hidden);
    });
    section.classList.toggle('has-more', remaining > 0);
    if (!reducedMotion) {
      const toHeight = section.querySelector('.products').getBoundingClientRect().height;
      shell.style.height = `${toHeight}px`;
      const motion = { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' };
      const animations = [
        shell.animate([{ height: `${fromHeight}px` }, { height: `${toHeight}px` }], motion),
      ];
      newRows.forEach((item) =>
        animations.push(
          item.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 60, easing: 'ease-out' })
        )
      );
      if (!remaining) {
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
            motion
          )
        );
      }
      await Promise.all(animations.map((animation) => animation.finished.catch(() => {})));
      shell.style.height = '';
      shell.style.overflow = '';
      footer.style.minHeight = '';
      footer.style.height = '';
      footer.style.marginTop = '';
      footer.style.opacity = '';
    }
    if (remaining) {
      button.textContent = loadMoreLabel(Math.min(remaining, loadMoreCount));
      button.disabled = false;
    } else {
      newRows[0]?.querySelector('.row-button').focus({ preventScroll: true });
      footer.hidden = true;
    }
  };

  catalog.addEventListener('click', (event) => {
    const loadMore = event.target.closest('.load-more-button');
    if (loadMore) {
      revealMoreProducts(loadMore);
      return;
    }
    const fitMore = event.target.closest('[data-fit-more]');
    if (fitMore) {
      toggleFits(fitMore.closest('.item'), Number(fitMore.dataset.fitMore));
      return;
    }
    const viewAll = event.target.closest('[data-view-all]');
    if (viewAll) {
      openCompatibility(Number(viewAll.dataset.viewAll), viewAll);
      return;
    }
    const openButton = event.target.closest('.row-button[data-open]');
    const openItem = openButton?.closest('.item.is-open');
    if (openButton && openItem) {
      const isMobileResults =
        getComputedStyle(catalog).getPropertyValue('--mk-results-mobile').trim() === '1';
      if (isMobileResults) {
        closeRow(Number(openButton.dataset.open));
        return;
      }
      const rowRect = openButton.getBoundingClientRect();
      const tagHeight =
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-tag-height')) || 0;
      const clickedRedBand = event.clientY === 0 || event.clientY - rowRect.top <= tagHeight;
      if (clickedRedBand) {
        closeRow(Number(openButton.dataset.open));
        return;
      }
    }
    const row = event.target.closest('[data-open]');
    if (row) openRow(Number(row.dataset.open));
  });
  catalog.addEventListener('input', (event) => {
    if (!event.target.matches('.fit-search')) return;
    const item = event.target.closest('.item');
    renderFits(item, event.target.value);
  });
  document.querySelector('#reset-vehicle').addEventListener('click', () => {
    window.location.href = 'catalog-groups.third.html?mode=machine';
  });
  const tabIndexFromHash = (hash) => {
    const index = sectionTabs.findIndex((tab) => tab.getAttribute('href') === hash);
    return index >= 0 ? index : 0;
  };
  window.addEventListener('popstate', () => updateActiveTab(tabIndexFromHash(window.location.hash)));
  setActiveTab(tabIndexFromHash(window.location.hash));
}
