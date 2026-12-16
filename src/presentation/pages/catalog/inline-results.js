import { mountInlineCompatibilityDialog } from './inline-compatibility-dialog.js';
import { createFitModelIndex } from '../../../domain/rules/product-fit.js';
import { selectFitSummary } from '../../view-models/compatibility.js';
import { readCatalogVehicle } from '../../view-models/catalog.js';
import {
  createCatalogResultMarkup,
  escapeResultHtml as escapeHtml,
  loadMoreLabel,
  renderCatalogSections,
} from '../../components/catalog-result-markup.js';
import { catalogPresentation } from '../../../config/catalog.js';
import { selectCatalogSections } from '../../../application/catalog/sections.js';
export function mountInlineCatalog({ catalogData, applicabilityData, sourceMode }) {
  const { loadMoreCount } = catalogPresentation;

  if (!catalogData) throw new Error('MasterKit catalog data is missing');

  const catalog = document.querySelector('.right');
  const tabNav = document.querySelector('.tabs');
  const openItems = new Set();
  const { activeVehicle, hasVehicleQuery, selectedVehicle, selectedVehicleMeta } = readCatalogVehicle(
    catalogData.vehicle,
    new URLSearchParams(window.location.search),
    { sourceMode, applicability: applicabilityData }
  );
  const fitStatus = `* Подходит к ${selectedVehicle}`;

  const syncVehiclePresentation = () => {
    const resultSearchInput = document.querySelector('#catalog-search-input');
    const resultSearchForm = document.querySelector('#catalog-search-form');
    const resultSearchPlaceholder = document.querySelector('#catalog-search-placeholder');
    const vehicleLabel = document.querySelector('#vehicle-label');
    const fullTitle = [selectedVehicle, selectedVehicleMeta].filter(Boolean).join(' · ');
    if (resultSearchInput) resultSearchInput.value = selectedVehicle;
    resultSearchForm?.toggleAttribute('data-has-value', Boolean(selectedVehicle));
    if (resultSearchPlaceholder) resultSearchPlaceholder.textContent = '';
    if (vehicleLabel) vehicleLabel.textContent = fullTitle;
    document.title = `MasterKit — каталог деталей ${selectedVehicle}`;
  };
  syncVehiclePresentation();

  const resultMarkup = createCatalogResultMarkup(fitStatus, 'mk-disclosure row-disclosure', sourceMode);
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

  const rows = [...catalog.querySelectorAll('.item')];
  const rowAnimations = new Map();
  const rowButtonAnimations = new Map();
  const rowLayoutAnimations = new Map();
  const rowBackdropAnimations = new Map();
  const rowContentMaskAnimations = new Map();
  const rowNewContentAnimations = new Map();
  const motionSeconds = (name) =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0.2;
  const accordionDuration = Math.round(motionSeconds('--mk-motion-accordion') * 1000);
  const accordionCloseDuration = Math.round(motionSeconds('--mk-motion-accordion-close') * 1000);
  const accordionCloseLeadDuration = Math.round(motionSeconds('--mk-motion-accordion-close-lead') * 1000);
  const contentFadeDuration = Math.max(
    accordionDuration - accordionCloseLeadDuration,
    accordionCloseLeadDuration
  );
  const rowMotion = {
    open: { duration: accordionDuration, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' },
    close: {
      duration: accordionCloseDuration,
      delay: accordionDuration,
      easing: 'cubic-bezier(.4,0,.2,1)',
      fill: 'both',
    },
    // The row itself uses the same short timeline in both directions. The
    // longer close token is reserved for coordinated page-level transitions;
    // using it here made the result row feel stuck after the red band left.
    closeBody: { duration: accordionDuration, delay: 0, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' },
  };

  const openCompatibility = mountInlineCompatibilityDialog({ applicabilityData, products, sourceMode });
  const sections = [...catalog.querySelectorAll('.catalog-section')];
  const sectionTabs = [...tabNav.querySelectorAll('.search-mode-tag')];
  const scrollResultsToTop = () => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  const modelsForProduct = createFitModelIndex(catalogData.brands);

  const renderFits = (item, query = '') => {
    const index = Number(item.dataset.index);
    const product = products[index];
    const { brands, modelCount } = selectFitSummary(modelsForProduct(product), query);
    const list = item.querySelector('.fit-list');
    list.innerHTML = `${brands.map(([brand, models]) => `<button class="fit-entry mk-tag label" type="button" data-view-all="${index}" aria-label="Все модели ${escapeHtml(brand)} для ${escapeHtml(product.sku)}"><span class="brand mk-tag__label">${escapeHtml(brand)}</span><span class="chip-count mk-tag__label">${models.length}</span></button>`).join('')}<div class="fit-actions"><button class="view-all mk-tag label mk-tag--active" type="button" data-view-all="${index}"><span class="mk-tag__label">Проверить совместимость</span></button></div>`;
    list.classList.toggle('is-empty', brands.length === 0);
    const status = item.querySelector('[data-fit-status]');
    if (status) {
      const isCompatible = productMatchesActiveVehicle(product);
      const otherModelCount = Math.max(modelCount - (isCompatible ? 1 : 0), 0);
      status.classList.toggle('is-compatible', isCompatible);
      status.querySelector('.fit-status-mark').textContent = '*';
      status.querySelector('.fit-status-copy').textContent =
        `Подходит к ${selectedVehicle} и еще ${otherModelCount}+ моделям`;
    }
  };
  const syncExpandedSpecsOffset = (item) => {
    const details = item.querySelector('.details');
    const summary = item.querySelector('.row-button .specs');
    const lastSummaryLine = summary?.querySelector('span:last-child');
    if (!details || !lastSummaryLine) return;
    const offset = lastSummaryLine.getBoundingClientRect().bottom - details.getBoundingClientRect().top;
    item.style.setProperty('--mk-expanded-specs-offset', `${Math.max(offset, 0)}px`);
  };
  const measureFullHeight = (item) => {
    const detail = item.querySelector('.details');
    const main = item.querySelector('.detail-main');
    const query = item.querySelector('.fit-search').value;
    const wasOpen = item.classList.contains('is-open');
    if (!wasOpen) item.classList.add('is-open');
    syncExpandedSpecsOffset(item);
    if (query.trim()) renderFits(item, '');
    detail.style.minHeight = '';
    main.style.minHeight = '';
    const mainHeight = main.scrollHeight;
    main.style.minHeight = `${mainHeight}px`;
    const height = detail.scrollHeight;
    detail.style.minHeight = `${height}px`;
    item.dataset.baseHeight = String(height);
    if (query.trim()) renderFits(item, query);
    if (!wasOpen) item.classList.remove('is-open');
    return height;
  };
  const refreshOpenHeights = () =>
    openItems.forEach((index) => {
      const item = rows[index];
      const shell = item.querySelector('.expand-shell');
      rowAnimations.get(shell)?.cancel();
      rowAnimations.delete(shell);
      shell.style.height = `${measureFullHeight(item)}px`;
    });
  const setResultState = (item, state) => {
    item.classList.toggle('mk-catalog-result--closed', state === 'closed');
    item.classList.toggle('mk-catalog-result--open', state === 'open');
    item.classList.toggle('mk-catalog-result--closing', state === 'closing');
  };
  const updateRow = (index, isOpen) => {
    const item = rows[index];
    const shell = item.querySelector('.expand-shell');
    const button = item.querySelector('.row-button');
    const backdrop = item.querySelector('.row-backdrop');
    const details = item.querySelector('.details');
    const skuSmall = item.querySelector('.sku-small');
    const layoutNodes = [item.querySelector('.row-title'), item.querySelector('.row-button .specs')].filter(
      Boolean
    );
    layoutNodes.forEach((node) => {
      rowLayoutAnimations.get(node)?.cancel();
      rowLayoutAnimations.delete(node);
      node.style.transform = '';
    });
    if (details) {
      rowNewContentAnimations.get(details)?.cancel();
      rowNewContentAnimations.delete(details);
      details.style.transform = '';
      details.style.opacity = '';
    }
    if (isOpen) {
      rowContentMaskAnimations.get(shell)?.cancel();
      rowContentMaskAnimations.delete(shell);
      shell.style.clipPath = '';
      shell.style.height = '';
      button.style.height = '';
      button.style.minHeight = '';
      button.style.removeProperty('--mk-red-band-shift');
      skuSmall?.style.removeProperty('transform');
      item.classList.remove('is-sku-returning');
    }
    if (isOpen && backdrop) {
      rowBackdropAnimations.get(backdrop)?.cancel();
      rowBackdropAnimations.delete(backdrop);
      backdrop.style.transform = '';
      backdrop.style.height = '';
      delete backdrop.dataset.collapsed;
    }
    const isClosing = !isOpen && item.classList.contains('is-closing');
    item.classList.toggle('is-open', isOpen || isClosing);
    item.classList.toggle('is-closing', !isOpen);
    setResultState(item, isOpen ? 'open' : isClosing ? 'closing' : 'closed');
    shell.setAttribute('aria-hidden', String(!isOpen));
    button.setAttribute('aria-expanded', String(isOpen));
    // An open row is still the active close control: the red band and minus
    // must remain clickable. Only the short closing transition is locked.
    button.setAttribute('aria-disabled', String(isClosing));
    button.tabIndex = isClosing ? -1 : 0;
  };
  const changeRows = (changes) => {
    const isTabletResults = getComputedStyle(catalog).getPropertyValue('--mk-results-tablet').trim() === '1';
    // Capture both current heights before changing either row, so opening and
    // closing use the same reversible timeline.
    const states = changes.map(([index, isOpen]) => {
      const item = rows[index];
      const shell = rows[index].querySelector('.expand-shell');
      const button = rows[index].querySelector('.row-button');
      const layoutNodes =
        isOpen && !isTabletResults
          ? [item.querySelector('.row-title'), item.querySelector('.row-button .specs')].filter(Boolean)
          : [];
      const layoutFrom = new Map(layoutNodes.map((node) => [node, node.getBoundingClientRect()]));
      return {
        index,
        isOpen,
        item,
        shell,
        button,
        layoutNodes,
        layoutFrom,
        from: shell.getBoundingClientRect().height,
        buttonFrom: button.getBoundingClientRect().height,
      };
    });
    states.forEach(({ item, isOpen, shell, button, layoutNodes }) => {
      rowAnimations.get(shell)?.cancel();
      rowAnimations.delete(shell);
      rowButtonAnimations.get(button)?.cancel();
      rowButtonAnimations.delete(button);
      layoutNodes.forEach((node) => {
        rowLayoutAnimations.get(node)?.cancel();
        rowLayoutAnimations.delete(node);
      });
      item.classList.remove('is-closing', 'is-collapsing');
      item.classList.remove('is-layout-animating');
      if (!isOpen) {
        item.classList.add('is-layout-animating', 'is-closing');
      }
    });
    states.forEach(({ shell, button, from }) => {
      shell.getAnimations().forEach((animation) => animation.cancel());
      button.getAnimations().forEach((animation) => animation.cancel());
      shell.style.height = `${from}px`;
      button.style.height = '';
      button.style.minHeight = '';
    });
    states.forEach(({ index, isOpen }) => updateRow(index, isOpen));
    states.forEach(({ index, isOpen, item, shell, button, layoutNodes, layoutFrom, from, buttonFrom }) => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const to = isOpen ? Number(item.dataset.baseHeight) : 0;
      let buttonTo = button.getBoundingClientRect().height;
      if (!isOpen) {
        item.classList.remove('is-open', 'is-closing');
        buttonTo = button.getBoundingClientRect().height;
        item.classList.add('is-open', 'is-closing');
      }
      shell.classList.toggle('is-open-shell', isOpen || item.classList.contains('is-closing'));
      shell.style.height = `${to}px`;
      button.style.height = `${buttonFrom}px`;
      button.style.minHeight = '0px';
      const layoutAnimations =
        reducedMotion || isOpen
          ? []
          : layoutNodes
              .map((node) => {
                const fromRect = layoutFrom.get(node);
                const toRect = node.getBoundingClientRect();
                const deltaX = fromRect.left - toRect.left;
                const deltaY = fromRect.top - toRect.top;
                if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return null;
                const animation = node.animate(
                  [{ transform: `translate(${deltaX}px, ${deltaY}px)` }, { transform: 'translate(0, 0)' }],
                  rowMotion[isOpen ? 'open' : 'close']
                );
                rowLayoutAnimations.set(node, animation);
                animation.onfinish = animation.oncancel = () => {
                  if (rowLayoutAnimations.get(node) === animation) rowLayoutAnimations.delete(node);
                };
                return animation;
              })
              .filter(Boolean);
      const cancelRunningAnimation = (animation) => {
        if (!animation) return;
        if (animation.playState === 'running' || animation.playState === 'pending') animation.cancel();
      };
      const finish = (completedAnimation) => {
        const activeShellAnimation = rowAnimations.get(shell);
        if (activeShellAnimation && activeShellAnimation !== completedAnimation)
          cancelRunningAnimation(activeShellAnimation);
        cancelRunningAnimation(rowButtonAnimations.get(button));
        layoutAnimations.forEach(cancelRunningAnimation);
        layoutNodes.forEach((node) => rowLayoutAnimations.delete(node));
        shell.classList.toggle('is-open-shell', isOpen);
        shell.style.height = isOpen ? `${to}px` : '0px';
        button.style.height = '';
        button.style.minHeight = '';
        if (!isOpen) {
          item.classList.remove('is-closing', 'is-open');
          setResultState(item, 'closed');
          button.setAttribute('aria-disabled', 'false');
          button.tabIndex = 0;
        }
        item.classList.remove('is-layout-animating');
      };
      if (reducedMotion || Math.abs(from - to) < 1) {
        finish();
        return;
      }
      const animation = shell.animate(
        [{ height: `${from}px` }, { height: `${to}px` }],
        rowMotion[isOpen ? 'open' : 'close']
      );
      rowAnimations.set(shell, animation);
      animation.onfinish = animation.oncancel = () => {
        if (rowAnimations.get(shell) !== animation) return;
        rowAnimations.delete(shell);
        if (animation.playState === 'finished') finish(animation);
      };
      if (Math.abs(buttonFrom - buttonTo) < 1) {
        return;
      }
      const buttonAnimation = button.animate(
        [{ height: `${buttonFrom}px` }, { height: `${buttonTo}px` }],
        rowMotion[isOpen ? 'open' : 'close']
      );
      rowButtonAnimations.set(button, buttonAnimation);
      buttonAnimation.onfinish = buttonAnimation.oncancel = () => {
        if (rowButtonAnimations.get(button) !== buttonAnimation) return;
        rowButtonAnimations.delete(button);
      };
    });
  };
  const measureCompactButtonHeight = (item) => {
    const clone = item.cloneNode(true);
    const cloneButton = clone.querySelector('.row-button');
    const cloneShell = clone.querySelector('.expand-shell');
    clone.classList.remove('is-open', 'is-closing', 'is-layout-animating');
    clone.style.position = 'absolute';
    clone.style.visibility = 'hidden';
    clone.style.pointerEvents = 'none';
    clone.style.width = `${item.getBoundingClientRect().width}px`;
    cloneButton.style.height = '';
    cloneButton.style.minHeight = '';
    cloneShell.style.height = '0px';
    item.parentElement.append(clone);
    const height = cloneButton.getBoundingClientRect().height;
    clone.remove();
    return height;
  };
  const closeRow = (index) => {
    if (!openItems.has(index)) return;
    const item = rows[index];
    const backdrop = item.querySelector('.row-backdrop');
    const shell = item.querySelector('.expand-shell');
    const button = item.querySelector('.row-button');
    const details = item.querySelector('.details');
    const isTabletResults = getComputedStyle(catalog).getPropertyValue('--mk-results-tablet').trim() === '1';
    if (!backdrop || backdrop.dataset.collapsed === 'true') return;
    const layoutNodes = isTabletResults
      ? []
      : [item.querySelector('.row-title'), item.querySelector('.row-button .specs')].filter(Boolean);
    const compactLayoutDeltas = new Map();
    const compactLayoutPaddings = new Map();
    if (layoutNodes.length) {
      const clone = item.cloneNode(true);
      const cloneButton = clone.querySelector('.row-button');
      const cloneShell = clone.querySelector('.expand-shell');
      clone.classList.remove('is-open', 'is-closing', 'is-layout-animating', 'is-finalizing');
      clone.style.position = 'absolute';
      clone.style.visibility = 'hidden';
      clone.style.pointerEvents = 'none';
      clone.style.width = `${item.getBoundingClientRect().width}px`;
      cloneButton.style.height = '';
      cloneButton.style.minHeight = '';
      cloneButton.style.removeProperty('--mk-red-band-shift');
      cloneShell.style.height = '0px';
      item.parentElement.append(clone);
      const cloneButtonTop = cloneButton.getBoundingClientRect().top;
      const buttonTop = button.getBoundingClientRect().top;
      layoutNodes.forEach((node) => {
        const selector = node.classList.contains('row-title') ? '.row-title' : '.row-button .specs';
        const cloneNode = clone.querySelector(selector);
        if (!cloneNode) return;
        const compactOffset = cloneNode.getBoundingClientRect().top - cloneButtonTop;
        const openOffset = node.getBoundingClientRect().top - buttonTop;
        compactLayoutDeltas.set(node, compactOffset - openOffset);
        const nodeStyle = getComputedStyle(node);
        const compactNodeStyle = getComputedStyle(cloneNode);
        compactLayoutPaddings.set(node, {
          fromStart: nodeStyle.paddingBlockStart,
          fromEnd: nodeStyle.paddingBlockEnd,
          toStart: compactNodeStyle.paddingBlockStart,
          toEnd: compactNodeStyle.paddingBlockEnd,
        });
      });
      clone.remove();
    }
    const shellFrom = shell.getBoundingClientRect().height;
    const backdropFrom = backdrop.getBoundingClientRect().height;
    const buttonFrom = button.getBoundingClientRect().height;
    const buttonTo = measureCompactButtonHeight(item);
    const columnLift =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-tag-height')) || 0;
    const backdropTo = Math.max(buttonTo, 0);
    item.classList.add('is-closing');
    shell.style.height = `${shellFrom}px`;
    button.style.height = `${buttonFrom}px`;
    button.style.minHeight = '0px';
    // Remove the red overlay first. The full-height gray underlay remains behind
    // it, so this cannot create a white gap while the card starts collapsing.
    button.style.setProperty('--mk-red-band-shift', '-100%');
    // Keep the SKU return in the same phase as the red band and backdrop.
    item.classList.add('is-sku-returning');
    button.style.height = `${buttonTo}px`;
    button.style.height = `${buttonFrom}px`;
    const compactRowReturn =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-space-8')) || 0;
    const contentLift = isTabletResults ? 0 : columnLift + compactRowReturn;
    rowAnimations.get(shell)?.cancel();
    rowButtonAnimations.get(button)?.cancel();
    layoutNodes.forEach((node) => {
      rowLayoutAnimations.get(node)?.cancel();
      rowLayoutAnimations.delete(node);
    });
    rowBackdropAnimations.get(backdrop)?.cancel();
    rowContentMaskAnimations.get(shell)?.cancel();
    rowNewContentAnimations.get(details)?.cancel();
    backdrop.style.transform = 'none';
    backdrop.style.height = `${backdropFrom}px`;
    shell.style.clipPath = 'inset(0 0 0 0)';
    const shellAnimation = shell.animate(
      [{ height: `${shellFrom}px` }, { height: '0px' }],
      rowMotion.closeBody
    );
    const buttonAnimation = button.animate(
      [{ height: `${buttonFrom}px` }, { height: `${buttonTo}px` }],
      rowMotion.closeBody
    );
    const backdropAnimation = backdrop.animate(
      [{ height: `${backdropFrom}px` }, { height: `${backdropTo}px` }],
      rowMotion.closeBody
    );
    const contentMaskAnimation = shell.animate(
      [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      rowMotion.closeBody
    );
    const contentFadeOffset =
      accordionCloseDuration > 0 ? Math.min(1, contentFadeDuration / accordionCloseDuration) : 1;
    const newContentAnimation = details.animate(
      [
        { transform: 'translate(0, 0)', opacity: 1 },
        {
          transform: `translate(0, -${contentLift * contentFadeOffset}px)`,
          opacity: 0,
          offset: contentFadeOffset,
        },
        { transform: `translate(0, -${contentLift}px)`, opacity: 0 },
      ],
      rowMotion.closeBody
    );
    const layoutAnimations = [];
    layoutNodes.forEach((node) => {
      const deltaY = compactLayoutDeltas.get(node) || 0;
      const padding = compactLayoutPaddings.get(node);
      const animation = node.animate(
        [
          {
            transform: 'translate(0, 0)',
            paddingBlockStart: padding?.fromStart,
            paddingBlockEnd: padding?.fromEnd,
          },
          {
            transform: `translate(0, ${deltaY}px)`,
            paddingBlockStart: padding?.toStart,
            paddingBlockEnd: padding?.toEnd,
          },
        ],
        rowMotion.closeBody
      );
      layoutAnimations.push(animation);
      rowLayoutAnimations.set(node, animation);
      animation.onfinish = animation.oncancel = () => {
        if (rowLayoutAnimations.get(node) !== animation) return;
        rowLayoutAnimations.delete(node);
        if (animation.playState === 'finished') {
          node.style.transform = `translate(0, ${deltaY}px)`;
        }
      };
    });
    rowAnimations.set(shell, shellAnimation);
    rowButtonAnimations.set(button, buttonAnimation);
    rowBackdropAnimations.set(backdrop, backdropAnimation);
    rowContentMaskAnimations.set(shell, contentMaskAnimation);
    rowNewContentAnimations.set(details, newContentAnimation);
    const finalizeClosedRow = () => {
      if (!item.classList.contains('is-closing')) return;
      item.classList.add('is-finalizing');
      // Commit the no-transition state before changing the classes that control
      // the red band and SKU. Otherwise the browser can start one last CSS
      // transition while the WAAPI close timeline is already complete.
      void item.offsetHeight;
      // Remove finished WAAPI effects before clearing their inline styles. With
      // fill:both, a finished transform/opacity effect otherwise survives the
      // class reset and leaves the compact row in the expanded coordinates.
      [
        shellAnimation,
        buttonAnimation,
        backdropAnimation,
        contentMaskAnimation,
        newContentAnimation,
        ...layoutAnimations,
      ].forEach((animation) => animation.cancel());
      // The compact CSS contract restores the SKU coordinate when the open
      // state is removed. Do not briefly re-apply the expanded classes here:
      // that forces the SKU back to the white expanded state and makes the
      // article appear to disappear during the final animation frame.
      item.classList.remove(
        'is-open',
        'is-closing',
        'is-sku-returning',
        'is-layout-animating',
        'is-collapsing'
      );
      openItems.delete(index);
      shell.classList.remove('is-open-shell');
      shell.setAttribute('aria-hidden', 'true');
      shell.style.height = '0px';
      shell.style.clipPath = '';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-disabled', 'false');
      button.tabIndex = 0;
      button.style.height = '';
      button.style.minHeight = '';
      // Keep the pseudo-element at its already-hidden compact position while
      // the expanded-state classes are removed; this prevents a second red-band
      // transition during the final reset.
      button.style.setProperty('--mk-red-band-shift', '-100%');
      backdrop.style.height = '';
      backdrop.style.transform = '';
      delete backdrop.dataset.collapsed;
      details.style.transform = '';
      details.style.opacity = '';
      details.style.minHeight = '';
      const detailMain = item.querySelector('.detail-main');
      if (detailMain) detailMain.style.minHeight = '';
      layoutNodes.forEach((node) => {
        node.style.transform = '';
      });
      window.requestAnimationFrame(() => item.classList.remove('is-finalizing'));
    };
    shellAnimation.onfinish = shellAnimation.oncancel = () => {
      if (rowAnimations.get(shell) !== shellAnimation) return;
      rowAnimations.delete(shell);
      if (shellAnimation.playState === 'finished') shell.style.height = '0px';
    };
    buttonAnimation.onfinish = buttonAnimation.oncancel = () => {
      if (rowButtonAnimations.get(button) !== buttonAnimation) return;
      rowButtonAnimations.delete(button);
      if (buttonAnimation.playState === 'finished') button.style.height = `${buttonTo}px`;
    };
    backdropAnimation.onfinish = backdropAnimation.oncancel = () => {
      if (rowBackdropAnimations.get(backdrop) !== backdropAnimation) return;
      rowBackdropAnimations.delete(backdrop);
      if (backdropAnimation.playState === 'finished') {
        backdrop.style.transform = 'none';
        backdrop.style.height = `${backdropTo}px`;
        backdrop.dataset.collapsed = 'true';
        finalizeClosedRow();
      }
    };
    contentMaskAnimation.onfinish = contentMaskAnimation.oncancel = () => {
      if (rowContentMaskAnimations.get(shell) !== contentMaskAnimation) return;
      rowContentMaskAnimations.delete(shell);
      if (contentMaskAnimation.playState === 'finished') {
        shell.style.clipPath = 'inset(0 0 0 0)';
      }
    };
    newContentAnimation.onfinish = newContentAnimation.oncancel = () => {
      if (rowNewContentAnimations.get(details) !== newContentAnimation) return;
      rowNewContentAnimations.delete(details);
      if (newContentAnimation.playState === 'finished') {
        details.style.transform = `translate(0, -${contentLift}px)`;
        details.style.opacity = '0';
      }
    };
  };
  const openRow = (index) => {
    if (openItems.has(index)) return;
    const item = rows[index];
    renderFits(item, item.querySelector('.fit-search').value);
    if (catalog.classList.contains('view-cards')) item.classList.add('is-open');
    measureFullHeight(item);
    if (catalog.classList.contains('view-cards')) item.classList.remove('is-open');
    const previous = [...openItems][0];
    if (previous !== undefined) {
      // Use the same close timeline as an explicit collapse. The generic
      // changeRows path removes is-open before the SKU return phase finishes,
      // which makes the article jump when another row is opened.
      closeRow(previous);
      openItems.delete(previous);
    }
    openItems.add(index);
    changeRows([[index, true]]);
    item.querySelector('.row-button').focus({ preventScroll: true });
  };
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
    const hiddenRows = [...section.querySelectorAll('.products > .item[hidden]')];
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
    const viewAll = event.target.closest('[data-view-all]');
    if (viewAll) {
      openCompatibility(Number(viewAll.dataset.viewAll), viewAll);
      return;
    }
    const openButton = event.target.closest('.row-button[data-open]');
    if (openButton) {
      const product = products[Number(openButton.dataset.open)];
      const openProductPopup = window.MasterKitComponents?.openProductPopup;
      if (product && openProductPopup) {
        openProductPopup(product.sku, openButton, product).catch((error) =>
          console.error('Product popup failed', error)
        );
        return;
      }
      if (product && typeof window.masterkitOpenProductPopup === 'function') {
        window.masterkitOpenProductPopup(product.sku, openButton, product);
        return;
      }
    }
    const openItem = openButton?.closest('.item.is-open');
    if (openButton && openItem) {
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
