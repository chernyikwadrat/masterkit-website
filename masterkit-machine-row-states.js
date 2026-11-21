const detailsShell = document.querySelector('.mk-machine-row-showcase__details-table');
const detailTable = detailsShell?.querySelector('.compat-table');
const mobileSurface = detailsShell?.querySelector('.mk-machine-row-showcase__mobile');
const detailBody = detailTable;
const hoverBand = detailsShell?.querySelector('.mk-machine-row-showcase__hover-band');
const hoverSurface = detailsShell;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = window.matchMedia('(max-width: 650px)');
const motionSeconds = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0.2;
const accordionDuration = Math.round(motionSeconds('--mk-motion-accordion-close') * 1000);
const accordionEasing = 'cubic-bezier(.22,1,.36,1)';
const closingEasing = getComputedStyle(document.documentElement).getPropertyValue('--mk-ease-accordion-close').trim() || 'cubic-bezier(.42,0,.58,1)';
const expandedGroups = new Set();
let activeTableAnimation = null;
const persistentRowAnimations = new Set();
const sharedCellAnimations = new Set();
let hoveredRow = null;

const cancelPersistentRowAnimations = () => {
  persistentRowAnimations.forEach(animation => animation.cancel());
  persistentRowAnimations.clear();
  sharedCellAnimations.forEach(animation => animation.cancel());
  sharedCellAnimations.clear();
};

const capturePersistentRows = () => {
  const snapshots = new Map();
  detailTable?.querySelectorAll('tr[data-showcase-group]').forEach(row => {
    const group = row.dataset.showcaseGroup;
    if (snapshots.has(group)) return;
    snapshots.set(group, {
      rect: row.getBoundingClientRect(),
      rowCount: detailTable.querySelectorAll(`tr[data-showcase-group="${CSS.escape(group)}"]`).length,
      cells: [...row.children].map((cell, index) => ({
        index,
        shared: cell.classList.contains('compat-group-0') || cell.classList.contains('compat-group-1'),
        rect: cell.getBoundingClientRect(),
        paddingTop: parseFloat(getComputedStyle(cell).paddingTop) || 0
      }))
    });
  });
  return snapshots;
};

const animatePersistentRows = snapshots => {
  if (reducedMotion.matches || !snapshots.size) return;
  snapshots.forEach((before, group) => {
    const row = detailTable.querySelector(`tr[data-showcase-group="${CSS.escape(group)}"]`);
    if (!row) return;
    const rows = [...detailTable.querySelectorAll(`tr[data-showcase-group="${CSS.escape(group)}"]`)];
    before.cells.forEach(cellSnapshot => {
      const cell = row.children[cellSnapshot.index];
      if (!cell) return;
      const nextRect = cell.getBoundingClientRect();
      const nextPaddingTop = parseFloat(getComputedStyle(cell).paddingTop) || 0;
      const deltaX = cellSnapshot.rect.left - nextRect.left;
      const layoutDeltaY = cellSnapshot.rect.top - nextRect.top;
      const paddingDeltaY = cellSnapshot.shared ? cellSnapshot.paddingTop - nextPaddingTop : 0;
      const deltaY = layoutDeltaY + paddingDeltaY;
      if (Math.abs(deltaX) < 0.5 && Math.abs(deltaY) < 0.5) return;
      const cellAnimation = cell.animate(
        [
          {transform: `translate(${deltaX}px, ${deltaY}px)`},
          {transform: 'translate(0, 0)'}
        ],
        {duration: accordionDuration, easing: accordionEasing}
      );
      sharedCellAnimations.add(cellAnimation);
      cellAnimation.finished.then(
        () => sharedCellAnimations.delete(cellAnimation),
        () => sharedCellAnimations.delete(cellAnimation)
      );
    });

    if (rows.length > before.rowCount) {
      rows.slice(before.rowCount).forEach(newRow => {
        const rowAnimation = newRow.animate(
          [
            {opacity: 0, transform: `translateY(calc(var(--mk-space-12) * -1))`},
            {opacity: 1, transform: 'translateY(0)'}
          ],
          {
            duration: accordionDuration,
            delay: 0,
            easing: accordionEasing,
            fill: 'both'
          }
        );
        persistentRowAnimations.add(rowAnimation);
        rowAnimation.finished.then(
          () => persistentRowAnimations.delete(rowAnimation),
          () => persistentRowAnimations.delete(rowAnimation)
        );
      });
    }

  });
};

