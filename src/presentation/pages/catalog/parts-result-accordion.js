import {
  measureCompactButtonHeight,
  readTabletAccordionHeader,
  lockTabletAccordionHeader,
  unlockTabletAccordionHeader,
} from '../../components/parts-accordion-measurement.js';

export function createPartsResultAccordion({
  catalog,
  renderFits,
  accordionDuration,
  accordionCloseDuration,
}) {
  const openItems = new Set();
  const rows = [...catalog.querySelectorAll('.item')];
  const rowAnimations = new Map();
  const rowButtonAnimations = new Map();
  const rowLayoutAnimations = new Map();
  const rowBackdropAnimations = new Map();
  const rowContentMaskAnimations = new Map();
  const rowNewContentAnimations = new Map();
  const rowMotion = {
    open: { duration: accordionDuration, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' },
    close: {
      duration: accordionCloseDuration,
      delay: accordionDuration,
      easing: 'cubic-bezier(.42,0,.58,1)',
      fill: 'both',
    },
    closeBody: {
      duration: accordionCloseDuration,
      delay: 0,
      easing: 'cubic-bezier(.42,0,.58,1)',
      fill: 'both',
    },
  };

  const syncExpandedSpecsOffset = (item) => {
    const details = item.querySelector('.details');
    const summary = item.querySelector('.row-button .specs');
    if (!details || !summary) return;
    // Measure the whole summary box, including its responsive padding. Measuring
    // only the last text line loses that padding and lets the detail specs start
    // on top of a two- or three-line right column.
    // Use the summary's own height rather than page coordinates. During the
    // first measurement the details shell may not yet have its final absolute
    // position, which turns a coordinate delta into a page-sized offset.
    const offset = summary.getBoundingClientRect().height;
    item.style.setProperty('--mk-expanded-specs-offset', `${Math.max(offset, 0)}px`);
  };
  const measureFullHeight = (item) => {
    const detail = item.querySelector('.details');
    const main = item.querySelector('.detail-main');
    const query = item.querySelector('.fit-search').value;
    const wasOpen = item.classList.contains('is-open');
    const wasComponentOpen = item.classList.contains('mk-catalog-result--open');
    const wasComponentClosed = item.classList.contains('mk-catalog-result--closed');
    if (!wasOpen) item.classList.add('is-open');
    if (wasComponentClosed) item.classList.remove('mk-catalog-result--closed');
    if (!wasComponentOpen) item.classList.add('mk-catalog-result--open');
    syncExpandedSpecsOffset(item);
    if (query.trim()) renderFits(item, '');
    const isMobileResults = getComputedStyle(catalog).getPropertyValue('--mk-results-mobile').trim() === '1';
    detail.style.minHeight = '';
    main.style.minHeight = '';
    const mainHeight = main.scrollHeight;
    main.style.minHeight = `${mainHeight}px`;
    let height = detail.scrollHeight;
    if (isMobileResults) {
      // The temporary measurement lock must not become the mobile accordion's
      // final inline height; mobile details are content-sized.
      main.style.minHeight = '';
      detail.style.minHeight = '';
      height = detail.scrollHeight;
    }
    detail.style.minHeight = `${height}px`;
    item.dataset.baseHeight = String(height);
    if (isMobileResults) {
      main.style.minHeight = '';
      detail.style.minHeight = '';
    }
    if (query.trim()) renderFits(item, query);
    if (!wasOpen) item.classList.remove('is-open');
    if (!wasComponentOpen) item.classList.remove('mk-catalog-result--open');
    if (wasComponentClosed) item.classList.add('mk-catalog-result--closed');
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
    // Keep the expanded component geometry mounted through the close timeline.
    // The WAAPI height animation owns the collapse; switching to compact layout
    // before it finishes makes the detail columns overlap for one or more frames.
    item.classList.toggle('mk-catalog-result--open', state === 'open' || state === 'closing');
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
      node.style.opacity = '';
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
    const isMobileResults = getComputedStyle(catalog).getPropertyValue('--mk-results-mobile').trim() === '1';
    if (isMobileResults) {
      changes.forEach(([index, isOpen]) => {
        if (isOpen) openMobileAccordionRow(index);
        else closeMobileAccordionRow(index);
      });
      return;
    }
    if (isTabletResults) {
      changes.forEach(([index, isOpen]) => {
        if (isOpen) openTabletAccordionRow(index);
        else closeTabletAccordionRow(index);
      });
      return;
    }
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
      const layoutPaddings = new Map(
        layoutNodes.map((node) => {
          const style = getComputedStyle(node);
          return [node, { fromStart: style.paddingBlockStart, fromEnd: style.paddingBlockEnd }];
        })
      );
      return {
        index,
        isOpen,
        item,
        shell,
        button,
        layoutNodes,
        layoutFrom,
        layoutPaddings,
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
    states.forEach(
      ({ index, isOpen, item, shell, button, layoutNodes, layoutFrom, layoutPaddings, from, buttonFrom }) => {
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
        const layoutAnimations = reducedMotion
          ? []
          : layoutNodes
              .map((node) => {
                const fromRect = layoutFrom.get(node);
                const toRect = node.getBoundingClientRect();
                const deltaX = fromRect.left - toRect.left;
                const deltaY = fromRect.top - toRect.top;
                if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return null;
                const padding = layoutPaddings.get(node);
                const targetStyle = getComputedStyle(node);
                const animation = node.animate(
                  [
                    {
                      transform: `translate(${deltaX}px, ${deltaY}px)`,
                      paddingBlockStart: padding?.fromStart,
                      paddingBlockEnd: padding?.fromEnd,
                    },
                    {
                      transform: 'translate(0, 0)',
                      paddingBlockStart: targetStyle.paddingBlockStart,
                      paddingBlockEnd: targetStyle.paddingBlockEnd,
                    },
                  ],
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
      }
    );
  };
  const openTabletAccordionRow = (index) => {
    const item = rows[index];
    const shell = item?.querySelector('.expand-shell');
    const button = item?.querySelector('.row-button');
    const disclosure = item?.querySelector('.mk-disclosure');
    if (!item || !shell || !button) return;
    const isMobileResults = getComputedStyle(catalog).getPropertyValue('--mk-results-mobile').trim() === '1';
    const shellFrom = shell.getBoundingClientRect().height;
    const buttonFrom = button.getBoundingClientRect().height;
    const headerSnapshot = readTabletAccordionHeader(item, button);
    const shellTo = Number(item.dataset.baseHeight) || 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    rowAnimations.get(shell)?.cancel();
    rowContentMaskAnimations.get(shell)?.cancel();
    rowContentMaskAnimations.delete(shell);
    rowButtonAnimations.get(button)?.cancel();
    item.getAnimations().forEach((animation) => animation.cancel());
    shell.getAnimations().forEach((animation) => animation.cancel());
    updateRow(index, true);
    if (isMobileResults) unlockTabletAccordionHeader(item, button);
    else lockTabletAccordionHeader(item, button, headerSnapshot);
    // The header keeps its measured compact height while the detail shell grows;
    // otherwise the open class can shrink the button before the accordion begins.
    button.style.height = `${buttonFrom}px`;
    button.style.minHeight = '0px';
    disclosure?.style.setProperty('inset-block-start', headerSnapshot.disclosureTop || '50%');
    disclosure?.style.setProperty('transform', 'translateY(-50%) scale(1)');
    disclosure?.style.setProperty('transition', 'none');
    shell.style.position = 'static';
    shell.style.inset = 'auto';
    shell.style.zIndex = 'auto';
    shell.style.overflow = 'hidden';
    item.style.overflow = 'hidden';
    shell.classList.add('is-open-shell');
    item.style.height = '';
    shell.style.height = `${shellFrom}px`;

    const finalize = () => {
      // The shell is the only animated height. The item follows it in normal
      // flow, so the parent cannot fight the child with a second height tween.
      item.style.height = '';
      shell.style.height = isMobileResults ? '' : `${shellTo}px`;
      if (isMobileResults) item.querySelector('.details')?.style.removeProperty('min-height');
      // Keep the compact header lock while the row is open. Removing it here
      // creates a final layout pass after the height animation and causes a jerk.
    };
    if (reducedMotion || Math.abs(shellTo - shellFrom) < 1) {
      finalize();
      return;
    }
    let shellAnimation;
    shellAnimation = shell.animate(
      [{ height: `${shellFrom}px` }, { height: `${shellTo}px` }],
      rowMotion.open
    );
    rowAnimations.set(shell, shellAnimation);
    shellAnimation.onfinish = () => {
      if (rowAnimations.get(shell) !== shellAnimation) return;
      rowAnimations.delete(shell);
      finalize();
    };
    shellAnimation.oncancel = () => {
      if (rowAnimations.get(shell) === shellAnimation) rowAnimations.delete(shell);
    };
  };
  const closeTabletAccordionRow = (index) => {
    if (!openItems.has(index)) return;
    const item = rows[index];
    const shell = item.querySelector('.expand-shell');
    const button = item.querySelector('.row-button');
    const disclosure = item.querySelector('.mk-disclosure');
    if (!shell || !button) return;
    const isMobileResults = getComputedStyle(catalog).getPropertyValue('--mk-results-mobile').trim() === '1';
    const shellFrom = shell.getBoundingClientRect().height;
    const buttonFrom = button.getBoundingClientRect().height;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    rowAnimations.get(shell)?.cancel();
    rowContentMaskAnimations.get(shell)?.cancel();
    rowContentMaskAnimations.delete(shell);
    rowButtonAnimations.get(button)?.cancel();
    shell.getAnimations().forEach((animation) => animation.cancel());
    button.getAnimations().forEach((animation) => animation.cancel());
    item.classList.add('is-closing');
    setResultState(item, 'closing');
    if (isMobileResults) unlockTabletAccordionHeader(item, button);
    else lockTabletAccordionHeader(item, button);
    shell.classList.add('is-open-shell');
    shell.style.position = 'static';
    shell.style.inset = 'auto';
    shell.style.zIndex = 'auto';
    shell.style.overflow = 'hidden';
    item.style.overflow = 'hidden';
    shell.style.height = `${shellFrom}px`;
    item.style.height = '';
    button.style.height = `${buttonFrom}px`;
    button.style.minHeight = '0px';
    disclosure?.style.setProperty('inset-block-start', '50%');
    disclosure?.style.setProperty('transform', 'translateY(-50%) scale(1)');
    disclosure?.style.setProperty('transition', 'none');
    button.setAttribute('aria-disabled', 'true');
    button.tabIndex = -1;

    const finalize = () => {
      if (!item.classList.contains('is-closing')) return;
      rowAnimations.delete(shell);
      rowButtonAnimations.delete(button);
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
      item.style.height = '';
      button.style.height = '';
      button.style.minHeight = '';
      unlockTabletAccordionHeader(item, button);
      shell.style.position = '';
      shell.style.inset = '';
      shell.style.zIndex = '';
      shell.style.overflow = '';
      item.style.overflow = '';
      disclosure?.style.removeProperty('inset-block-start');
      disclosure?.style.removeProperty('transform');
      disclosure?.style.removeProperty('transition');
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-disabled', 'false');
      button.tabIndex = 0;
      setResultState(item, 'closed');
    };

    if (reducedMotion || shellFrom < 1) {
      finalize();
      return;
    }
    const shellAnimation = shell.animate([{ height: `${shellFrom}px` }, { height: '0px' }], rowMotion.open);
    rowAnimations.set(shell, shellAnimation);
    shellAnimation.onfinish = shellAnimation.oncancel = () => {
      if (rowAnimations.get(shell) !== shellAnimation) return;
      if (shellAnimation.playState === 'finished') finalize();
      else rowAnimations.delete(shell);
    };
  };
  // Mobile uses a deliberately separate accordion path. It only animates the
  // detail shell in normal flow; the compact header is never measured, locked,
  // translated, or height-tweened during the transition.
  const openMobileAccordionRow = (index) => {
    const item = rows[index];
    const shell = item?.querySelector('.expand-shell');
    const button = item?.querySelector('.row-button');
    if (!item || !shell || !button) return;

    const shellTo = Number(item.dataset.baseHeight) || 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    rowAnimations.get(shell)?.cancel();
    rowAnimations.delete(shell);
    shell.getAnimations().forEach((animation) => animation.cancel());
    updateRow(index, true);
    unlockTabletAccordionHeader(item, button);
    button.style.height = '';
    button.style.minHeight = '';
    shell.style.position = 'static';
    shell.style.inset = 'auto';
    shell.style.zIndex = 'auto';
    shell.style.overflow = 'hidden';
    shell.style.height = '0px';
    item.style.overflow = 'hidden';
    shell.classList.add('is-open-shell');

    const finish = () => {
      shell.style.height = '';
      button.style.height = '';
      button.style.minHeight = '';
      item.style.overflow = '';
    };

    if (reducedMotion || shellTo < 1) {
      finish();
      return;
    }

    const animation = shell.animate([{ height: '0px' }, { height: `${shellTo}px` }], rowMotion.open);
    rowAnimations.set(shell, animation);
    animation.onfinish = () => {
      if (rowAnimations.get(shell) !== animation) return;
      rowAnimations.delete(shell);
      finish();
    };
    animation.oncancel = () => {
      if (rowAnimations.get(shell) === animation) rowAnimations.delete(shell);
    };
  };
  const closeMobileAccordionRow = (index) => {
    if (!openItems.has(index)) return;
    const item = rows[index];
    const shell = item?.querySelector('.expand-shell');
    const button = item?.querySelector('.row-button');
    if (!item || !shell || !button) return;

    const shellFrom = shell.getBoundingClientRect().height;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    rowAnimations.get(shell)?.cancel();
    rowAnimations.delete(shell);
    shell.getAnimations().forEach((animation) => animation.cancel());
    item.classList.add('is-closing');
    setResultState(item, 'closing');
    unlockTabletAccordionHeader(item, button);
    shell.style.position = 'static';
    shell.style.inset = 'auto';
    shell.style.zIndex = 'auto';
    shell.style.overflow = 'hidden';
    shell.style.height = `${shellFrom}px`;
    item.style.overflow = 'hidden';
    button.style.height = '';
    button.style.minHeight = '';
    button.setAttribute('aria-disabled', 'true');
    button.tabIndex = -1;

    const finish = () => {
      if (!item.classList.contains('is-closing')) return;
      rowAnimations.delete(shell);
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
      shell.style.position = '';
      shell.style.inset = '';
      shell.style.zIndex = '';
      shell.style.overflow = '';
      item.style.overflow = '';
      button.style.height = '';
      button.style.minHeight = '';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-disabled', 'false');
      button.tabIndex = 0;
      setResultState(item, 'closed');
    };

    if (reducedMotion || shellFrom < 1) {
      finish();
      return;
    }

    const animation = shell.animate([{ height: `${shellFrom}px` }, { height: '0px' }], rowMotion.open);
    rowAnimations.set(shell, animation);
    animation.onfinish = () => {
      if (rowAnimations.get(shell) !== animation) return;
      rowAnimations.delete(shell);
      finish();
    };
    animation.oncancel = () => {
      if (rowAnimations.get(shell) === animation) rowAnimations.delete(shell);
    };
  };
  const closeRowLegacy = (index) => {
    if (!openItems.has(index)) return;
    const item = rows[index];
    const backdrop = item.querySelector('.row-backdrop');
    const shell = item.querySelector('.expand-shell');
    const button = item.querySelector('.row-button');
    const details = item.querySelector('.details');
    if (!backdrop || backdrop.dataset.collapsed === 'true') return;
    button.getAnimations().forEach((animation) => animation.cancel());
    const layoutNodes = [item.querySelector('.row-title'), item.querySelector('.row-button .specs')].filter(
      Boolean
    );
    const compactLayoutDeltas = new Map();
    const compactLayoutPaddings = new Map();
    if (layoutNodes.length) {
      const clone = item.cloneNode(true);
      const cloneButton = clone.querySelector('.row-button');
      const cloneShell = clone.querySelector('.expand-shell');
      clone.classList.remove(
        'is-open',
        'is-closing',
        'is-layout-animating',
        'is-finalizing',
        'mk-catalog-result--open',
        'mk-catalog-result--closing'
      );
      clone.classList.add('mk-catalog-result--closed');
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
    setResultState(item, 'closing');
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
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-space-2')) || 0;
    const contentLift = columnLift + compactRowReturn;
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
    // The button is the row's in-flow height. Drive it with the component CSS
    // transition so it shrinks continuously with the shell.
    void button.offsetHeight;
    button.style.height = `${buttonTo}px`;
    const backdropAnimation = backdrop.animate(
      [{ height: `${backdropFrom}px` }, { height: `${backdropTo}px` }],
      rowMotion.closeBody
    );
    const contentMaskAnimation = shell.animate(
      [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      rowMotion.closeBody
    );
    const newContentAnimation = details.animate(
      [
        { transform: 'translate(0, 0)', opacity: 1 },
        { transform: 'translate(0, 0)', opacity: 1 },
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
      };
    });
    rowAnimations.set(shell, shellAnimation);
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
        backdropAnimation,
        contentMaskAnimation,
        newContentAnimation,
        ...layoutAnimations,
      ].forEach((animation) => animation.cancel());
      item.classList.remove(
        'is-open',
        'is-closing',
        'is-sku-returning',
        'is-layout-animating',
        'is-collapsing'
      );
      setResultState(item, 'closed');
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
      button.style.transition = '';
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
        node.style.opacity = '';
      });
      window.requestAnimationFrame(() => item.classList.remove('is-finalizing'));
    };
    shellAnimation.onfinish = shellAnimation.oncancel = () => {
      if (rowAnimations.get(shell) !== shellAnimation) return;
      rowAnimations.delete(shell);
      if (shellAnimation.playState === 'finished') {
        shell.style.height = '0px';
      }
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
  // Keep the catalog's established close choreography: the red band, content
  // fade, column return, and row height share one reversible timeline.
  const closeRow = (index) => {
    const isTabletResults = getComputedStyle(catalog).getPropertyValue('--mk-results-tablet').trim() === '1';
    const isMobileResults = getComputedStyle(catalog).getPropertyValue('--mk-results-mobile').trim() === '1';
    if (isMobileResults) {
      closeMobileAccordionRow(index);
      return;
    }
    if (isTabletResults) {
      closeTabletAccordionRow(index);
      return;
    }
    closeRowLegacy(index);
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
  return { openRow, closeRow, refreshOpenHeights };
}
