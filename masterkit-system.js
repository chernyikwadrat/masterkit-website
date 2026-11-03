/* Keep the documentation values sourced from the live CSS token contract. */
(function () {
  var root = document.documentElement;
  document.querySelectorAll('[data-token-value]').forEach(function (element) {
    var token = element.getAttribute('data-token-value');
    var value = window.getComputedStyle(root).getPropertyValue(token).trim();
    element.textContent = value || '—';
  });
}());