const rowAtPoint = clientY => [...detailTable.querySelectorAll('tr[data-showcase-group]')]
  .find(row => {
    const rect = row.getBoundingClientRect();
    return clientY >= rect.top && clientY <= rect.bottom;
  });

const rowForEvent = event => rowAtPoint(event.clientY) || event.target.closest('tr[data-showcase-group]');

const rowForPointer = event => {
  if (!detailsShell) return null;
  const target = event.target instanceof Element ? event.target : null;
  if (!target || !detailsShell.contains(target)) return null;
  return rowAtPoint(event.clientY) || target.closest('tr[data-showcase-group]');
};

const setHoveredRow = row => {
  detailTable.querySelectorAll('tr.is-hovered').forEach(candidate => candidate.classList.remove('is-hovered'));
  if (row) row.classList.add('is-hovered');
};

const syncHoverBand = row => {
  if (!hoverBand || !detailsShell || !row) return;
  const shellRect = detailsShell.getBoundingClientRect();
  const tableRect = detailTable.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  hoverBand.style.insetInlineStart = `${tableRect.left - shellRect.left + detailsShell.scrollLeft}px`;
  hoverBand.style.insetInlineEnd = 'auto';
  hoverBand.style.insetBlockStart = `${rowRect.top - shellRect.top}px`;
  hoverBand.style.width = `${tableRect.width}px`;
  hoverBand.style.height = `${rowRect.height}px`;
  hoverBand.classList.add('is-visible');
  setHoveredRow(row);
};

const hideHoverBand = () => {
  hoverBand?.classList.remove('is-visible');
  detailTable?.querySelectorAll('tr.is-hovered').forEach(row => row.classList.remove('is-hovered'));
};

