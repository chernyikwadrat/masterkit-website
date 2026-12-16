export const comparableName = value => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');
export const groupProductsByName = items => {
  const groups = new Map();
  items.forEach(product => {
    const name = comparableName(product.description);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(product);
  });
  return [...groups.values()].flat();
};
