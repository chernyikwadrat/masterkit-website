import test from 'node:test';
import assert from 'node:assert/strict';
import { selectHomeNews } from '../../src/domain/rules/news-home.js';

const story = (id, overrides = {}) => ({
  id, status: 'published', featuredOnHome: true, homeOrder: 0, date: '2026-01-01', ...overrides,
});

test('home selection uses only published featured stories and stable editorial order', () => {
  const selected = selectHomeNews([
    story('later', { homeOrder: 2, date: '2026-02-01' }),
    story('draft', { status: 'draft', homeOrder: 1 }),
    story('not-featured', { featuredOnHome: false, homeOrder: 0 }),
    story('first', { homeOrder: 1, date: '2026-03-01' }),
  ]);
  assert.deepEqual(selected.map(item => item.id), ['first', 'later']);
});

test('home selection returns an empty state instead of inventing fallback stories', () => {
  assert.deepEqual(selectHomeNews([story('draft', { status: 'draft' })]), []);
});