const machineGroups = [
  {
    key: 'audi-80',
    brand: 'AUDI',
    model: '80',
    code: '(8C2, B4)',
    modifications: [
      ['1.6 E', 'Седан', '1993–1994', 'ADA', '101 л.с.', 'Бензин'],
      ['1.8', 'Седан', '1992–1994', 'ABK', '115 л.с.', 'Бензин'],
      ['2.0 E', 'Седан', '1992–1994', 'AAD / ABF', '115 л.с.', 'Бензин'],
      ['2.3 E', 'Седан', '1992–1994', 'AAR / NF / NG / 7A / ACE / ABY', '133 л.с.', 'Бензин']
    ]
  },
  {
    key: 'audi-100',
    brand: 'AUDI',
    model: '100',
    code: '(4A, C4)',
    modifications: [
      ['2.0 E', 'Седан', '1990–1994', 'AAD / ABK', '115 л.с.', 'Бензин'],
      ['2.3 E', 'Седан', '1990–1994', 'AAR / NF / NG / 7A / ACE', '133 л.с.', 'Бензин']
    ]
  },
  {
    key: 'bmw-e36',
    brand: 'BMW',
    model: '3 серия',
    code: '(E36)',
    modifications: [
      ['316i', 'Седан', '1990–1998', 'M40', '102 л.с.', 'Бензин'],
      ['318i', 'Седан', '1990–1998', 'M40 / M42', '113 л.с.', 'Бензин'],
      ['320i', 'Седан', '1991–1998', 'M50B20 / M50TU / M52B20 / M52TU / S52B32', '150 л.с.', 'Бензин']
    ]
  },
  {
    key: 'bmw-e34',
    brand: 'BMW',
    model: '5 серия',
    code: '(E34)',
    modifications: [
      ['520i', 'Седан', '1988–1995', 'M50B20 / M50TU / M52B20 / M52TU B20 / M54B22', '150 л.с.', 'Бензин']
    ]
  },
  {
    key: 'volkswagen-golf',
    brand: 'VOLKSWAGEN',
    model: 'Golf III',
    code: '(1H)',
    modifications: [
      ['1.4', 'Хэтчбек', '1991–1997', 'ABD', '60 л.с.', 'Бензин'],
      ['1.6', 'Хэтчбек', '1992–1998', 'ABU / AEA', '75 л.с.', 'Бензин'],
      ['1.9 D', 'Хэтчбек', '1991–1997', '1Y / AAZ / 1Z / AHU / AFN / ALH', '64 л.с.', 'Дизель'],
      ['2.0 GTI', 'Хэтчбек', '1991–1997', '2E / ADY / AGG', '115 л.с.', 'Бензин']
    ]
  },
  {
    key: 'volkswagen-passat',
    brand: 'VOLKSWAGEN',
    model: 'Passat',
    code: '(B4)',
    modifications: [
      ['1.8', 'Универсал', '1993–1996', 'ABS', '90 л.с.', 'Бензин'],
      ['1.9 TDI', 'Универсал', '1993–1996', '1Z / AHU / AFN', '90 л.с.', 'Дизель']
    ]
  },
  {
    key: 'toyota-corolla',
    brand: 'TOYOTA',
    model: 'Corolla',
    code: '(E100)',
    modifications: [
      ['1.3', 'Седан', '1992–1997', '2E', '72 л.с.', 'Бензин'],
      ['1.6', 'Седан', '1992–1997', '4A-FE / 4A-GE', '114 л.с.', 'Бензин']
    ]
  },
  {
    key: 'toyota-camry',
    brand: 'TOYOTA',
    model: 'Camry',
    code: '(XV10)',
    modifications: [
      ['2.2', 'Седан', '1991–1996', '5S-FE', '136 л.с.', 'Бензин'],
      ['3.0 V6', 'Седан', '1991–1996', '3VZ-FE / 1MZ-FE', '188 л.с.', 'Бензин'],
      ['2.2', 'Универсал', '1992–1996', '5S-FE / 5S-FNE / 3S-FE / 3S-GE / 4S-FE / 4S-Fi', '136 л.с.', 'Бензин']
    ]
  }
];

const escapeHtml = value => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const modelMarkup = group => `${escapeHtml(group.model)} <span class="compat-model-code">${escapeHtml(group.code)}</span>`;
const engineCodeMarkup = value => escapeHtml(value).replaceAll(' / ', ' <span class="compat-engine-separator">/</span> ');
const modificationsMarkup = group => `<span class="mk-machine-row__modifications">${group.modifications.map(([name]) => `<span class="mk-machine-row__modification">${escapeHtml(name)}</span>`).join('')}</span>`;
const machineColumnMarkup = '<colgroup aria-hidden="true"><col data-machine-col="1"><col data-machine-col="2"><col data-machine-col="3"><col data-machine-col="4"><col data-machine-col="5"><col data-machine-col="6"><col data-machine-col="7"><col data-machine-col="8"><col data-machine-col="9"></colgroup>';

const syncWrappedEngineCells = () => {
  detailTable?.querySelectorAll('td[data-col="5"]').forEach(cell => {
    const range = document.createRange();
    range.selectNodeContents(cell);
    const lineTops = new Set([...range.getClientRects()].map(rect => Math.round(rect.top)));
    const row = cell.closest('tr[data-showcase-group]');
    cell.classList.toggle('has-wrapped-content', lineTops.size > 1);
  });
};

