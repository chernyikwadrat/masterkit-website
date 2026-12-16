const optionalFields = Symbol('optional fields');

function invalid(path, expected) {
  throw new TypeError(`${path}: expected ${expected}`);
}

function string(value, path) {
  return typeof value === 'string' ? value : invalid(path, 'string');
}

function nonEmpty(value, path) {
  return string(value, path).trim() ? value : invalid(path, 'nonempty string');
}

function pattern(regex, expected) {
  return (value, path) => regex.test(string(value, path)) ? value : invalid(path, expected);
}

function oneOf(...values) {
  return (value, path) => values.includes(value) ? value : invalid(path, values.join(' | '));
}

function optional(decode) {
  return { [optionalFields]: decode };
}

function object(value, path) {
  if (!value || Array.isArray(value) || typeof value !== 'object') invalid(path, 'object');
  return value;
}

function shape(fields) {
  return (value, path = 'response') => {
    object(value, path);
    const entries = [];
    for (const [key, decode] of Object.entries(fields)) {
      if (decode[optionalFields] && !Object.hasOwn(value, key)) continue;
      entries.push([key, (decode[optionalFields] ?? decode)(value[key], `${path}.${key}`)]);
    }
    return Object.fromEntries(entries);
  };
}

function list(decode) {
  return (value, path = 'response') => {
    if (!Array.isArray(value)) invalid(path, 'array');
    return value.map((item, index) => decode(item, `${path}[${index}]`));
  };
}

function uniqueItems(items, key, path) {
  if (new Set(items.map(item => item[key])).size !== items.length) invalid(path, `unique ${key}`);
  return items;
}

const strings = list(string);
const groupId = pattern(/^[a-z0-9][a-z0-9_-]*$/, 'category key using lowercase ASCII');
const sku = pattern(/^[A-Z0-9][A-Z0-9._/-]*$/, 'uppercase SKU');

function assetPath(value, path) {
  string(value, path);
  if (!value || /[\s"'<>\\\x00-\x1f\x7f]/.test(value)) invalid(path, 'asset URL or path');
  if (value.startsWith('https://')) {
    const url = new URL(value);
    if (!url.username && !url.password) return value;
  }
  if (!value.startsWith('//') && !value.includes(':') && !value.startsWith('#')) return value;
  return invalid(path, 'HTTPS URL or relative asset path');
}

const vehicleFields = {
  make: nonEmpty, model: nonEmpty, modification: string, dates: string,
  engineCode: string, fuel: string, powerHp: string,
};
const vehicle = shape({ ...vehicleFields, vehicleId: nonEmpty });
const applicabilityRow = shape({ ...vehicleFields, vehicleId: nonEmpty, displacement: string, bodyStyle: optional(string) });
const product = shape({
  sku, description: nonEmpty, specs: strings, fits: strings,
  properties(value, path) {
    return list((pair, itemPath) => {
      if (!Array.isArray(pair) || pair.length !== 2) invalid(itemPath, 'pair [label, value]');
      return [string(pair[0], `${itemPath}[0]`), string(pair[1], `${itemPath}[1]`)];
    })(value, path);
  },
  image: optional(assetPath), localImage: optional(assetPath), url: optional(assetPath),
});
const catalogSnapshot = shape({
  source: nonEmpty, vehicle, brands: strings,
  groups: list(shape({ id: groupId, name: nonEmpty, sectionId: optional(groupId), products: list(product) })),
});

export function decodeCatalog(value) {
  object(value, 'response');
  const catalog = catalogSnapshot(value.catalog, 'response.catalog');
  uniqueItems(catalog.groups, 'id', 'response.catalog.groups');
  const products = uniqueItems(catalog.groups.flatMap(group => group.products), 'sku', 'response.catalog products');
  const productCodes = new Set(products.map(item => item.sku));
  const rows = object(value.applicability, 'response.applicability');
  const applicability = Object.fromEntries(Object.entries(rows).map(([code, entries]) => {
    if (!productCodes.has(code)) invalid('response.applicability', 'keys from the catalog snapshot');
    return [code, list(applicabilityRow)(entries, `response.applicability[${code}]`)];
  }));
  return { catalog, applicability };
}

const suggestionTypes = {
  part: oneOf('article', 'groupPrefix'),
  machine: oneOf('car'),
  engine: oneOf('motorCode'),
};
export function decodeSuggestions(value, mode) {
  return list(shape({
    value: nonEmpty, mode: oneOf(mode), type: suggestionTypes[mode], id: optional(nonEmpty),
    sku: optional(sku), group: optional(string), description: optional(string),
    label: optional(string), meta: optional(string), image: optional(assetPath),
  }))(value);
}

const dealerType = oneOf('Оптовые', 'Розничные');
function coordinate(value, limit, path) {
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : invalid(path, 'coordinate within range');
}
const dealerWebsite = pattern(/^(?:[a-z0-9-]+\.)+[a-z0-9-]+(?::\d+)?(?:\/[^\s"'<>\\]*)?$/i, 'host without scheme');
const dealer = shape({
  id: nonEmpty, name: nonEmpty, city: nonEmpty, region: string, address: nonEmpty,
  website: dealerWebsite, type: dealerType, source: nonEmpty,
  coordinates(value, path) {
    if (!Array.isArray(value) || value.length !== 2) invalid(path, '[latitude, longitude]');
    return [coordinate(value[0], 90, `${path}[0]`), coordinate(value[1], 180, `${path}[1]`)];
  },
});
export const decodeDealers = value => uniqueItems(list(dealer)(value), 'id', 'response');
export const decodePartners = shape({
  contacts: shape({
    email: pattern(/^[^\s"'<>@]+@[^\s"'<>@]+$/, 'email'),
    phone: pattern(/^\+?[\d(). -]+$/, 'telephone'),
    phoneLabel: nonEmpty,
  }),
  networks: list(shape({ name: nonEmpty, website: dealerWebsite, type: dealerType })),
  marketplaces: list(nonEmpty),
  marketplaceLinks: optional(list(shape({ name: nonEmpty, url: assetPath }))),
});

function isoDay(value, path) {
  const day = pattern(/^\d{4}-\d{2}-\d{2}$/, 'ISO date')(value, path);
  const date = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) invalid(path, 'valid ISO date');
  return day;
}

export const decodeStory = shape({
  id: nonEmpty, category: oneOf('promotions', 'product', 'guides', 'company', 'partners'),
  date: isoDay, title: nonEmpty, detail: string, summary: optional(string),
  bodyParagraphs: optional(strings), image: optional(assetPath), spotlightImage: optional(assetPath),
  articleImage: optional(assetPath), promoImage: optional(assetPath),
});
export const decodeNews = value => uniqueItems(list(decodeStory)(value), 'id', 'response');
export const decodeFormReceipt = shape({ status: oneOf('accepted', 'unavailable') });
