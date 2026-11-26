/* Shared behavior for reusable MasterKit components. */
(function () {
  function tokenMilliseconds(name, fallback) {
    var value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    var parsed = parseFloat(value);
    if (!Number.isFinite(parsed)) return fallback;
    return value.endsWith('ms') ? parsed : parsed * 1000;
  }

  function motionEasing(open) {
    var token = '--mk-ease-accordion-close';
    return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || 'linear';
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function setDisclosureIcon(trigger, isOpen) {
    var disclosure = trigger.querySelector('.mk-disclosure-icon, .mk-disclosure, .home-disclosure');
    if (!disclosure) return;
    disclosure.classList.add('mk-disclosure-icon');
    disclosure.textContent = '+';
    disclosure.classList.toggle('is-open', isOpen);
  }

  function stopPanelTransition(panel) {
    if (panel._mkTransitionEnd) panel.removeEventListener('transitionend', panel._mkTransitionEnd);
    if (panel._mkTransitionTimer) window.clearTimeout(panel._mkTransitionTimer);
    if (panel._mkRevealTimer) window.clearTimeout(panel._mkRevealTimer);
    panel._mkTransitionEnd = null;
    panel._mkTransitionTimer = null;
    panel._mkRevealTimer = null;
  }

  function completePanelTransition(panel, open) {
    stopPanelTransition(panel);
    panel.style.transition = '';
    panel.style.overflow = '';
    panel.style.minHeight = panel._mkPanelMinHeight || '';
    panel.style.opacity = open ? '1' : '0';
    panel.style.height = open ? 'auto' : '0px';
    panel.hidden = !open;
  }

  function setPanelState(panel, open, immediate, onStart) {
    if (!panel) return;
    panel.classList.add('mk-disclosure-panel');
    stopPanelTransition(panel);
    panel.setAttribute('aria-hidden', String(!open));
    panel.inert = !open;

    if (!panel._mkPanelPadding) {
      var computed = window.getComputedStyle(panel);
      panel._mkPanelPadding = {
        top: computed.paddingTop,
        bottom: computed.paddingBottom
      };
      panel._mkPanelMinHeight = computed.minHeight;
    }

    if (!open && panel.hidden && panel.getBoundingClientRect().height === 0) {
      panel.style.height = '0px';
      panel.style.opacity = '0';
      panel.style.paddingTop = '0px';
      panel.style.paddingBottom = '0px';
      return;
    }

    var instant = immediate || prefersReducedMotion();
    var noFade = panel.classList.contains('mk-disclosure-panel--no-fade');
    var motionDuration = tokenMilliseconds('--mk-motion-accordion', 360);
    var fastDuration = tokenMilliseconds('--mk-motion-fast', 200);
    var easing = motionEasing(open);
    var currentHeight = panel.getBoundingClientRect().height;
    panel.hidden = false;
    panel.style.overflow = 'hidden';
    panel.style.minHeight = '0px';
    if (open) {
      panel.style.paddingTop = panel._mkPanelPadding.top;
      panel.style.paddingBottom = panel._mkPanelPadding.bottom;
    }
    if (onStart) onStart();

    if (instant) {
      panel.style.transition = 'none';
      panel.style.minHeight = panel._mkPanelMinHeight || '';
      panel.style.height = open ? 'auto' : '0px';
      panel.style.opacity = noFade ? '1' : (open ? '1' : '0');
      panel.style.paddingTop = open ? panel._mkPanelPadding.top : '0px';
      panel.style.paddingBottom = open ? panel._mkPanelPadding.bottom : '0px';
      panel.hidden = !open;
      return;
    }

    var minimumHeight = parseFloat(panel._mkPanelMinHeight) || 0;
    var targetHeight = open ? Math.max(panel.scrollHeight, minimumHeight) : 0;
    panel.style.transition = 'none';
    panel.style.height = currentHeight + 'px';
    panel.style.opacity = noFade ? '1' : (open ? '0' : '1');

    var startTransition = function () {
      panel.style.transition = 'height ' + motionDuration + 'ms ' + easing + ', padding ' + motionDuration + 'ms ' + easing + (noFade ? '' : ', opacity ' + fastDuration + 'ms ease');
      panel.style.height = targetHeight + 'px';
      panel.style.paddingTop = open ? panel._mkPanelPadding.top : '0px';
      panel.style.paddingBottom = open ? panel._mkPanelPadding.bottom : '0px';
      panel.style.opacity = noFade ? '1' : (open ? '1' : '0');
    };
    void panel.offsetHeight;
    requestAnimationFrame(startTransition);

    panel._mkTransitionEnd = function (event) {
      if (event.propertyName !== 'height') return;
      completePanelTransition(panel, open);
    };
    panel.addEventListener('transitionend', panel._mkTransitionEnd);
    panel._mkTransitionTimer = window.setTimeout(function () {
      completePanelTransition(panel, open);
    }, motionDuration + 50);
  }

  function setDisclosureState(trigger, item, panel, open, immediate) {
    trigger.setAttribute('aria-expanded', String(open));
    if (item) item.classList.toggle('is-open', open);
    setDisclosureIcon(trigger, open);
    setPanelState(panel, open, immediate);
  }

  function setNativeDetailsState(details, panel, open, immediate) {
    if (!details || !panel) return;
    var motionDuration = tokenMilliseconds('--mk-motion-accordion', 360);
    if (details._mkCloseTimer) window.clearTimeout(details._mkCloseTimer);
    details._mkCloseTimer = null;

    if (open) {
      /* Keep the panel measurable while the native details element is opening. */
      panel.hidden = false;
      panel.style.height = '0px';
      panel.style.opacity = '0';
      details.open = true;
      setPanelState(panel, true, immediate);
      return;
    }

    /* Keep details open until the shared height transition has finished. */
    details.open = true;
    setPanelState(panel, false, immediate);
    if (immediate || prefersReducedMotion()) {
      details.open = false;
      return;
    }

    function closeNativeDetails(event) {
      if (event.propertyName !== 'height') return;
      details.open = false;
      details._mkCloseTimer = null;
      panel.removeEventListener('transitionend', closeNativeDetails);
    }
    panel.addEventListener('transitionend', closeNativeDetails);
    details._mkCloseTimer = window.setTimeout(function () {
      details.open = false;
      details._mkCloseTimer = null;
      panel.removeEventListener('transitionend', closeNativeDetails);
    }, motionDuration + 50);
  }

  function lockMobileClubScroll(group, duration) {
    if (!group || !group.classList.contains('home-club-top') || !window.matchMedia('(max-width: 650px)').matches) return;
    var root = document.documentElement;
    var body = document.body;
    root.style.overflowAnchor = 'none';
    body.style.overflowAnchor = 'none';
    if (group._mkClubScrollUnlockTimer) window.clearTimeout(group._mkClubScrollUnlockTimer);
    group._mkClubScrollUnlockTimer = window.setTimeout(function () {
      root.style.overflowAnchor = '';
      body.style.overflowAnchor = '';
      group._mkClubScrollUnlockTimer = null;
    }, duration || tokenMilliseconds('--mk-motion-accordion', 360) + 80);
  }

  function parseCssTime(value) {
    var text = String(value || '').trim();
    var amount = parseFloat(text);
    if (!isFinite(amount)) return 0;
    return text.endsWith('ms') ? amount : amount * 1000;
  }

  function getNativeDetailsSwitchDelay(group, immediate) {
    /* Native details groups share the same open/close path. The club accordion
       must not wait for a page-specific lead before opening the next panel. */
    return 0;
  }

  function clearNativeDetailsSwitchDelay(group) {
    if (!group || !group._mkAccordionDelayTimer) return;
    window.clearTimeout(group._mkAccordionDelayTimer);
    group._mkAccordionDelayTimer = null;
    if (group._mkAccordionPendingDetails) group._mkAccordionPendingDetails.classList.remove('is-pending');
    group._mkAccordionPendingDetails = null;
  }

  function bindDisclosureGroup(options) {
    var rootSelector = options.rootSelector;
    var itemSelector = options.itemSelector;
    var triggerSelector = options.triggerSelector;
    var panelSelector = options.panelSelector;
    var groupName = options.groupName || 'mk-disclosure';

    document.querySelectorAll(rootSelector).forEach(function (group) {
      group.querySelectorAll(triggerSelector).forEach(function (trigger, index) {
        var item = trigger.closest(itemSelector);
        var panel = item && item.querySelector(panelSelector);
        if (!item || !panel) return;

        if (!panel.id) panel.id = groupName + '-panel-' + index;
        trigger.setAttribute('aria-controls', panel.id);
        var initiallyOpen = trigger.getAttribute('aria-expanded') === 'true' || item.classList.contains('is-open');
        setDisclosureState(trigger, item, panel, initiallyOpen, true);

        trigger.addEventListener('click', function () {
          var isOpen = trigger.getAttribute('aria-expanded') === 'true';
          group.querySelectorAll(triggerSelector).forEach(function (otherTrigger) {
            if (otherTrigger === trigger) return;
            var otherItem = otherTrigger.closest(itemSelector);
            var otherPanel = otherItem && otherItem.querySelector(panelSelector);
            setDisclosureState(otherTrigger, otherItem, otherPanel, false, false);
          });
          setDisclosureState(trigger, item, panel, !isOpen, false);
          if (rootSelector === '[data-section-accordion-group]') {
            trigger.dispatchEvent(new CustomEvent('mk:accordion-change', {
              bubbles: true,
              detail: { id: item.id, open: !isOpen }
            }));
          }
        });
      });
    });
  }

  function bindNativeDetails() {
    document.querySelectorAll('.accordion details').forEach(function (details, index) {
      var summary = details.querySelector(':scope > summary');
      var panel = details.querySelector(':scope > .mk-disclosure-panel') || details.querySelector(':scope > p');
      if (!summary || !panel) return;

      details.classList.add('mk-details');
      panel.classList.add('mk-disclosure-panel');
      summary.setAttribute('role', 'button');
      summary.setAttribute('aria-expanded', String(details.open));
      details.classList.toggle('is-open', summary.getAttribute('aria-expanded') === 'true');
      setPanelState(panel, summary.getAttribute('aria-expanded') === 'true', true);
      var group = details.parentElement;
      var immediate = group && group.hasAttribute('data-mk-accordion-immediate');

      summary.addEventListener('click', function (event) {
        event.preventDefault();
        var open = summary.getAttribute('aria-expanded') === 'true';
        var group = details.parentElement;
        var immediate = Boolean(group && group.hasAttribute('data-mk-accordion-immediate'));
        var mobileClub = Boolean(group && group.classList.contains('home-club-top') && window.matchMedia('(max-width: 650px)').matches);
        lockMobileClubScroll(group);
        clearNativeDetailsSwitchDelay(group);
        group.querySelectorAll(':scope > details').forEach(function (otherDetails) {
          if (otherDetails === details) return;
          var otherSummary = otherDetails.querySelector(':scope > summary');
          var otherPanel = otherDetails.querySelector(':scope > .mk-disclosure-panel') || otherDetails.querySelector(':scope > p');
          if (otherSummary && otherPanel) {
            otherSummary.setAttribute('aria-expanded', 'false');
            otherDetails.classList.remove('is-open');
            setNativeDetailsState(otherDetails, otherPanel, false, immediate);
          }
        });
        if (open) {
          if (group && group.classList.contains('home-club-top')) return;
          setNativeDetailsState(details, panel, false, immediate);
          summary.setAttribute('aria-expanded', 'false');
          details.classList.remove('is-open');
          return;
        }

        var switchDelay = getNativeDetailsSwitchDelay(group, immediate);
        if (!switchDelay) {
          setNativeDetailsState(details, panel, true, immediate);
          summary.setAttribute('aria-expanded', 'true');
          details.classList.add('is-open');
          return;
        }

        details.classList.add('is-pending');
        group._mkAccordionPendingDetails = details;
        group._mkAccordionDelayTimer = window.setTimeout(function () {
          group._mkAccordionDelayTimer = null;
          group._mkAccordionPendingDetails = null;
          details.classList.remove('is-pending');
          setNativeDetailsState(details, panel, true, false);
          summary.setAttribute('aria-expanded', 'true');
          details.classList.add('is-open');
        }, switchDelay);
      });
    });

    document.querySelectorAll('.home-page .home-club-top.accordion').forEach(function (group) {
      var desktopQuery = window.matchMedia('(min-width: 1024px)');
      var initialTimer = null;
      var intervalTimer = null;
      var interval = parseCssTime(window.getComputedStyle(group).getPropertyValue('--mk-motion-club-accordion-interval'));
      var details = Array.prototype.slice.call(group.querySelectorAll(':scope > details'));
      if (!interval || details.length < 2) return;

      if (window.matchMedia('(max-width: 650px)').matches && !details.some(function (item) {
        return item.classList.contains('is-open') || item.open;
      })) {
        var firstSummary = details[0].querySelector(':scope > summary');
        if (firstSummary) firstSummary.click();
      }

      function rotateClubAccordion() {
        var currentIndex = details.findIndex(function (item) {
          return item.classList.contains('is-open') || item.open;
        });
        var nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % details.length;
        var nextSummary = details[nextIndex].querySelector(':scope > summary');
        if (nextSummary) nextSummary.click();
      }

      function stopClubAccordion() {
        if (initialTimer) window.clearTimeout(initialTimer);
        if (intervalTimer) window.clearInterval(intervalTimer);
        initialTimer = null;
        intervalTimer = null;
        group._mkClubAccordionTimer = null;
      }

      function startClubAccordion() {
        if (!desktopQuery.matches || prefersReducedMotion()) return;
        initialTimer = window.setTimeout(rotateClubAccordion, 0);
        intervalTimer = window.setInterval(rotateClubAccordion, interval);
        group._mkClubAccordionTimer = intervalTimer;
      }

      function syncClubAccordion() {
        stopClubAccordion();
        startClubAccordion();
      }

      syncClubAccordion();
      desktopQuery.addEventListener('change', syncClubAccordion);
    });
  }

  function addCompatibilityClass(selector, className) {
    document.querySelectorAll(selector).forEach(function (element) {
      element.classList.add(className);
    });
  }

  function bindTagLabels(root) {
    (root || document).querySelectorAll('.mk-tag, .search-mode-tag').forEach(function (tag) {
      if (tag.querySelector(':scope > .mk-tag__label')) return;
      var text = Array.from(tag.childNodes).filter(function (node) {
        return node.nodeType === Node.TEXT_NODE && node.textContent.trim();
      });
      if (!text.length) return;
      var label = document.createElement('span');
      label.className = 'mk-tag__label';
      text.forEach(function (node) { label.appendChild(node); });
      tag.appendChild(label);
    });
  }

  addCompatibilityClass('.home-button, .home-catalog-link, .home-club-link, .cta-search button', 'mk-button');
  addCompatibilityClass('.tag', 'mk-tag');
  bindTagLabels();
  new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      mutation.addedNodes.forEach(function (node) {
        if (node.nodeType === Node.ELEMENT_NODE) bindTagLabels(node);
      });
    });
  }).observe(document.body, { childList: true, subtree: true });
  addCompatibilityClass('.home-news-card, .news-feature, .news-tile, .related-card, .partner-card, .contact-card, .market-card, .warranty-card, .promo-callout', 'mk-card');

  bindNativeDetails();
  bindDisclosureGroup({
    rootSelector: '[data-section-accordion-group]',
    itemSelector: '.catalog-section',
    triggerSelector: '.accordion-trigger',
    panelSelector: '.section-content',
    groupName: 'catalog-section'
  });

  window.MasterKitComponents = {
    bindDisclosureGroup: bindDisclosureGroup,
    bindNativeDetails: bindNativeDetails,
    setPanelState: setPanelState,
    addCompatibilityClass: addCompatibilityClass
  };
}());