const renderCompatibilityRows = () => {
  if (!detailBody) return;
  hideHoverBand();
  detailsShell?.classList.toggle('has-first-open-group', expandedGroups.has(machineGroups[0].key));
  const brandRowspans = machineGroups.reduce((rowspans, group) => {
    rowspans.set(group.brand, (rowspans.get(group.brand) || 0) + (expandedGroups.has(group.key) ? group.modifications.length : 1));
    return rowspans;
  }, new Map());
  const renderedBrands = new Set();
  const brandGroups = machineGroups.reduce((groups, group, groupIndex) => {
    const entries = groups.get(group.brand) || [];
    entries.push({group, groupIndex});
    groups.set(group.brand, entries);
    return groups;
  }, new Map());
  detailBody.innerHTML = machineColumnMarkup + [...brandGroups.entries()].map(([brand, groups]) => `<tbody class="compat-brand-block" data-brand="${escapeHtml(brand)}">${groups.map(({group, groupIndex}) => {
    const expanded = expandedGroups.has(group.key);
    const previousGroupExpanded = groupIndex > 0 && expandedGroups.has(machineGroups[groupIndex - 1].key);
    const isBrandStart = groupIndex === 0 || machineGroups[groupIndex - 1].brand !== group.brand;
    const visibleModifications = expanded ? group.modifications : group.modifications.slice(0, 1);
    const modelRowspan = visibleModifications.length;
    return visibleModifications.map((modification, modificationIndex) => {
      const isGroupStart = modificationIndex === 0;
      const rowClass = [
        'mk-machine-row',
        'mk-machine-row--detail',
        expanded ? 'compat-group-open-row' : '',
        isGroupStart ? (expanded ? 'compat-group-open' : 'compat-group-collapsed') : '',
        expanded && modificationIndex === visibleModifications.length - 1 ? 'compat-group-end' : '',
        isGroupStart && previousGroupExpanded ? 'compat-after-open' : '',
        isBrandStart && isGroupStart ? 'brand-start' : '',
        isGroupStart && groupIndex > 0 ? 'model-start' : '',
      ].filter(Boolean).join(' ');
      const [modificationName, bodyType, years, engine, power, fuel] = modification;
      const dataCells = [modificationName, bodyType, years, engine, power, fuel].map((value, index) => {
        const column = index + 2;
        const content = expanded
          ? index === 3
            ? engineCodeMarkup(value)
            : escapeHtml(value)
          : index === 0
            ? modificationsMarkup(group)
            : '';
        return `<td class="compat-data${content ? '' : ' compat-data-empty'}" data-col="${column}">${content}</td>`;
      }).join('');
      const toggle = isGroupStart || expanded
        ? `<button class="mk-machine-row__toggle compat-group-toggle" type="button" data-showcase-group-toggle="${escapeHtml(group.key)}" aria-expanded="${expanded}" aria-label="${expanded ? 'Свернуть' : 'Раскрыть'} ${escapeHtml(group.brand)} ${escapeHtml(group.model)}"><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button>`
        : '';
      const actionCell = `<td class="compat-data" data-col="9">${toggle}</td>`;
      const brandCell = !renderedBrands.has(group.brand) && isGroupStart
        ? `<td class="compat-group compat-group-0" rowspan="${brandRowspans.get(group.brand)}">${escapeHtml(group.brand)}</td>`
        : '';
      if (!renderedBrands.has(group.brand) && isGroupStart) renderedBrands.add(group.brand);
      const modelCell = isGroupStart
        ? `<td class="compat-group compat-group-1" rowspan="${modelRowspan}">${modelMarkup(group)}</td>`
        : '';
      return `<tr tabindex="0" class="${rowClass}" data-showcase-group="${escapeHtml(group.key)}">${brandCell}${modelCell}${dataCells}${actionCell}</tr>`;
    }).join('');
  }).join('')}</tbody>`).join('');
  syncWrappedEngineCells();
  if (hoveredRow?.dataset.showcaseGroup) {
    const nextRow = [...detailTable.querySelectorAll('tr[data-showcase-group]')]
      .find(row => row.dataset.showcaseGroup === hoveredRow.dataset.showcaseGroup);
    if (nextRow) syncHoverBand(nextRow);
  }
};

const mobileFieldMarkup = (label, value, className = '') => `<div class="mk-machine-row-showcase__mobile-field${className ? ` ${className}` : ''}"><dt class="sr-only">${label}</dt><dd>${value}</dd></div>`;

