const normalize = value => String(value || '').trim().toLocaleLowerCase('ru');

/** Existing grouping contract, including stable group and network identifiers. */
export function groupDealerResults(dealers, byBrand) {
  const groups = new Map();
  dealers.forEach(dealer => {
    const groupName = byBrand ? dealer.name : dealer.city;
    const rowName = byBrand ? dealer.city : dealer.name;
    const group = groups.get(groupName) || { city: groupName, networks: [], byBrand };
    let network = group.networks.find(item => item.name === rowName);
    if (!network) {
      network = { id: `network-${dealer.id}`, name: rowName, website: dealer.website, dealers: [], byBrand };
      group.networks.push(network);
    }
    network.dealers.push(dealer);
    groups.set(groupName, group);
  });
  return [...groups.values()];
}

/** @param {import('../../domain/contracts/repositories.js').DealerRepository} repository */
export function createDealerService(repository) {
  return Object.freeze({
    async getDirectory() {
      const [dealers, partners] = await Promise.all([repository.list(), repository.getPartners()]);
      return {
        partners,
        getById: id => dealers.find(dealer => dealer.id === id) ?? null,
        filter({ type, query }) {
          const value = normalize(query);
          return dealers.filter(dealer => dealer.type === type && (!value ||
            [dealer.name, dealer.city, dealer.address, dealer.website].some(field => normalize(field).includes(value))));
        },
        inferView(query, type, currentView) {
          const value = normalize(query);
          if (!value) return 'cities';
          const scoped = dealers.filter(dealer => dealer.type === type);
          const seller = scoped.some(dealer => [dealer.name, dealer.website].some(field => normalize(field).includes(value)));
          const location = scoped.some(dealer => [dealer.city, dealer.address].some(field => normalize(field).includes(value)));
          if (seller && !location) return 'dealers';
          if (location && !seller) return 'cities';
          return currentView;
        },
        group: groupDealerResults,
      };
    },
    async getPartnerCards(marketplaceDescription) {
      const partners = await repository.getPartners();
      const card = ({ name, website, type }) => ({ name, website, mapQuery: name, mapType: type });
    const marketplaceLinks = new Map((partners.marketplaceLinks ?? []).map(item => [item.name, item.url]));
      return {
        contacts: partners.contacts,
        sets: {
          wholesale: partners.networks.filter(({ type }) => type === 'Оптовые').map(card),
          retail: partners.networks.filter(({ type }) => type === 'Розничные').map(card),
          marketplaces: partners.marketplaces.map(name => ({ name, description: marketplaceDescription, url: marketplaceLinks.get(name) ?? '' })),
        },
      };
    },
  });
}
