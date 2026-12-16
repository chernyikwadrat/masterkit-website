export const newsCategories = Object.freeze({
  "promotions": "Акции",
  "product": "Продукция",
  "guides": "Советы",
  "company": "О компании",
  "partners": "Партнёрам"
});

export const newsSelection = Object.freeze({
  leadCount: 2,
  indexStart: 3,
  relatedCount: 3,
  spotlightPositions: Object.freeze([2, 0, 1]),
});

export const newsMessages = Object.freeze({
  notFound: 'Публикация не найдена',
  relatedArticles: 'Другие новости',
  allPublications: 'Показаны все публикации',
  categoryCount: count => `Публикаций в рубрике: ${count}`,
  slideLabel: (position, total, title) => `Публикация ${position} из ${total}: ${title}`,
  pageTitle: title => `MasterKit — ${title}`,
  articleMeta: (category, date) => `${category} | ${date}`,
});

export const newsDateFormat = Object.freeze({
  locale: 'ru-RU',
  options: Object.freeze({ day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }),
});
