/**
 * @typedef {'promotions'|'product'|'guides'|'company'|'partners'} NewsCategory
 *
 * @typedef {Object} NewsStory
 * @property {string} id
 * @property {'draft'|'published'|'archived'} [status]
 * @property {string} [language]
 * @property {'standard'|'promotion'} [layout]
 * @property {NewsCategory} category
 * @property {string} date Source date in YYYY-MM-DD format, without formatting.
 * @property {string} title
 * @property {string} detail Plain text, not trusted HTML.
 * @property {string[]} [bodyParagraphs] Additional plain-text paragraphs shown only on the article page.
 * @property {string} [listTitle]
 * @property {string[]} [listItems]
 * @property {{title?: string, items: string[]}[]} [listGroups]
 * @property {number} [listAfterParagraphs]
 * @property {string} [summary]
 * @property {string} [image] Existing asset reference.
 * @property {string} [spotlightImage] Background photo for the spotlight carousel.
 * @property {string} [articleImage] Complementary photo for the standard article.
 * @property {string} [promoImage] Optional wide photo for the promotion article.
 * @property {string} [homeImage] Optional image used by the homepage news card.
 * @property {boolean} [featuredOnHome]
 * @property {number} [homeOrder]
 */
export {};
