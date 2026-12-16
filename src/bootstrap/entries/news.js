import { getSiteApplication } from '../site-application.js';
import { mountNews } from '../../presentation/pages/news.js';
import { newsCategories, newsMessages, newsDateFormat } from '../../config/news.js';

const { news } = getSiteApplication();
const id = new URLSearchParams(location.search).get('id');
const isArticle = Boolean(document.querySelector('[data-article-title]'));

// Fetch only the data the current page needs. Rendering starts after data is ready.
const story = isArticle && id ? await news.getArticle(id) : null;
const related = story
  ? await news.getRelatedArticles(story).catch(error => {
    console.error('MasterKit related news initialization failed', error);
    return [];
  })
  : [];
const article = isArticle ? { id, story, related } : null;
const listing = isArticle ? null : await news.getListing();
mountNews({
  listing,
  article,
  categories: newsCategories,
  messages: newsMessages,
  dateConfig: newsDateFormat,
});
