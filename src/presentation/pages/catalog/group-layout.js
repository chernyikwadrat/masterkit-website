import { arrangeManagedCatalogCards } from '../../../domain/rules/catalog-layout-pattern.js';

export function createCatalogLayoutResolver(catalogLayoutPresets, catalogLayoutOverrides) {
  const arrangeCards = (cards) => {
    const placed = [];
    let row = 1;
    const spanFor = (type) =>
      type === 'l' ? 4 : type === 'm-square' || type === 'm-horizontal' || type === 'm-wide' ? 2 : 1;
    const nonSpaceCards = cards.filter(([, type]) => type !== 'space');
    const singleRow = nonSpaceCards.reduce((total, [, type]) => total + spanFor(type), 0) <= 8;
    const pending = (singleRow ? nonSpaceCards : cards).map((card, index) => ({ card, index }));
    const small = pending.filter((item) => spanFor(item.card[1]) === 1);
    const wide = pending.filter((item) => spanFor(item.card[1]) === 3);
    const put = (item, atRow, atColumn, span) => {
      placed.push({ card: item.card, column: atColumn, row: atRow, span, order: item.index });
    };
    const placementSpan = (item) => (item.card[1] === 'm-wide' ? 2 : 4);
    const pairSpan = (item) => (item.card[1] === 'm-wide' ? 2 : 4);
    let mode = 'reference-a';
    while (small.length || wide.length) {
      if (wide.length === 1 && small.length === 3) {
        const compactRow = small.splice(0, 3);
        compactRow.forEach((item, index) => put(item, row, index + 1, 1));
        const item = wide.shift();
        put(item, row, 4, placementSpan(item));
        row += 1;
        mode = 'reference-a';
        continue;
      }
      if (wide.length >= 2 && small.length <= 1) {
        const wideTail = wide.splice(0, 2);
        wideTail.forEach((item, index) => put(item, row, index === 0 ? 1 : 5, pairSpan(item)));
        row += 1;
        if (small.length) {
          put(small.shift(), row, 1, 1);
          row += 1;
        }
        mode = 'reference-a';
        continue;
      }
      if (mode === 'reference-a' && wide[0]?.card[1] === 'm-wide' && small.length >= 5) {
        const item = wide.shift();
        put(item, row, 1, placementSpan(item));
        const rightCards = small.splice(0, 5);
        rightCards.forEach((item, index) => put(item, row, index + 4, 1));
        row += 1;
        if (wide.length && small.length === 3) {
          const leftCards = small.splice(0, 3);
          leftCards.forEach((item, index) => put(item, row, index + 1, 1));
          const nextWide = wide.shift();
          put(nextWide, row, 4, placementSpan(nextWide));
          row += 1;
          mode = 'reference-a';
        } else {
          mode = 'reference-b';
        }
        continue;
      }
      if (mode === 'reference-a' && wide.length) {
        const leftCards = small.splice(0, 2);
        leftCards.forEach((item, index) => put(item, row, index + 1, 1));
        const item = wide.shift();
        put(item, row, 4, placementSpan(item));
        row += 1;
        mode = 'reference-b';
        continue;
      }
      if (mode === 'reference-b' && small.length) {
        const rowItems = small.splice(0, 4);
        [1, 2, 3, 8].forEach((column, index) => {
          if (rowItems[index]) put(rowItems[index], row, column, 1);
        });
        row += 1;
        mode = 'reference-a';
        continue;
      }
      if (wide.length) {
        const rowItems = wide.splice(0, 2);
        rowItems.forEach((item, index) => put(item, row, index === 0 ? 1 : 5, pairSpan(item)));
        row += 1;
        mode = 'reference-b';
        continue;
      }
      const rowItems = small.splice(0, 6);
      rowItems.forEach((item, index) => put(item, row, index + 1, 1));
      row += 1;
    }
    return placed
      .sort((a, b) => a.row - b.row || a.column - b.column)
      .map(({ card, column, row, span }) => ({ card, column, row, span }));
  };
  const arrangeBrakingCards = (cards) => {
    const placed = [];
    const spaces = cards.filter(([, type]) => type === 'space');
    const products = cards.filter(([, type]) => type !== 'space');
    const small = products.filter(([, type]) => type !== 'm-wide');
    const wide = products.filter(([, type]) => type === 'm-wide');
    const put = (card, row, column, span = 1) => placed.push({ card, column, row, span });

    put(wide.shift(), 1, 1, 2);
    [small.shift(), spaces.shift(), small.shift(), small.shift(), small.shift()].forEach((card, index) => {
      if (card) put(card, 1, index + 4);
    });
    [small.shift(), small.shift(), small.shift(), small.shift(), spaces.shift()].forEach((card, index) => {
      if (card) put(card, 2, index + 1);
    });
    put(wide.shift(), 2, 7, 2);

    return placed;
  };
  const arrangeEngineCards = (cards) => {
    const placed = [];
    let row = 1;
    const spanFor = (type) => (type === 'l' ? 4 : type === 'm-square' || type === 'm-horizontal' ? 2 : 1);
    const nonSpaceCards = cards.filter(([, type]) => type !== 'space');
    const singleRow = nonSpaceCards.reduce((total, [, type]) => total + spanFor(type), 0) <= 8;
    const pending = (singleRow ? nonSpaceCards : cards).map((card, index) => ({ card, index }));
    const small = pending.filter((item) => spanFor(item.card[1]) === 1);
    const wide = pending.filter((item) => spanFor(item.card[1]) === 3);
    const put = (item, atRow, atColumn, span) => {
      placed.push({ card: item.card, column: atColumn, row: atRow, span, order: item.index });
    };
    const rhythm = [
      { wideColumn: 4, wideSpan: 4, smallColumns: [1, 2] },
      { wideColumn: 1, wideSpan: 4, smallColumns: [7, 8] },
      { wideColumn: 4, wideSpan: 4, smallColumns: [1, 2, 3] },
      { wideColumn: 1, wideSpan: 4, smallColumns: [6, 7, 8] },
      { wideColumn: 4, wideSpan: 4, smallColumns: [1, 2] },
      { wideColumn: null, smallColumns: [1, 2, 3] },
    ];
    rhythm.forEach((pattern) => {
      pattern.smallColumns.forEach((column) => {
        const item = small.shift();
        if (item) put(item, row, column, 1);
      });
      if (pattern.wideColumn !== null) {
        const item = wide.shift();
        if (item) put(item, row, pattern.wideColumn, pattern.wideSpan);
      }
      row += 1;
    });
    return placed
      .sort((a, b) => a.row - b.row || a.column - b.column)
      .map(({ card, column, row, span }) => ({ card, column, row, span }));
  };
  const resolveSectionLayout = (section) => {
    const preset = catalogLayoutPresets[section.id];
    const presetCardCount = preset?.filter(({ card: [, type] }) => type !== 'space').length;
    const contentCardCount = section.cards.filter(([, type]) => type !== 'space').length;
    const hasManagedCardCount = Boolean(preset && presetCardCount !== contentCardCount);
    const layout =
      catalogLayoutOverrides.get(section.id) ||
      (hasManagedCardCount ? arrangeManagedCatalogCards(section.cards) : preset) ||
      (section.id === 'braking'
        ? arrangeBrakingCards(section.cards)
        : section.id === 'engine'
          ? arrangeEngineCards(section.cards)
          : arrangeCards(section.cards));
    return { layout, contentCardCount, hasManagedCardCount };
  };
  return resolveSectionLayout;
}
