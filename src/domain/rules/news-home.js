/**
 * Editorial selection shared by every surface that promotes news on the home page.
 * The caller owns rendering; this module owns eligibility and ordering.
 */
export function selectHomeNews(stories, limit = 4) {
  if (!Array.isArray(stories)) return [];
  return stories
    .filter(story => story.status === 'published' && story.featuredOnHome === true)
    .sort((a, b) => (a.homeOrder ?? 0) - (b.homeOrder ?? 0) || b.date.localeCompare(a.date))
    .slice(0, limit);
}
