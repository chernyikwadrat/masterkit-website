import { newsImagePath, newsCardMarkup } from './card-markup.js';

function createArticleParagraph(text, className = '') {
  const paragraph = document.createElement('p');
  if (className) paragraph.className = className;
  paragraph.textContent = text;
  return paragraph;
}

function createArticleHeading(text) {
  const heading = document.createElement('h2');
  heading.className = 'heading-3';
  heading.textContent = text;
  return heading;
}

function createArticleList(items) {
  const list = document.createElement('ul');
  list.className = 'article-list';
  for (const item of items) {
    const listItem = document.createElement('li');
    listItem.textContent = item;
    list.append(listItem);
  }
  return list;
}

function splitFirstSentence(text) {
  const match = text.match(/^(.+?[.!?…])(?:\s+|$)([\s\S]*)$/);
  return match ? [match[1], match[2]] : [text, ''];
}

function insertRelatedArticles(articleBody, stories, label, formatDate) {
  if (!stories.length) return;
  const related = document.createElement('nav');
  related.className = 'related news-index-related';
  related.setAttribute('aria-label', label);
  related.innerHTML = stories.map((story) => newsCardMarkup(story, 'index', formatDate)).join('');
  articleBody.after(related);
}

export function renderNewsArticle({ articleTitle, article, categories, messages, formatDate }) {
  const { id, story, related = [] } = article;
  if (story) {
    document.title = messages.pageTitle(story.title);
    const promoArticle = document.querySelector('[data-promo-article]');
    const isPromotion = story.layout === 'promotion' || story.category === 'promotions';
    const articleShell = document.querySelector('article.article-body');
    document.body.classList.remove('promo-article-page');
    document.querySelectorAll('.article-back .mk-tag__label').forEach((label) => {
      label.textContent = isPromotion ? 'Ко всем акциям' : 'Ко всем новостям';
    });
    const header = document.querySelector('.mk-topbar');
    header?.classList.remove('on-dark');
    header?.classList.add('on-light');
    if (promoArticle) promoArticle.hidden = true;
    if (articleShell) articleShell.hidden = false;
    if (isPromotion && promoArticle) {
      document.body.classList.add('promo-article-page');
      header?.classList.remove('on-light');
      header?.classList.add('on-dark');
      promoArticle.hidden = false;
      promoArticle.querySelector('[data-promo-hero-image]').src = newsImagePath(
        story.promoImage ?? story.spotlightImage ?? story.image
      );
      promoArticle.querySelector('[data-promo-title]').textContent = story.title;
      promoArticle.querySelector('[data-promo-meta]').textContent = messages.articleMeta(
        categories[story.category],
        formatDate(story)
      );
      promoArticle.querySelector('[data-promo-summary]').textContent = story.summary || story.detail || '';
      // The hero is the only promotion-specific block. The club bar and
      // legacy promo body are intentionally removed in favour of the
      // canonical news article body below.
      promoArticle.querySelector('.promo-article__clubbar')?.setAttribute('hidden', '');
      promoArticle.querySelector('.promo-article__body')?.setAttribute('hidden', '');
      articleShell.hidden = false;
    }
    document.querySelector('.article-title').hidden = false;
    articleTitle.textContent = story.title;
    document.querySelector('[data-article-meta]').textContent = messages.articleMeta(
      categories[story.category],
      formatDate(story)
    );
    const copy = document.querySelector('[data-article-copy]');
    const bodyParagraphs = story.bodyParagraphs ?? [];
    const [leadSentence, leadRemainder] = splitFirstSentence(story.detail || '');
    const content = [
      ...(leadSentence ? [createArticleHeading(leadSentence)] : []),
      ...(story.summary ? [createArticleParagraph(story.summary)] : []),
      ...(leadRemainder ? [createArticleParagraph(leadRemainder)] : []),
    ];
    const listAfter = Math.max(
      0,
      Math.min(story.listAfterParagraphs ?? bodyParagraphs.length, bodyParagraphs.length)
    );
    const appendLists = () => {
      if (story.listGroups?.length) {
        for (const group of story.listGroups) {
          if (group.title) content.push(createArticleParagraph(group.title));
          content.push(createArticleList(group.items));
        }
        return;
      }
      if (story.listItems?.length) {
        if (story.listTitle) content.push(createArticleParagraph(story.listTitle));
        content.push(createArticleList(story.listItems));
      }
    };
    bodyParagraphs.forEach((text, index) => {
      content.push(createArticleParagraph(text));
      if (index + 1 === listAfter) appendLists();
    });
    if ((story.listItems?.length || story.listGroups?.length) && listAfter === 0) appendLists();
    copy.replaceChildren(...content);
    if (story.image) {
      const images = document.createElement('div');
      images.className = 'article-images';
      const imageFiles = [...new Set([story.image, story.articleImage].filter(Boolean))];
      images.classList.toggle('is-single', imageFiles.length === 1);
      for (const file of imageFiles) {
        const image = document.createElement('img');
        image.src = newsImagePath(file);
        image.alt = '';
        images.append(image);
      }
      const heading = copy.querySelector('.heading-3');
      const imageAnchor = heading?.nextElementSibling || heading || copy.querySelector('p');
      if (imageAnchor) imageAnchor.after(images);
      else copy.append(images);
    }
    insertRelatedArticles(copy.closest('.article-body'), related, messages.relatedArticles, formatDate);
  } else if (id) {
    articleTitle.textContent = messages.notFound;
  }
}
