/* Warranty accordions use the shared .accordion > details contract. */
(function () {
  var navigation = document.querySelector('.warranty-page-tags');
  if (!navigation) return;

  var sidebar = document.querySelector('.warranty-sidebar');
  var heroHeading = document.querySelector('.hero-title-wrap');
  var content = document.querySelector('.warranty-content');
  var appeal = document.querySelector('#appeal');
  var documents = document.querySelector('#documents');
  var mobileQuery = window.matchMedia('(max-width: 650px)');

  function syncAppealPlacement() {
    if (!sidebar || !content || !appeal || !documents) return;

    // The appeal steps belong to the editorial content rail at every viewport.
    // Keeping them there avoids coupling the section to the sticky navigation
    // sidebar and lets the page scroll through the block in document order.
    if (appeal.parentNode !== content || appeal.nextElementSibling !== documents) {
      content.insertBefore(appeal, documents);
    }
  }

  syncAppealPlacement();

  function initAppealOverlay() {
    var previousSection = appeal && appeal.previousElementSibling;
    if (!appeal || !previousSection) return;

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var frame = 0;
    var sync = function () {
      frame = 0;
      if (reducedMotion.matches) {
        document.body.style.setProperty('--warranty-appeal-progress', '0');
        return;
      }

      var rect = previousSection.getBoundingClientRect();
      var progress = Math.max(0, Math.min(1, -rect.top / rect.height));
      document.body.style.setProperty('--warranty-appeal-progress', String(progress * (2 - progress)));
    };
    var requestSync = function () {
      if (!frame) frame = window.requestAnimationFrame(sync);
    };

    window.addEventListener('scroll', requestSync, { passive: true });
    window.addEventListener('resize', requestSync);
    reducedMotion.addEventListener('change', requestSync);
    sync();
  }

  initAppealOverlay();

  var links = Array.prototype.slice.call(navigation.querySelectorAll('a[href^="#"]'));
  var sections = links.map(function (link) {
    return document.querySelector(link.getAttribute('href'));
  }).filter(Boolean);

  function setActive(section) {
    links.forEach(function (link) {
      var active = section && link.getAttribute('href') === '#' + section.id;
      link.classList.toggle('mk-tag--active', active);
    });
  }

  function updateActive() {
    if (mobileQuery.matches) {
      setActive(null);
      return;
    }

    var threshold = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-header-height')) || 72) + 32;
    var current = sections[0];
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= threshold) current = section;
    });
    setActive(current);
  }

  function syncNavigationPlacement() {
    var container = mobileQuery.matches ? heroHeading : sidebar;
    if (container && navigation.parentNode !== container) {
      container[mobileQuery.matches ? 'appendChild' : 'prepend'](navigation);
    }
    links.forEach(function (link) {
      link.classList.toggle('mk-tag--on-dark', mobileQuery.matches);
    });
    updateActive();
  }

  mobileQuery.addEventListener('change', syncNavigationPlacement);
  window.addEventListener('scroll', updateActive, { passive: true });
  window.addEventListener('resize', updateActive);
  syncNavigationPlacement();
})();
