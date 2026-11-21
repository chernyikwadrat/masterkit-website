/* Warranty accordions use the shared .accordion > details contract. */
(function () {
  var navigation = document.querySelector('.warranty-page-tags');
  if (!navigation) return;

  var sidebar = document.querySelector('.warranty-sidebar');
  var content = document.querySelector('.warranty-content');
  var appeal = document.querySelector('#appeal');
  var documents = document.querySelector('#documents');
  var tabletQuery = window.matchMedia('(max-width: 1023px)');

  function syncAppealPlacement() {
    if (!sidebar || !content || !appeal || !documents) return;

    if (tabletQuery.matches) {
      content.insertBefore(appeal, documents);
    } else if (appeal.parentNode !== sidebar) {
      sidebar.appendChild(appeal);
    }
  }

  syncAppealPlacement();
  tabletQuery.addEventListener('change', syncAppealPlacement);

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
    var threshold = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-header-height')) || 72) + 32;
    var current = sections[0];
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= threshold) current = section;
    });
    setActive(current);
  }

  window.addEventListener('scroll', updateActive, { passive: true });
  window.addEventListener('resize', updateActive);
  updateActive();
})();
