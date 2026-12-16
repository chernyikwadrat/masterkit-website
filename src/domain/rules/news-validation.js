export const NEWS_CATEGORIES = Object.freeze(['promotions', 'product', 'guides', 'company', 'partners']);
export const NEWS_LAYOUTS = Object.freeze(['standard', 'promotion']);
export const NEWS_STATUSES = Object.freeze(['draft', 'published', 'archived']);

export class NewsValidationError extends TypeError {
  constructor(message, issues = []) {
    super(message);
    this.name = 'NewsValidationError';
    this.issues = issues;
  }
}

function issue(path, message) { return `${path}: ${message}`; }
function requiredString(value, path, issues) {
  if (typeof value !== 'string' || !value.trim()) issues.push(issue(path, 'required non-empty string'));
  return typeof value === 'string' ? value.trim() : '';
}
function optionalString(value, path, issues) {
  if (value == null || value === '') return '';
  if (typeof value !== 'string') issues.push(issue(path, 'expected string'));
  return typeof value === 'string' ? value.trim() : '';
}
function lines(value, path, issues) {
  if (value == null) return [];
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || !item.trim())) {
    issues.push(issue(path, 'expected a non-empty string array'));
    return [];
  }
  return value.map(item => item.trim());
}
function listGroups(value, path, issues) {
  if (value == null) return [];
  if (!Array.isArray(value)) { issues.push(issue(path, 'expected an array')); return []; }
  return value.map((group, index) => {
    if (!group || typeof group !== 'object' || !Array.isArray(group.items)) {
      issues.push(issue(`${path}[${index}]`, 'expected { title?, items }'));
      return { items: [] };
    }
    return { title: optionalString(group.title, `${path}[${index}].title`, issues), items: lines(group.items, `${path}[${index}].items`, issues) };
  });
}
function asset(value, path, issues) {
  const normalized = optionalString(value, path, issues);
  if (normalized && (/^http:\/\//i.test(normalized) || /[\s"'<>\\\x00-\x1f\x7f]/.test(normalized) || normalized.includes('..'))) {
    issues.push(issue(path, 'expected HTTPS URL or safe asset path'));
  }
  return normalized;
}

export function normalizeNewsStory(input) {
  const story = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const issues = [];
  const id = requiredString(story.id, 'id', issues);
  if (id && !/^[a-z0-9][a-z0-9-]*$/.test(id)) issues.push(issue('id', 'use lowercase ASCII slug characters only'));
  const category = requiredString(story.category, 'category', issues);
  if (category && !NEWS_CATEGORIES.includes(category)) issues.push(issue('category', 'unknown category'));
  const status = story.status ?? 'published';
  if (!NEWS_STATUSES.includes(status)) issues.push(issue('status', 'unknown status'));
  const layout = story.layout ?? (category === 'promotions' ? 'promotion' : 'standard');
  if (!NEWS_LAYOUTS.includes(layout)) issues.push(issue('layout', 'unknown layout'));
  if ((category === 'promotions') !== (layout === 'promotion')) {
    issues.push(issue('layout', 'promotion layout must use promotions category and vice versa'));
  }
  const date = requiredString(story.date, 'date', issues);
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) issues.push(issue('date', 'expected YYYY-MM-DD'));
  const parsedDate = date ? new Date(`${date}T00:00:00Z`) : null;
  if (parsedDate && (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date)) issues.push(issue('date', 'invalid calendar date'));
  const normalized = {
    ...story,
    id, status, language: optionalString(story.language, 'language', issues) || 'ru', category, layout, date,
    title: requiredString(story.title, 'title', issues),
    detail: requiredString(story.detail, 'detail', issues),
    summary: optionalString(story.summary, 'summary', issues),
    bodyParagraphs: lines(story.bodyParagraphs, 'bodyParagraphs', issues),
    listTitle: optionalString(story.listTitle, 'listTitle', issues),
    listItems: lines(story.listItems, 'listItems', issues),
    listGroups: listGroups(story.listGroups, 'listGroups', issues),
    image: asset(story.image, 'image', issues),
    articleImage: asset(story.articleImage, 'articleImage', issues),
    spotlightImage: asset(story.spotlightImage, 'spotlightImage', issues),
    promoImage: asset(story.promoImage, 'promoImage', issues),
    homeImage: asset(story.homeImage, 'homeImage', issues),
    featuredOnHome: story.featuredOnHome === true,
    homeOrder: story.homeOrder == null || story.homeOrder === '' ? 0 : Number(story.homeOrder),
  };
  if (!Number.isInteger(normalized.homeOrder) || normalized.homeOrder < 0) issues.push(issue('homeOrder', 'expected a non-negative integer'));
  if (story.listAfterParagraphs != null && (!Number.isInteger(story.listAfterParagraphs) || story.listAfterParagraphs < 0)) {
    issues.push(issue('listAfterParagraphs', 'expected a non-negative integer'));
  }
  if (issues.length) throw new NewsValidationError('Invalid news story', issues);
  return structuredClone(normalized);
}

export function validateNewsStories(stories) {
  if (!Array.isArray(stories)) throw new NewsValidationError('News snapshot must be an array');
  const normalized = stories.map(normalizeNewsStory);
  const ids = new Set();
  const duplicates = normalized.filter(story => ids.has(story.id) || (ids.add(story.id), false));
  if (duplicates.length) throw new NewsValidationError(`Duplicate news ids: ${duplicates.map(story => story.id).join(', ')}`);
  return normalized.sort((a, b) => b.date.localeCompare(a.date));
}
