import { escapeHtml } from '../../components/html-escape.js';

export function newsImagePath(file) {
  return file?.startsWith('https://') || file?.startsWith('/') ? file : `assets/figma/pages/${file}`;
}

export function newsCardMarkup(story, layout, formatDate) {
  const date = `<time class="mk-card__meta" datetime="${escapeHtml(story.date)}">${formatDate(story)}</time>`;
  const indexDetails =
    '<span class="mk-tag label news-index-card__details"><span class="mk-tag__label">Подробнее</span></span>';
  const photo = story.image ? newsImagePath(story.image) : '';
  const heading = layout === 'spotlight' ? 'heading-2' : layout === 'index' ? 'heading-3' : 'mk-card__title';
  return `
    <a class="mk-card news-${layout}-card" href="masterkit-news-article.html?id=${encodeURIComponent(story.id)}">
      <div class="mk-card__body">
        <div class="mk-card__content">
          <h2 class="${heading}">${escapeHtml(story.title)}</h2>
          ${layout === 'index' ? `<p class="body news-index-card__preview">${escapeHtml(story.summary || story.detail || '')}</p>` : `<p class="body">${escapeHtml(story.summary || '')}</p>`}
        </div>
        ${layout === 'spotlight' ? '<span class="home-news-card__more label">Подробнее</span>' : ''}
        ${layout === 'index' ? `<div class="news-index-card__footer">${date}${indexDetails}</div>` : layout === 'spotlight' ? '' : `<div>${date}</div>`}
      </div>
      ${layout === 'lead' ? `<div class="news-lead-card__photo"><img class="mk-card__media" src="${escapeHtml(photo)}" alt=""></div>` : ''}
    </a>`;
}