const renderMobileCards = () => {
  if (!mobileSurface) return;
  const brandGroups = machineGroups.reduce((groups, group) => {
    const entries = groups.get(group.brand) || [];
    entries.push(group);
    groups.set(group.brand, entries);
    return groups;
  }, new Map());
  mobileSurface.innerHTML = [...brandGroups.entries()].map(([brand, groups]) => `<section class="mk-machine-row-showcase__mobile-brand-block"><h2 class="heading-3 mk-machine-row-showcase__mobile-brand">${escapeHtml(brand)}</h2><div class="mk-machine-row-showcase__mobile-models">${groups.map(group => {
    const expanded = expandedGroups.has(group.key);
    const panelId = `mobile-panel-${group.key}`;
    const rows = group.modifications.map(([name, bodyType, years, engine, power, fuel]) => `<article class="mk-machine-row-showcase__mobile-modification"><h3>${escapeHtml(name)}</h3><dl>${mobileFieldMarkup('Кузов', escapeHtml(bodyType))}${mobileFieldMarkup('Годы', escapeHtml(years))}${mobileFieldMarkup('Двигатель', engineCodeMarkup(engine), 'is-engine')}${mobileFieldMarkup('Мощность', escapeHtml(power))}${mobileFieldMarkup('Топливо', escapeHtml(fuel))}</dl></article>`).join('');
    const modificationPreview = group.modifications.map(([name]) => `<span>${escapeHtml(name)}</span>`).join('');
    return `<section class="mk-machine-row-showcase__mobile-card${expanded ? ' is-open' : ''}" data-mobile-group="${escapeHtml(group.key)}"><button class="mk-machine-row-showcase__mobile-trigger" type="button" data-mobile-group-toggle="${escapeHtml(group.key)}" aria-controls="${panelId}" aria-expanded="${expanded}"><span class="mk-machine-row-showcase__mobile-model">${modelMarkup(group)}</span><span class="mk-machine-row__disclosure compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button><div class="mk-machine-row-showcase__mobile-modification-preview" aria-hidden="true">${modificationPreview}</div><div class="mk-machine-row-showcase__mobile-panel" id="${panelId}"${expanded ? '' : ' hidden'}><div class="mk-machine-row-showcase__mobile-modifications">${rows}</div></div></section>`;
  }).join('')}</div></section>`).join('');
};

const mobilePanelAnimator = window.MasterKitMachineRowSurface.createAnimator({surface: mobileSurface, motionSeconds, reducedMotion});

const toggleMobileGroup = group => {
  const open = !expandedGroups.has(group);
  if (open) expandedGroups.add(group);
  else expandedGroups.delete(group);
  mobilePanelAnimator.animateMobilePanel(group.key, open);
};

const animateGroupChange = (group, expanded) => {
  if (!detailsShell || !detailTable) return;
  activeTableAnimation?.cancel();
  cancelPersistentRowAnimations();
  const fromHeight = detailsShell.getBoundingClientRect().height;
  const persistentRowSnapshots = capturePersistentRows();
  const previousMarkup = detailBody?.innerHTML || '';
  const previousFirstOpen = detailsShell.classList.contains('has-first-open-group');
  let toHeight;
  if (!reducedMotion.matches) {
    detailsShell.style.height = `${fromHeight}px`;
    detailsShell.style.overflow = 'hidden';
  }
  if (expanded) {
    expandedGroups.add(group);
    renderCompatibilityRows();
    toHeight = detailsShell.getBoundingClientRect().height;
    animatePersistentRows(persistentRowSnapshots);
  } else {
    expandedGroups.delete(group);
    renderCompatibilityRows();
    toHeight = detailsShell.getBoundingClientRect().height;
    detailBody.innerHTML = previousMarkup;
    detailsShell.classList.toggle('has-first-open-group', previousFirstOpen);
  }
  if (reducedMotion.matches || Math.abs(fromHeight - toHeight) < 1) {
    if (!expanded) {
      renderCompatibilityRows();
    }
    detailsShell.style.height = '';
    detailsShell.style.overflow = '';
    return;
  }
  if (!expanded) {
    const closeState = {
      timer: null,
      cancel() {
        if (this.timer) clearTimeout(this.timer);
        if (activeTableAnimation === this) activeTableAnimation = null;
        detailsShell.style.transition = '';
        detailsShell.style.height = '';
        detailsShell.style.overflow = '';
      }
    };
    activeTableAnimation = closeState;
    detailsShell.style.transition = `height ${accordionDuration}ms ${closingEasing}`;
    detailsShell.style.height = `${fromHeight}px`;
    detailsShell.style.overflow = 'hidden';
    detailsShell.offsetHeight;
    requestAnimationFrame(() => {
      if (activeTableAnimation === closeState) detailsShell.style.height = `${toHeight}px`;
    });
    closeState.timer = setTimeout(() => {
      if (activeTableAnimation !== closeState) return;
      activeTableAnimation = null;
      renderCompatibilityRows();
      detailsShell.style.transition = '';
      detailsShell.style.height = '';
      detailsShell.style.overflow = '';
    }, accordionDuration + 20);
    return;
  }
  // Let the shared height animation own the transition to toHeight. Setting
  // the target height inline first creates a visible pause/jump on collapse.
  detailsShell.offsetHeight;
  const animation = detailsShell.animate(
    [{height: `${fromHeight}px`}, {height: `${toHeight}px`}],
    {duration: accordionDuration, easing: expanded ? accordionEasing : closingEasing, fill: 'both'}
  );
  activeTableAnimation = animation;
  const finish = () => {
    if (activeTableAnimation !== animation) return;
    activeTableAnimation = null;
    animation.onfinish = null;
    animation.oncancel = null;
    animation.cancel();
    if (!expanded) renderCompatibilityRows();
    detailsShell.style.height = '';
    detailsShell.style.overflow = '';
  };
  animation.onfinish = finish;
  animation.oncancel = finish;
};

const toggleShowcaseGroup = group => {
  const expanded = expandedGroups.has(group);
  animateGroupChange(group, !expanded);
};

renderCompatibilityRows();
renderMobileCards();

mobileSurface?.addEventListener('click', event => {
  const trigger = event.target.closest('[data-mobile-group-toggle]');
  const card = event.target.closest('[data-mobile-group]');
  const groupKey = trigger?.dataset.mobileGroupToggle || card?.dataset.mobileGroup;
  if (!groupKey) return;
  const group = machineGroups.find(candidate => candidate.key === groupKey);
  if (group) toggleMobileGroup(group);
});

detailTable?.addEventListener('click', event => {
  const row = rowForEvent(event);
  if (row) toggleShowcaseGroup(row.dataset.showcaseGroup);
});

const updateHoverFromPoint = event => {
  const row = rowForPointer(event);
  if (!row) {
    if (hoveredRow) {
      hoveredRow = null;
      hideHoverBand();
    }
    return;
  }
  if (hoveredRow !== row || !hoverBand?.classList.contains('is-visible')) {
    hoveredRow = row;
    syncHoverBand(row);
  }
};

document.addEventListener('pointermove', updateHoverFromPoint);
document.addEventListener('mousemove', updateHoverFromPoint);

hoverSurface?.addEventListener('pointerout', event => {
  const nextTarget = event.relatedTarget instanceof Element ? event.relatedTarget : null;
  if (nextTarget && hoverSurface.contains(nextTarget)) return;
  hoveredRow = null;
  hideHoverBand();
});

hoverSurface?.addEventListener('pointerleave', () => {
  hoveredRow = null;
  hideHoverBand();
});

detailTable?.addEventListener('focusin', event => {
  const row = event.target.closest('tr[data-showcase-group]');
  if (row) syncHoverBand(row);
});

detailTable?.addEventListener('focusout', event => {
  if (!event.relatedTarget || !detailTable.contains(event.relatedTarget)) hideHoverBand();
});

detailsShell?.addEventListener('scroll', () => {
  if (hoveredRow) syncHoverBand(hoveredRow);
});

detailTable?.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  if (event.target.closest('button')) return;
  const row = event.target.closest('tr[data-showcase-group]');
  if (!row) return;
  event.preventDefault();
  toggleShowcaseGroup(row.dataset.showcaseGroup);
});
