import { newsStories } from '../../fixtures/news.js';

/**
 * @implements {import('../../../domain/contracts/repositories.js').NewsRepository}
 */
export class MockNewsRepository {
  #stories;

  /** @param {import('../../../domain/models/news.js').NewsStory[]} [stories] */
  constructor(stories = newsStories) {
    this.#stories = structuredClone(stories);
  }

  async list() {
    // Promise-based, with no arbitrary delay or artificial first-paint pause.
    return structuredClone(this.#stories);
  }

  async getById(id) {
    return structuredClone(this.#stories.find(story => story.id === id) ?? null);
  }
}
