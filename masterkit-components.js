/* Shared behavior for reusable MasterKit components. */
(function () {
  var motionDuration = 360;
  var motionEasing = 'cubic-bezier(0.4, 0, 0.2, 1)';

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function setDisclosureIcon(trigger, isOpen) {
    var disclosure = trigger.querySelector('.mk-disclosure, .home-disclosure, .warranty-benefit-icon, .warranty-faq-icon');
    if (!disclosure) return;
    disclosure.classList.add('mk-disclosure-icon');
    disclosure.textContent = '+';
    disclosure.classList.toggle('is-open', isOpen);
  }

  function stopPanelTransition(panel) {
    if (panel._mkTransitionEnd) panel.removeEventListener('transitionend', panel._mkTransitionEnd);
    if (panel._mkTransitionTimer) window.clearTimeout(panel._mkTransitionTimer);
    panel._mkTransitionEnd = null;
    panel._mkTransitionTimer = null;
  }

  function completePanelTransition(panel, open) {
    stopPanelTransition(panel);
    panel.style.transition = '';
    panel.style.overflow = '';
    panel.style.height = open ? 'auto' : '0px';
    panel.hidden = !open;
  }

  function setPanelState(panel, open, immediate) {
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
    }

    if (!open && panel.hidden && panel.getBoundingClientRect().height === 0) {
      panel.style.height = '0px';
      panel.style.opacity = '0';
      panel.style.paddingTop = '0px';
      panel.style.paddingBottom = '0px';
      return;
    }

    var instant = immediate || prefersReducedMotion();
    panel.hidden = false;
    panel.style.overflow = 'hidden';
    if (open) {
      panel.style.paddingTop = panel._mkPanelPadding.top;
      panel.style.paddingBottom = panel._mkPanelPadding.bottom;
    }

    if (instant) {
      panel.style.transition = 'none';
      panel.style.height = open ? 'auto' : '0px';
      panel.style.opacity = open ? '1' : '0';
      panel.style.paddingTop = open ? panel._mkPanelPadding.top : '0px';
      panel.style.paddingBottom = open ? panel._mkPanelPadding.bottom : '0px';
      panel.hidden = !open;
      return;
    }

    var currentHeight = panel.getBoundingClientRect().height;
    var targetHeight = open ? panel.scrollHeight : 0;
    panel.style.transition = 'none';
    panel.style.height = currentHeight + 'px';
    panel.style.opacity = open ? '0' : '1';

    requestAnimationFrame(function () {
      panel.style.transition = 'height ' + motionDuration + 'ms ' + motionEasing + ', padding ' + motionDuration + 'ms ' + motionEasing + ', opacity 220ms ease';
      panel.style.height = targetHeight + 'px';
      panel.style.paddingTop = open ? panel._mkPanelPadding.top : '0px';
      panel.style.paddingBottom = open ? panel._mkPanelPadding.bottom : '0px';
      panel.style.opacity = open ? '1' : '0';
    });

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

  function parseCssTime(value) {
    var text = String(value || '').trim();
    var amount = parseFloat(text);
    if (!isFinite(amount)) return 0;
    return text.endsWith('ms') ? amount : amount * 1000;
  }

  function getNativeDetailsSwitchDelay(group, immediate) {
    if (immediate || prefersReducedMotion() || !group || !group.classList.contains('home-club-top')) return 0;
    var styles = window.getComputedStyle(group);
    return parseCssTime(styles.getPropertyValue('--mk-motion-accordion-close-lead'));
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
      var panel = details.querySelector(':scope > p');
      if (!summary || !panel) return;

      details.classList.add('mk-details');
      panel.classList.add('mk-disclosure-panel');
      summary.setAttribute('role', 'button');
      summary.setAttribute('aria-expanded', String(details.open));
      details.classList.toggle('is-open', summary.getAttribute('aria-expanded') === 'true');
      setPanelState(panel, summary.getAttribute('aria-expanded') === 'true', true);
      var immediate = details.parentElement && details.parentElement.hasAttribute('data-mk-accordion-immediate');

      summary.addEventListener('click', function (event) {
        event.preventDefault();
        var open = summary.getAttribute('aria-expanded') === 'true';
        var group = details.parentElement;
        clearNativeDetailsSwitchDelay(group);
        group.querySelectorAll(':scope > details').forEach(function (otherDetails) {
          if (otherDetails === details) return;
          var otherSummary = otherDetails.querySelector(':scope > summary');
          var otherPanel = otherDetails.querySelector(':scope > p');
          if (otherSummary && otherPanel) {
            otherSummary.setAttribute('aria-expanded', 'false');
            otherDetails.classList.remove('is-open');
            setNativeDetailsState(otherDetails, otherPanel, false, immediate);
          }
        });
        if (open) {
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
      if (prefersReducedMotion()) return;
      var interval = parseCssTime(window.getComputedStyle(group).getPropertyValue('--mk-motion-club-accordion-interval'));
      var details = Array.prototype.slice.call(group.querySelectorAll(':scope > details'));
      if (!interval || details.length < 2) return;

      function rotateClubAccordion() {
        var currentIndex = details.findIndex(function (item) {
          return item.classList.contains('is-open') || item.open;
        });
        var nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % details.length;
        var nextSummary = details[nextIndex].querySelector(':scope > summary');
        if (nextSummary) nextSummary.click();
      }

      window.setTimeout(rotateClubAccordion, 0);
      group._mkClubAccordionTimer = window.setInterval(rotateClubAccordion, interval);
    });
  }

  function addCompatibilityClass(selector, className) {
    document.querySelectorAll(selector).forEach(function (element) {
      element.classList.add(className);
    });
  }

  addCompatibilityClass('.home-button, .home-catalog-link, .home-club-link, .cta-search button', 'mk-button');
  addCompatibilityClass('.tag', 'mk-tag');
  addCompatibilityClass('.home-news-card, .news-feature, .news-tile, .related-card, .partner-card, .contact-card, .market-card, .map-card, .warranty-card, .promo-callout', 'mk-card');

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
    setPanelState: setPanelState,
    addCompatibilityClass: addCompatibilityClass
  };
}());
