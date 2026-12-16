export const measureCompactButtonHeight = (item) => {
  const clone = item.cloneNode(true);
  const cloneButton = clone.querySelector('.row-button');
  const cloneShell = clone.querySelector('.expand-shell');
  clone.classList.remove(
    'is-open',
    'is-closing',
    'is-layout-animating',
    'mk-catalog-result--open',
    'mk-catalog-result--closing'
  );
  clone.classList.add('mk-catalog-result--closed');
  clone.style.position = 'absolute';
  clone.style.visibility = 'hidden';
  clone.style.pointerEvents = 'none';
  clone.style.width = `${item.getBoundingClientRect().width}px`;
  cloneButton.style.height = '';
  cloneButton.style.minHeight = '';
  cloneShell.style.height = '0px';
  item.parentElement.append(clone);
  const height = cloneButton.getBoundingClientRect().height;
  clone.remove();
  return height;
};
export const readTabletAccordionHeader = (item, button) => {
  const nodes = [
    item.querySelector('.row-title'),
    item.querySelector('.sku-cell'),
    item.querySelector('.row-button .specs'),
  ];
  const styles = nodes.map((node) => {
    if (!node) return null;
    const computed = getComputedStyle(node);
    return {
      gridArea: computed.gridArea,
      alignSelf: computed.alignSelf,
      paddingBlockStart: computed.paddingBlockStart,
      paddingBlockEnd: computed.paddingBlockEnd,
      minHeight: computed.minHeight,
      alignItems: computed.alignItems,
    };
  });
  return {
    button: {
      gridTemplateRows: getComputedStyle(button).gridTemplateRows,
      alignItems: getComputedStyle(button).alignItems,
    },
    styles,
    disclosureTop: getComputedStyle(item.querySelector('.mk-disclosure') || button).insetBlockStart,
  };
};
export const lockTabletAccordionHeader = (item, button, snapshot) => {
  const title = item.querySelector('.row-title');
  const sku = item.querySelector('.sku-cell');
  const summary = item.querySelector('.row-button .specs');
  button.style.gridTemplateRows = snapshot?.button.gridTemplateRows || 'var(--mk-tag-height)';
  button.style.alignItems = snapshot?.button.alignItems || 'start';
  title?.style.setProperty('display', 'flex');
  [title, sku, summary].forEach((node, index) => {
    const style = snapshot?.styles[index];
    if (!node || !style) return;
    node.style.setProperty('grid-area', style.gridArea);
    node.style.setProperty('align-self', style.alignSelf);
    node.style.setProperty('padding-block-start', style.paddingBlockStart);
    node.style.setProperty('padding-block-end', style.paddingBlockEnd);
    node.style.setProperty('min-height', style.minHeight);
    node.style.setProperty('align-items', style.alignItems);
  });
  sku?.querySelector('.sku-small')?.style.setProperty('display', 'block');
  sku?.querySelector('.sku-large')?.style.setProperty('display', 'none');
};
export const unlockTabletAccordionHeader = (item, button) => {
  const title = item.querySelector('.row-title');
  const sku = item.querySelector('.sku-cell');
  const summary = item.querySelector('.row-button .specs');
  button.style.removeProperty('grid-template-rows');
  button.style.removeProperty('align-items');
  title?.style.removeProperty('display');
  title?.style.removeProperty('grid-area');
  title?.style.removeProperty('align-self');
  title?.style.removeProperty('padding-block-start');
  title?.style.removeProperty('padding-block-end');
  title?.style.removeProperty('min-height');
  title?.style.removeProperty('align-items');
  sku?.style.removeProperty('grid-area');
  sku?.style.removeProperty('align-self');
  sku?.style.removeProperty('padding-block-start');
  sku?.style.removeProperty('padding-block-end');
  sku?.style.removeProperty('min-height');
  sku?.style.removeProperty('align-items');
  sku?.querySelector('.sku-small')?.style.removeProperty('display');
  sku?.querySelector('.sku-large')?.style.removeProperty('display');
  summary?.style.removeProperty('grid-area');
  summary?.style.removeProperty('align-self');
  summary?.style.removeProperty('padding-block-start');
  summary?.style.removeProperty('padding-block-end');
  summary?.style.removeProperty('min-height');
  summary?.style.removeProperty('align-items');
};
