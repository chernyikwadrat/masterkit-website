/**
 * Existing editorial selection rules, independent of DOM and data source.
 * Selection is injected, so this module does not import concrete configuration.
 *
 * @param {import('../../domain/contracts/repositories.js').NewsRepository} repository
 * @param {{leadCount: number, indexStart: number, spotlightPositions: readonly number[], relatedCount: number}} selection
 */
export function createNewsService(repository, selection) {
  const { leadCount, indexStart, spotlightPositions, relatedCount } = selection;
  return Object.freeze({
    async getListing() {
      const stories = await repository.list();
      const indices = Object.create(null);
      indices.all = stories.slice(indexStart);
      for (const story of stories) {
        (indices[story.category] ??= []).push(story);
      }
      return {
        leads: stories.slice(0, leadCount),
        spotlight: spotlightPositions.map(position => stories[position]).filter(Boolean),
        indices,
      };
    },
    async getArticle(id) {
      return repository.getById(id);
    },
    async getRelatedArticles(article) {
      const stories = await repository.list();
      const candidates = stories.filter(story => story.id !== article.id && story.category !== 'promotions');
      return [
        ...candidates.filter(story => story.category === article.category),
        ...candidates.filter(story => story.category !== article.category),
      ].slice(0, relatedCount);
    },
  });
}
