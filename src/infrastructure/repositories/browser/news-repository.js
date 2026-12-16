import { newsStories } from '../../fixtures/news.js';
import { normalizeNewsStory, validateNewsStories } from '../../../domain/rules/news-validation.js';

export const NEWS_STORAGE_KEY = 'masterkit.news.v1';

function clone(value) {
  return structuredClone(value);
}

function normalize(story) { return normalizeNewsStory(story); }

function readStories() {
  if (typeof window === 'undefined') return newsStories.map(normalize);
  try {
    const raw = window.localStorage.getItem(NEWS_STORAGE_KEY);
    if (!raw) return validateNewsStories(newsStories);
    const parsed = JSON.parse(raw);
    return validateNewsStories(parsed);
  } catch (error) {
    throw new Error('Stored news data is invalid. Restore a valid JSON export before continuing.', { cause: error });
  }
}

export function readNewsStoriesSnapshot() { return clone(readStories()); }

export function writeNewsStories(stories) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(validateNewsStories(stories)));
  window.dispatchEvent(new CustomEvent('masterkit:news-updated'));
}

function canPreview() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('preview') === '1' && params.get('token') && params.get('token') === window.sessionStorage.getItem('masterkit.news.preview-token');
}

/** Browser persistence adapter. Replace this adapter with HTTP in production. */
export class BrowserNewsRepository {
  async list() {
    return clone(readStories().filter(story => story.status === 'published'));
  }

  async getById(id) {
    const story = readStories().find(item => item.id === id && (item.status === 'published' || canPreview()));
    return story ? clone(story) : null;
  }
}

export class BrowserNewsAdminRepository {
  async listAll() { return clone(readStories()); }

  async replaceAll(stories) {
    const normalized = validateNewsStories(stories);
    writeNewsStories(normalized);
    return clone(normalized);
  }

  async save(story) {
    const stories = readStories();
    const next = normalize(story);
    const index = stories.findIndex(item => item.id === next.id);
    if (index === -1 && stories.some(item => item.id === next.id)) throw new Error(`News id already exists: ${next.id}`);
    if (index === -1) stories.push(next);
    else stories[index] = next;
    stories.sort((a, b) => b.date.localeCompare(a.date));
    writeNewsStories(stories);
    return clone(next);
  }

  async remove(id) {
    writeNewsStories(readStories().filter(story => story.id !== id));
  }
}
