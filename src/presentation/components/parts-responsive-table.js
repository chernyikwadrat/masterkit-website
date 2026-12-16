export function createPartsResponsiveTable(catalog) {
  const restoreDesktopPartsTable = () => {
    catalog.querySelectorAll('.catalog-section').forEach((section) => {
      const productsRoot = section.querySelector('.products');
      if (!productsRoot || productsRoot.dataset.mobileTablePrepared !== 'true') return;
      section.querySelector('.mk-parts-mobile-brand')?.remove();
      section.classList.remove('mk-parts-mobile-brand-block');
      productsRoot.classList.remove('mk-parts-mobile-models');
      [...productsRoot.children]
        .filter((node) => node.matches('.item'))
        .forEach((item) => {
          const button = item.querySelector('.row-button');
          const copy = button?.querySelector('.mk-parts-mobile-copy');
          const title = copy?.querySelector('.row-title');
          const photo = button?.querySelector('.product-photo');
          const sku = copy?.querySelector('.sku-cell');
          const detailSpecs = item.querySelector('.detail-specs');
          const mobileSummary = detailSpecs?.querySelector('.mk-parts-mobile-summary');
          if (mobileSummary) {
            mobileSummary.querySelectorAll('.mk-parts-mobile-summary-line').forEach((line) => {
              const label = line.querySelector('.mk-parts-mobile-summary-label')?.textContent.trim();
              const value = line.querySelector('.mk-parts-mobile-summary-value')?.textContent.trim();
              if (label && value) line.textContent = `${label}: ${value}`;
            });
            button?.insertBefore(mobileSummary, button.querySelector('.compat-group-disclosure'));
          }
          const summary = button?.querySelector('.specs');
          const details = item.querySelector('.details');
          const mobileDetailSpecs = details?.querySelector('.detail-specs[data-mobile-detail-specs]');
          if (mobileDetailSpecs && details) {
            details.append(mobileDetailSpecs);
            mobileDetailSpecs.removeAttribute('data-mobile-detail-specs');
          }
          if (copy && title) button.insertBefore(title, copy);
          if (title && photo) title.insertBefore(photo, title.firstChild);
          if (sku && summary) button.insertBefore(sku, summary);
          copy?.remove();
          item.classList.remove('mk-parts-mobile-card');
          delete item.dataset.partsMobileGroup;
          button?.classList.remove('mk-parts-mobile-trigger');
          button?.removeAttribute('data-parts-mobile-group-toggle');
          const shell = item.querySelector('.expand-shell');
          shell?.classList.remove('mk-parts-mobile-panel');
          shell?.removeAttribute('data-parts-mobile-panel');
        });
      delete productsRoot.dataset.mobileTablePrepared;
    });
  };

  const prepareMobilePartsTable = () => {
    const isMobile = window.matchMedia('(max-width: 650px)').matches;
    if (!isMobile) {
      restoreDesktopPartsTable();
      return;
    }
    catalog.querySelectorAll('.catalog-section').forEach((section) => {
      const productsRoot = section.querySelector('.products');
      if (!productsRoot) return;
      if (productsRoot.dataset.mobileTablePrepared === 'true') return;
      section.classList.add('mk-parts-mobile-brand-block');
      const heading = document.createElement('h2');
      heading.className = 'mk-parts-mobile-brand heading-3';
      heading.textContent = section.getAttribute('aria-label') || '';
      section.insertBefore(heading, section.firstChild);
      productsRoot.classList.add('mk-parts-mobile-models');
      [...productsRoot.children]
        .filter((node) => node.matches('.item'))
        .forEach((item) => {
          const key = item.dataset.index;
          const button = item.querySelector('.row-button');
          const shell = item.querySelector('.expand-shell');
          const title = button?.querySelector('.row-title');
          const photo = title?.querySelector('.product-photo');
          const sku = button?.querySelector('.sku-cell');
          const summary = button?.querySelector('.specs');
          const detailSpecs = item.querySelector('.detail-specs');
          const detailMain = item.querySelector('.detail-main');
          const fitPanel = item.querySelector('.fit-panel');
          item.classList.add('mk-parts-mobile-card');
          item.dataset.partsMobileGroup = key;
          if (button && title && photo) button.insertBefore(photo, title);
          if (button && title && sku) {
            const copy = document.createElement('div');
            copy.className = 'mk-parts-mobile-copy';
            button.insertBefore(copy, title);
            copy.append(title, sku);
          }
          if (summary && detailSpecs) {
            summary.classList.add('mk-parts-mobile-summary');
            [...summary.children].forEach((line) => {
              const parts = line.textContent.split(/:\s*(.*)/s);
              if (parts.length < 3 || !parts[1]) return;
              const label = document.createElement('span');
              label.className = 'mk-parts-mobile-summary-label';
              label.textContent = parts[0];
              const value = document.createElement('span');
              value.className = 'mk-parts-mobile-summary-value';
              value.textContent = parts[1];
              line.classList.add('mk-parts-mobile-summary-line');
              line.replaceChildren(label, value);
            });
            detailSpecs.insertBefore(summary, detailSpecs.firstChild);
          }
          if (detailMain && detailSpecs && fitPanel) {
            detailMain.insertBefore(detailSpecs, fitPanel);
            detailSpecs.setAttribute('data-mobile-detail-specs', 'true');
          }
          button?.classList.add('mk-parts-mobile-trigger');
          button?.setAttribute('data-parts-mobile-group-toggle', key);
          shell?.classList.add('mk-parts-mobile-panel');
          shell?.setAttribute('data-parts-mobile-panel', key);
        });
      productsRoot.dataset.mobileTablePrepared = 'true';
    });
  };
  return prepareMobilePartsTable;
}
