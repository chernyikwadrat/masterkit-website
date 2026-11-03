(function () {
  const buttons = Array.from(document.querySelectorAll('[data-news-filter]'));
  const cards = Array.from(document.querySelectorAll('[data-news-type]'));
  if (!buttons.length || !cards.length) return;

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.newsFilter;
      buttons.forEach((item) => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      cards.forEach((card) => {
        card.hidden = filter !== 'all' && card.dataset.newsType !== filter;
      });
    });
  });
}());
