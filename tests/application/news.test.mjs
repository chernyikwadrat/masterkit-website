import assert from 'node:assert/strict';
import test from 'node:test';
import { MockNewsRepository } from '../../src/infrastructure/repositories/mock/news-repository.js';
import { createApplication } from '../../src/bootstrap/composition-root.js';

const story = (id, category = 'product') => ({ id, category, date: '2026-11-27', title: id, detail: id });

test('mock reads are asynchronous and cannot mutate fixtures or another consumer', async () => {
  const seed = [story('a')];
  const repository = new MockNewsRepository(seed);
  seed[0].title = 'mutated input';
  const pending = repository.list();
  assert.ok(pending instanceof Promise);
  const first = await pending;
  first[0].title = 'mutated list';
  const single = await repository.getById('a');
  assert.equal(single.title, 'a');
  single.title = 'mutated single';
  assert.equal((await repository.list())[0].title, 'a');
  assert.equal(await repository.getById('missing'), null);
});

test('editorial selection preserves lead, spotlight, index and category order', async () => {
  const stories = [story('a'), story('b', 'guides'), story('c'), story('d', 'guides')];
  const app = createApplication({ newsRepository: new MockNewsRepository(stories) });
  const result = await app.news.getListing();
  assert.deepEqual(result.leads.map(item => item.id), ['a', 'b']);
  assert.deepEqual(result.spotlight.map(item => item.id), ['c', 'a', 'b']);
  assert.deepEqual(result.indices.all.map(item => item.id), ['d']);
  assert.deepEqual(result.indices.product.map(item => item.id), ['a', 'c']);
  assert.deepEqual(result.indices.guides.map(item => item.id), ['b', 'd']);
});

test('empty and partial datasets do not invent stories', async () => {
  const empty = createApplication({ newsRepository: new MockNewsRepository([]) });
  const result = await empty.news.getListing();
  assert.deepEqual(result.leads, []);
  assert.deepEqual(result.spotlight, []);
  assert.deepEqual(result.indices.all, []);
  assert.equal(await empty.news.getArticle('missing'), null);
  const partial = createApplication({ newsRepository: new MockNewsRepository([story('a')]) });
  assert.deepEqual((await partial.news.getListing()).spotlight.map(item => item.id), ['a']);
});

test('a different repository works through the same composition root', async () => {
  const calls = [];
  const repository = {
    async list() { calls.push('list'); return [story('from-api')]; },
    async getById(id) { calls.push(id); return story(id); },
  };
  const { news } = createApplication({ newsRepository: repository });
  assert.equal((await news.getListing()).leads[0].id, 'from-api');
  assert.equal((await news.getArticle('article-id')).id, 'article-id');
  assert.deepEqual(calls, ['list', 'article-id']);
});

test('transport errors stay distinct from empty and missing results', async () => {
  const failure = new Error('network unavailable');
  const { news } = createApplication({ newsRepository: {
    async list() { throw failure; },
    async getById() { throw failure; },
  } });
  await assert.rejects(news.getListing(), error => error === failure);
  await assert.rejects(news.getArticle('a'), error => error === failure);
});
