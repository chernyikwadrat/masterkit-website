import test from 'node:test';
import assert from 'node:assert/strict';
import { BrowserNewsAdminRepository, BrowserNewsRepository, NEWS_STORAGE_KEY } from '../../src/infrastructure/repositories/browser/news-repository.js';

function createStorage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
}

test('browser repository persists edited article blocks and hides drafts from public reads', async () => {
  const localStorage = createStorage();
  const sessionStorage = createStorage();
  global.window = { localStorage, sessionStorage, location: { search: '' }, dispatchEvent() {} };
  const admin = new BrowserNewsAdminRepository();
  const publicRepository = new BrowserNewsRepository();
  const original = (await admin.listAll()).find(story => story.id === 'wheel-bearings');
  await admin.save({ ...original, bodyParagraphs: ['Edited paragraph.'], status: 'draft' });
  assert.equal((await publicRepository.getById('wheel-bearings')), null);
  const persisted = (await admin.listAll()).find(story => story.id === 'wheel-bearings');
  assert.deepEqual(persisted.bodyParagraphs, ['Edited paragraph.']);
  assert.equal(localStorage.getItem(NEWS_STORAGE_KEY) != null, true);
  delete global.window;
});
