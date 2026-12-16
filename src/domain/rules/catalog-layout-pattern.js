const managedCard = (card, size) => {
  const [name] = card;
  const type = size === 'l' ? 'l' : size === 'm' ? 'm-horizontal' : 'vertical';
  return card[2] ? [name, type, card[2]] : [name, type];
};

const putRow = (placed, cards, row, columns, sizes) => {
  sizes.forEach((size, index) => {
    const card = cards.shift();
    if (!card) return;
    const span = size === 'l' ? 4 : size === 'm' ? 2 : 1;
    placed.push({ card: managedCard(card, size), column: columns[index], row, span });
  });
};

/**
 * Builds the CMS-managed catalog rhythm without changing the existing presets.
 * The returned placements use the same 8-column grid as the production tiles.
 */
export function arrangeManagedCatalogCards(cards) {
  const pending = cards.filter(([, type]) => type !== 'space').map(card => [...card]);
  const placed = [];
  if (!pending.length) return placed;

  if (pending.length <= 5) {
    if (pending.length === 1) putRow(placed, pending, 1, [1], ['l']);
    if (pending.length === 2) putRow(placed, pending, 1, [1, 3], ['m', 'l']);
    if (pending.length === 3) putRow(placed, pending, 1, [1, 2, 5], ['s', 'm', 'l']);
    if (pending.length === 4) putRow(placed, pending, 1, [1, 2, 3, 5], ['s', 's', 's', 'l']);
    if (pending.length === 5) putRow(placed, pending, 1, [1, 2, 3, 4, 5], ['s', 's', 's', 's', 'l']);
    return placed;
  }

  putRow(placed, pending, 1, [1, 5, 7], ['l', 'm', 'm']);
  let row = 2;
  putRow(placed, pending, row, [1, 3, 5, 7], ['m', 'm', 'm', 'm']);
  row += 1;
  let thirdRow = true;
  while (pending.length) {
    if (thirdRow && pending.length >= 3) {
      putRow(placed, pending, row, [1, 3, 5], ['m', 'm', 'l']);
    } else {
      putRow(placed, pending, row, [1, 3, 5, 7], ['m', 'm', 'm', 'm']);
    }
    row += 1;
    thirdRow = false;
  }
  return placed;
}

