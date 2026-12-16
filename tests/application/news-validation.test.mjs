import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNewsStory, validateNewsStories, NewsValidationError } from '../../src/domain/rules/news-validation.js';

const validStory = {
  id: 'winter-promo', category: 'promotions', date: '2026-12-01', title: 'Зимняя акция',
  detail: 'Вступительный текст статьи.', bodyParagraphs: ['Первый абзац.'], listItems: ['Пункт'],
};

test('news normalization supplies a layout compatible with the article templates', () => {
  const story = normalizeNewsStory(validStory);
  assert.equal(story.layout, 'promotion');
  assert.deepEqual(story.bodyParagraphs, ['Первый абзац.']);
  assert.deepEqual(story.listItems, ['Пункт']);
});

test('news validation rejects malformed stories before persistence', () => {
  assert.throws(() => normalizeNewsStory({ ...validStory, id: 'Duplicate ID' }), NewsValidationError);
  assert.throws(() => normalizeNewsStory({ ...validStory, date: 'yesterday' }), NewsValidationError);
  assert.throws(() => normalizeNewsStory({ ...validStory, image: 'http://unsafe.example/image.jpg' }), NewsValidationError);
  assert.throws(() => normalizeNewsStory({ ...validStory, category: 'guides', layout: 'promotion' }), NewsValidationError);
});

test('news snapshots reject duplicate ids atomically', () => {
  assert.throws(() => validateNewsStories([validStory, { ...validStory, title: 'Second' }]), NewsValidationError);
});
