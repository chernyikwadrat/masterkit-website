import assert from 'node:assert/strict';
import test from 'node:test';
import { createApplication } from '../../src/bootstrap/composition-root.js';
import { MockDealerRepository } from '../../src/infrastructure/repositories/mock/dealer-repository.js';

const records = [
  { id: 'a', name: 'Сеть', city: 'Москва', address: 'Тверская', website: 'example.test', type: 'Оптовые' },
  { id: 'b', name: 'Сеть', city: 'Казань', address: 'Баумана', website: 'example.test', type: 'Оптовые' },
  { id: 'c', name: 'Магазин', city: 'Москва', address: 'Арбат', website: 'retail.test', type: 'Розничные' },
];

test('filter respects dealer type and normalized query across all searchable fields', async () => {
  const { dealers } = createApplication({ dealerRepository: new MockDealerRepository({ dealers: records }) });
  const directory = await dealers.getDirectory();
  assert.deepEqual(directory.filter({ type: 'Оптовые', query: ' мОскВа ' }).map(d => d.id), ['a']);
  assert.deepEqual(directory.filter({ type: 'Розничные', query: 'сеть' }), []);
  assert.deepEqual(directory.filter({ type: 'Оптовые', query: 'EXAMPLE.TEST' }).map(d => d.id), ['a', 'b']);
  assert.equal(directory.getById('unknown'), null);
});

test('grouping preserves source order, stable IDs and city/network direction', async () => {
  const { dealers } = createApplication({ dealerRepository: new MockDealerRepository({ dealers: records }) });
  const directory = await dealers.getDirectory();
  const wholesale = directory.filter({ type: 'Оптовые', query: '' });
  assert.deepEqual(directory.group(wholesale, false).map(g => g.city), ['Москва', 'Казань']);
  const networks = directory.group(wholesale, true);
  assert.equal(networks.length, 1);
  assert.equal(networks[0].city, 'Сеть');
  assert.deepEqual(networks[0].networks.map(n => [n.id, n.name]), [['network-a', 'Москва'], ['network-b', 'Казань']]);
});

test('view inference keeps the current view for ambiguous or unmatched input', async () => {
  const { dealers } = createApplication({ dealerRepository: new MockDealerRepository({ dealers: records }) });
  const directory = await dealers.getDirectory();
  assert.equal(directory.inferView('сеть', 'Оптовые', 'cities'), 'dealers');
  assert.equal(directory.inferView('тверская', 'Оптовые', 'dealers'), 'cities');
  assert.equal(directory.inferView('unknown', 'Оптовые', 'dealers'), 'dealers');
  assert.equal(directory.inferView('', 'Оптовые', 'dealers'), 'cities');
});

test('partner and dealer data remain isolated between repository consumers', async () => {
  const repository = new MockDealerRepository({ dealers: records });
  const first = await repository.getPartners();
  first.contacts.email = 'changed';
  first.networks.length = 0;
  assert.notEqual((await repository.getPartners()).contacts.email, 'changed');
  assert.ok((await repository.getPartners()).networks.length > 0);
  const list = await repository.list();
  list[0].name = 'changed';
  assert.equal((await repository.list())[0].name, 'Сеть');
});

test('marketplace destinations remain optional and flow through the partner contract', async () => {
  const repository = new MockDealerRepository({
    dealers: records,
    partners: {
      contacts: { email: 'info@example.test', phone: '+70000000000', phoneLabel: '+7 000 000 00 00' },
      networks: [],
      marketplaces: ['Wildberries'],
      marketplaceLinks: [{ name: 'Wildberries', url: 'https://example.test/wildberries' }],
    },
  });
  const { dealers } = createApplication({ dealerRepository: repository });
  const cards = await dealers.getPartnerCards('Официальная витрина.');
  assert.deepEqual(cards.sets.marketplaces, [{ name: 'Wildberries', description: 'Официальная витрина.', url: 'https://example.test/wildberries' }]);
});
