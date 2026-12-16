(() => {
  'use strict';

  const api = window.masterkitCatalogDevApi;
  if (!api) return;

  const storageKey = 'masterkit-catalog-grid-layout-v13';
  const typeOptions = [
    ['square', '1 колонка · квадрат'],
    ['vertical', '1 колонка · вертикаль'],
    ['horizontal', '1 колонка · горизонталь'],
    ['m-square', '2 колонки · квадрат'],
    ['m-horizontal', '2 колонки · горизонталь'],
    ['m-wide', '2 колонки · wide'],
    ['l', '4 колонки · large'],
    ['space', 'Пустое пространство']
  ];
  const validTypes = new Set(typeOptions.map(([type]) => type));
  const sizeOptions = [['s', 'S'], ['m', 'M'], ['l', 'L']];
  const sizeForType = type => type === 'l' ? 'l' : ['m-square', 'm-horizontal', 'm-wide'].includes(type) ? 'm' : 's';
  const typeForSize = (size, currentType) => {
    if (size === 'l') return 'l';
    if (size === 'm') return ['m-square', 'm-horizontal', 'm-wide'].includes(currentType) ? currentType : 'm-square';
    return ['square', 'vertical', 'horizontal'].includes(currentType) ? currentType : 'square';
  };
  const spanFor = type => type === 'l' ? 4 : ['m-square', 'm-horizontal', 'm-wide'].includes(type) ? 2 : 1;
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[char]));
  const copyLayout = layout => layout.map(item => ({
    card:[...item.card],
    column:item.column,
    row:item.row,
    span:item.span
  }));
  const copyLayouts = layouts => Object.fromEntries(Object.entries(layouts).map(([id, layout]) => [id, copyLayout(layout)]));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || min));
  const normalizeItem = item => {
    const source = Array.isArray(item?.card) ? item.card : ['Новая карточка', 'square'];
    const name = String(source[0] || 'Новая карточка');
    const type = validTypes.has(source[1]) ? source[1] : 'square';
    const span = spanFor(type);
    return {
      card:[name, type],
      column:clamp(item?.column, 1, 9 - span),
      row:clamp(item?.row, 1, 99),
      span
    };
  };
  const normalizeLayout = layout => Array.isArray(layout) ? layout.map(normalizeItem) : [];
  const normalizeLayouts = layouts => Object.fromEntries(Object.entries(layouts || {}).map(([id, layout]) => [id, normalizeLayout(layout)]));
  const readSavedLayouts = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      return saved && typeof saved === 'object' ? normalizeLayouts(saved) : null;
    } catch {
      return null;
    }
  };
  const persistLayouts = () => localStorage.setItem(storageKey, JSON.stringify(layouts));
  const updateDevUrl = enabled => {
    const url = new URL(location.href);
    if (enabled) url.searchParams.set('dev', '1');
    else url.searchParams.delete('dev');
    history.replaceState(null, '', url);
  };
  const getCurrentCards = sectionId => (layouts[sectionId] || []).map(item => item.card[0]);
  const rectsOverlap = (a, b) => a.column < b.column + b.span && a.column + a.span > b.column && a.row < b.row + 1 && a.row + 1 > b.row;
  const findNextSlot = (layout, span, startRow = 1) => {
    for (let row = startRow; row < 100; row += 1) {
      for (let column = 1; column <= 9 - span; column += 1) {
        const candidate = { column, row, span };
        if (!layout.some(item => rectsOverlap(candidate, item))) return candidate;
      }
    }
    return { column:1, row:1, span };
  };
  const resolveLayout = layout => {
    const normalized = normalizeLayout(layout);
    normalized.forEach((item, index) => {
      const others = normalized.filter((_, otherIndex) => otherIndex !== index);
      if (!others.some(other => rectsOverlap(item, other))) return;
      const slot = findNextSlot(others, item.span, item.row);
      item.column = slot.column;
      item.row = slot.row;
    });
    return normalized;
  };
  const reflowLayout = layout => {
    const placed = [];
    normalizeLayout(layout).forEach(item => {
      const slot = findNextSlot(placed, item.span);
      item.column = slot.column;
      item.row = slot.row;
      placed.push(item);
    });
    return placed;
  };

  const savedLayouts = readSavedLayouts();
  let layouts = savedLayouts || normalizeLayouts(api.getLayouts());
  let savedLayoutsApplied = false;
  let activeSectionId = api.getSections().find(section => section.id === location.hash.slice(1))?.id || api.getSections()[0]?.id || '';
  let panel;
  let launcher;
  let draggedIndex = null;
  let pageDragSource = null;
  let pageDropTarget = null;
  let isOpen = false;

  const sizeMarkup = selected => sizeOptions.map(([size, label]) => `<button type="button" class="mk-grid-dev-size-button${size === sizeForType(selected) ? ' is-active' : ''}" data-dev-size="${size}" aria-pressed="${size === sizeForType(selected)}">${label}</button>`).join('');
  const sectionMarkup = sections => sections.map(section => `<option value="${section.id}"${section.id === activeSectionId ? ' selected' : ''}>${escapeHtml(section.title)}</option>`).join('');
  const availableCardMarkup = () => {
    const current = new Set(getCurrentCards(activeSectionId));
    const options = api.getAllProductCards().filter(([name]) => !current.has(name));
    return `<option value="">Добавить карточку…</option>${options.map(([name, type]) => `<option value="${escapeHtml(name)}" data-default-type="${type}">${escapeHtml(name)}</option>`).join('')}<option value="__space__">Пустое пространство</option>`;
  };
  const cardRowMarkup = (item, index) => {
    const [name, type] = item.card;
    const displayName = type === 'space' ? 'Пустое пространство' : name;
    const sizeControl = type === 'space' ? '<span class="mk-grid-dev-card-space">Пустое пространство</span>' : `<div class="mk-grid-dev-size-control" data-card-action="type" role="group" aria-label="Размер карточки">${sizeMarkup(type)}</div>`;
    return `<article class="mk-grid-dev-card${type === 'space' ? ' is-space' : ''}" draggable="true" data-card-index="${index}">
      <button class="mk-grid-dev-drag" type="button" aria-label="Перетащить ${escapeHtml(displayName)}">⠿</button>
      <div class="mk-grid-dev-card-main"><div class="mk-grid-dev-card-name" title="${escapeHtml(displayName)}">${escapeHtml(displayName)}</div><p class="mk-grid-dev-card-meta">карточка ${index + 1}</p></div>
      <button class="mk-grid-dev-card-remove" type="button" data-card-action="remove" aria-label="Удалить ${escapeHtml(displayName)}">×</button>
      <div class="mk-grid-dev-card-controls">
        ${sizeControl}
        <input class="mk-grid-dev-input" data-card-action="column" type="number" min="1" max="8" value="${item.column}" aria-label="Колонка">
        <input class="mk-grid-dev-input" data-card-action="row" type="number" min="1" max="99" value="${item.row}" aria-label="Ряд">
      </div>
    </article>`;
  };
  const renderPanel = () => {
    if (!panel) return;
    const section = api.getSections().find(item => item.id === activeSectionId);
    const layout = layouts[activeSectionId] || [];
    panel.innerHTML = `<div class="mk-grid-dev-header">
      <div><p class="mk-grid-dev-kicker">Grid dev mode</p><h2 class="mk-grid-dev-title">${escapeHtml(section?.title || 'Каталог')}</h2></div>
      <button class="mk-grid-dev-close" type="button" data-dev-action="close" aria-label="Закрыть dev mode">×</button>
    </div>
    <div class="mk-grid-dev-toolbar">
      <div class="mk-grid-dev-field"><label for="mk-grid-dev-section">Раздел</label><select class="mk-grid-dev-select" id="mk-grid-dev-section" data-dev-action="section">${sectionMarkup(api.getSections())}</select></div>
      <div class="mk-grid-dev-add"><label for="mk-grid-dev-add-card">Добавить карточку</label><select class="mk-grid-dev-select" id="mk-grid-dev-add-card" data-dev-action="add-select">${availableCardMarkup()}</select><button class="mk-grid-dev-button" type="button" data-dev-action="add">Добавить</button></div>
    </div>
    <p class="mk-grid-dev-help">Перетаскивай карточки прямо в сетке. Панель нужна для добавления, удаления и размера.</p>
    <div class="mk-grid-dev-list" data-dev-list>${layout.map(cardRowMarkup).join('')}</div>
    <div class="mk-grid-dev-footer"><span class="mk-grid-dev-meta">${layout.length} элементов · 8 колонок</span><button class="mk-grid-dev-button is-secondary" type="button" data-dev-action="reset">Сбросить всё</button></div>`;
    bindPanelEvents();
  };
  const applyLayouts = nextLayouts => {
    layouts = Object.fromEntries(Object.entries(normalizeLayouts(nextLayouts)).map(([id, layout]) => [id, resolveLayout(layout)]));
    api.applyLayouts(layouts);
    persistLayouts();
    renderPanel();
    bindPageDragEvents();
  };
  const updateActiveLayout = nextLayout => applyLayouts({ ...layouts, [activeSectionId]: resolveLayout(nextLayout) });
  const swapLayoutPositions = (layout, sourceIndex, targetIndex) => {
    const next = copyLayout(layout);
    if (!next[sourceIndex] || !next[targetIndex] || sourceIndex === targetIndex) return reflowLayout(next);
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    return reflowLayout(next);
  };
  const updateLayoutItemSize = (sectionId, index, size) => {
    const next = copyLayout(layouts[sectionId] || []);
    const current = next[index];
    if (!current) return;
    current.card[1] = typeForSize(size, current.card[1]);
    current.span = spanFor(current.card[1]);
    updateActiveLayoutForSection(sectionId, reflowLayout(next));
  };
  const insertSpaceBefore = (sectionId, index) => {
    const next = copyLayout(layouts[sectionId] || []);
    next.splice(index, 0, { card:['Пустое пространство', 'space'], column:1, row:1, span:1 });
    updateActiveLayoutForSection(sectionId, reflowLayout(next));
  };
  const bindPageSizeControls = () => {
    document.querySelectorAll('.catalog-section .mosaic').forEach(mosaic => {
      const sectionId = mosaic.closest('.catalog-section')?.id;
      const layout = layouts[sectionId] || [];
      [...mosaic.querySelectorAll('.tile')].forEach((tile, index) => {
        if (tile.classList.contains('tile--space')) return;
        const item = layout[index];
        if (!item) return;
        const control = document.createElement('div');
        control.className = 'mk-grid-dev-tile-size';
        control.setAttribute('role', 'group');
        control.setAttribute('aria-label', `Размер карточки и вставка пустого места перед ${item.card[0]}`);
        control.innerHTML = `${sizeMarkup(item.card[1])}<button type="button" class="mk-grid-dev-size-button mk-grid-dev-add-space" data-dev-add-space-before aria-label="Добавить пустое пространство перед ${item.card[0]}">+</button>`;
        control.addEventListener('click', event => {
          const addSpaceButton = event.target.closest('[data-dev-add-space-before]');
          if (addSpaceButton) {
            event.stopPropagation();
            insertSpaceBefore(sectionId, index);
            return;
          }
          const button = event.target.closest('[data-dev-size]');
          if (!button) return;
          event.stopPropagation();
          updateLayoutItemSize(sectionId, index, button.dataset.devSize);
        });
        tile.append(control);
      });
    });
  };
  const updateActiveLayoutForSection = (sectionId, nextLayout) => applyLayouts({ ...layouts, [sectionId]: resolveLayout(nextLayout) });
  const clearPageDragState = () => {
    pageDragSource?.tile.classList.remove('mk-grid-dev-dnd-source');
    pageDropTarget?.classList.remove('mk-grid-dev-dnd-target');
    pageDragSource = null;
    pageDropTarget = null;
  };
  const bindPageDragEvents = () => {
    bindPageSizeControls();
    document.querySelectorAll('.catalog-section .mosaic').forEach(mosaic => {
      const sectionId = mosaic.closest('.catalog-section')?.id;
      const tiles = [...mosaic.querySelectorAll('.tile')];
      tiles.forEach(tile => {
        tile.draggable = true;
        tile.addEventListener('dragstart', event => {
          pageDragSource = { tile, mosaic, sectionId, index:tiles.indexOf(tile) };
          tile.classList.add('mk-grid-dev-dnd-source');
          event.dataTransfer.effectAllowed = 'move';
        });
        tile.addEventListener('dragover', event => {
          if (!pageDragSource || pageDragSource.mosaic !== mosaic || pageDragSource.tile === tile) return;
          event.preventDefault();
          pageDropTarget?.classList.remove('mk-grid-dev-dnd-target');
          pageDropTarget = tile;
          pageDropTarget.classList.add('mk-grid-dev-dnd-target');
        });
        tile.addEventListener('drop', event => {
          event.preventDefault();
          if (!pageDragSource || pageDragSource.mosaic !== mosaic || pageDragSource.tile === tile) {
            clearPageDragState();
            return;
          }
          const targetIndex = tiles.indexOf(tile);
          const currentLayout = layouts[sectionId] || [];
          const nextLayout = swapLayoutPositions(currentLayout, pageDragSource.index, targetIndex);
          clearPageDragState();
          applyLayouts({ ...layouts, [sectionId]: nextLayout });
        });
        tile.addEventListener('dragend', clearPageDragState);
      });
    });
  };
  const closePanel = () => {
    isOpen = false;
    panel.hidden = true;
    launcher.hidden = true;
    updateDevUrl(false);
  };
  const openPanel = () => {
    isOpen = true;
    document.body.classList.add('catalog-dev-mode');
    panel.hidden = false;
    launcher.hidden = true;
    updateDevUrl(true);
    renderPanel();
    bindPageDragEvents();
  };
  const bindPanelEvents = () => {
    panel.querySelector('[data-dev-action="close"]')?.addEventListener('click', closePanel);
    panel.querySelector('[data-dev-action="section"]')?.addEventListener('change', event => {
      activeSectionId = event.target.value;
      renderPanel();
    });
    panel.querySelector('[data-dev-action="add"]')?.addEventListener('click', () => {
      const select = panel.querySelector('[data-dev-action="add-select"]');
      const name = select?.value;
      if (!name) return;
      const option = select.selectedOptions[0];
      const type = name === '__space__' ? 'space' : (option?.dataset.defaultType || 'square');
      const current = layouts[activeSectionId] || [];
      const slot = findNextSlot(current, spanFor(type));
      updateActiveLayout([...current, { card:[name === '__space__' ? 'Пустое пространство' : name, type], ...slot }]);
    });
    panel.querySelector('[data-dev-action="reset"]')?.addEventListener('click', () => {
      localStorage.removeItem(storageKey);
      api.resetLayouts();
      layouts = normalizeLayouts(api.getLayouts());
      renderPanel();
      bindPageDragEvents();
    });
    panel.querySelectorAll('[data-card-action]').forEach(control => control.addEventListener('change', event => {
      const row = event.target.closest('[data-card-index]');
      if (!row) return;
      const index = Number(row.dataset.cardIndex);
      const next = copyLayout(layouts[activeSectionId] || []);
      const item = next[index];
      if (!item) return;
      if (event.target.dataset.cardAction === 'type') {
        item.card[1] = typeForSize(event.target.value, item.card[1]);
        item.span = spanFor(item.card[1]);
        item.column = clamp(item.column, 1, 9 - item.span);
      }
      if (event.target.dataset.cardAction === 'column') item.column = clamp(event.target.value, 1, 9 - item.span);
      if (event.target.dataset.cardAction === 'row') item.row = clamp(event.target.value, 1, 99);
      updateActiveLayout(next);
    }));
    panel.querySelectorAll('[data-card-action="type"] [data-dev-size]').forEach(button => button.addEventListener('click', event => {
      const index = Number(event.target.closest('[data-card-index]')?.dataset.cardIndex);
      updateLayoutItemSize(activeSectionId, index, event.currentTarget.dataset.devSize);
    }));
    panel.querySelectorAll('[data-card-action="remove"]').forEach(button => button.addEventListener('click', event => {
      const index = Number(event.target.closest('[data-card-index]')?.dataset.cardIndex);
      const next = (layouts[activeSectionId] || []).filter((_, itemIndex) => itemIndex !== index);
      updateActiveLayout(next);
    }));
    panel.querySelectorAll('[data-card-index]').forEach(row => {
      row.addEventListener('dragstart', event => {
        draggedIndex = Number(row.dataset.cardIndex);
        row.classList.add('is-dragging');
        event.dataTransfer.effectAllowed = 'move';
      });
      row.addEventListener('dragend', () => { draggedIndex = null; row.classList.remove('is-dragging'); });
      row.addEventListener('dragover', event => {
        event.preventDefault();
        row.classList.add('is-drop-target');
      });
      row.addEventListener('dragleave', () => row.classList.remove('is-drop-target'));
      row.addEventListener('drop', event => {
        event.preventDefault();
        row.classList.remove('is-drop-target');
        const targetIndex = Number(row.dataset.cardIndex);
        if (draggedIndex === null || draggedIndex === targetIndex) return;
        updateActiveLayout(swapLayoutPositions(layouts[activeSectionId] || [], draggedIndex, targetIndex));
      });
    });
  };
  const createChrome = () => {
    launcher = document.createElement('button');
    launcher.className = 'mk-grid-dev-launcher';
    launcher.type = 'button';
    launcher.textContent = 'DEV';
    launcher.setAttribute('aria-label', 'Открыть dev mode для сетки');
    launcher.hidden = true;
    launcher.addEventListener('click', openPanel);
    panel = document.createElement('aside');
    panel.className = 'mk-grid-dev-panel';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'Редактор сетки каталога');
    document.body.append(launcher, panel);
  };
  const activate = () => {
    if (!panel) createChrome();
    if (savedLayouts && !savedLayoutsApplied) {
      savedLayoutsApplied = true;
      layouts = Object.fromEntries(Object.entries(layouts).map(([id, layout]) => [id, resolveLayout(layout)]));
      api.applyLayouts(layouts);
    }
    document.body.classList.add('catalog-dev-mode');
    panel.hidden = true;
    launcher.hidden = true;
    updateDevUrl(true);
    bindPageDragEvents();
  };

  document.addEventListener('keydown', event => {
    if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      if (isOpen) closePanel();
      else if (panel) openPanel();
      else {
        activate();
        openPanel();
      }
    }
  });
  if (new URLSearchParams(location.search).get('dev') === '1') activate();
})();
