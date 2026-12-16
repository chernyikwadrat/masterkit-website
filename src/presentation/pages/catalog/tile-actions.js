export function bindCatalogTileActions() {
  let cursorSearchCleanup;
  const setTileDescriptionState = (tile, open) => {
    const toggle = tile.querySelector('.tile-description-toggle');
    const panel = tile.querySelector('.tile-description-panel');
    if (!toggle || !panel) return;
    tile.classList.toggle('is-description-open', open);
    toggle.textContent = open ? 'Закрыть' : 'Подробнее';
    toggle.setAttribute('aria-label', open ? 'Закрыть описание' : 'Открыть подробнее');
    toggle.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
    if (open) document.querySelector('.tile-cursor-search')?.classList.remove('is-visible');
  };
  const setupTileCursorSearch = () => {
    cursorSearchCleanup?.();
    const searchLink = document.createElement('a');
    searchLink.className = 'mk-tag mk-cursor-action tile-cursor-search';
    searchLink.href = 'catalog-groups.third.html';
    searchLink.setAttribute('aria-label', 'Подобрать деталь');
    searchLink.textContent = 'Подобрать деталь';
    document.body.append(searchLink);
    let pointerFrame = 0;
    let cursorRepositionTimer = 0;
    let cursorShowTimer = 0;
    let cursorHoverTile = null;
    let cursorPlacement = '';
    let latestPointerEvent;
    const scheduleCursorSearchVisibility = (activeTile, hasOpenDescription) => {
      const shouldShow = Boolean(activeTile) && !hasOpenDescription;
      if (!shouldShow) {
        window.clearTimeout(cursorShowTimer);
        cursorShowTimer = 0;
        cursorHoverTile = null;
        searchLink.classList.remove('is-visible');
        return;
      }
      if (searchLink.classList.contains('is-visible')) {
        cursorHoverTile = activeTile;
        return;
      }
      if (cursorHoverTile === activeTile && cursorShowTimer) return;
      window.clearTimeout(cursorShowTimer);
      cursorHoverTile = activeTile;
      const motionSeconds = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-search-state')
      );
      const delay = Number.isFinite(motionSeconds) ? motionSeconds * 1000 : 0;
      cursorShowTimer = window.setTimeout(() => {
        cursorShowTimer = 0;
        if (
          cursorHoverTile === activeTile &&
          activeTile.isConnected &&
          !document.querySelector('.tile.is-description-open')
        ) {
          searchLink.classList.add('is-visible');
        }
      }, delay);
    };
    const setPosition = (event, activeTile) => {
      const gap = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--mk-catalog-cursor-gap')
      );
      const { width, height } = searchLink.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      const tileRect = activeTile?.getBoundingClientRect();
      const anchorX = tileRect ? tileRect.left + tileRect.width / 2 : event.clientX;
      const anchorY = tileRect ? tileRect.top + tileRect.height / 2 : event.clientY;
      const horizontalOrder = anchorX <= viewportWidth / 2 ? ['right', 'left'] : ['left', 'right'];
      const verticalOrder = anchorY <= viewportHeight / 2 ? ['bottom', 'top'] : ['top', 'bottom'];
      const getCandidate = (horizontal, vertical) => ({
        placement: `${horizontal}-${vertical}`,
        x: horizontal === 'right' ? event.clientX + gap : event.clientX - width - gap,
        y: vertical === 'bottom' ? event.clientY + gap : event.clientY - height - gap,
      });
      const candidates = [
        getCandidate(horizontalOrder[0], verticalOrder[0]),
        getCandidate(horizontalOrder[0], verticalOrder[1]),
        getCandidate(horizontalOrder[1], verticalOrder[0]),
        getCandidate(horizontalOrder[1], verticalOrder[1]),
      ];
      const position = candidates.find(
        ({ x, y }) => x >= 0 && y >= 0 && x + width <= viewportWidth && y + height <= viewportHeight
      ) || {
        placement: 'clamped',
        x: Math.min(Math.max(event.clientX + gap, 0), Math.max(viewportWidth - width, 0)),
        y: Math.min(Math.max(event.clientY + gap, 0), Math.max(viewportHeight - height, 0)),
      };
      if (position.placement !== cursorPlacement) {
        cursorPlacement = position.placement;
        searchLink.classList.add('is-repositioning');
        window.clearTimeout(cursorRepositionTimer);
        const motionSeconds = parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-fast')
        );
        cursorRepositionTimer = window.setTimeout(
          () => {
            searchLink.classList.remove('is-repositioning');
            cursorRepositionTimer = 0;
          },
          Number.isFinite(motionSeconds) ? motionSeconds * 1000 : 0
        );
      }
      searchLink.style.setProperty('--mk-cursor-x', `${position.x}px`);
      searchLink.style.setProperty('--mk-cursor-y', `${position.y}px`);
    };
    const handlePointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      latestPointerEvent = event;
      if (pointerFrame) return;
      pointerFrame = window.requestAnimationFrame(() => {
        pointerFrame = 0;
        const currentEvent = latestPointerEvent;
        if (!currentEvent) return;
        const hoveredElement = document.elementFromPoint(currentEvent.clientX, currentEvent.clientY);
        const activeTile = hoveredElement?.closest('.tile:not(.tile--space)');
        setPosition(currentEvent, activeTile);
        if (hoveredElement?.closest('.tile-actions')) {
          scheduleCursorSearchVisibility(null, false);
          return;
        }
        const hasOpenDescription = document.querySelector('.tile.is-description-open');
        scheduleCursorSearchVisibility(activeTile, hasOpenDescription);
      });
    };
    document.addEventListener('pointermove', handlePointerMove);
    cursorSearchCleanup = () => {
      document.removeEventListener('pointermove', handlePointerMove);
      window.cancelAnimationFrame(pointerFrame);
      window.clearTimeout(cursorRepositionTimer);
      window.clearTimeout(cursorShowTimer);
      pointerFrame = 0;
      cursorRepositionTimer = 0;
      cursorShowTimer = 0;
      cursorHoverTile = null;
      cursorPlacement = '';
      searchLink.remove();
    };
  };
  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('.tile-description-toggle');
    if (!toggle) return;
    const tile = toggle.closest('.tile');
    if (!tile) return;
    if (!tile.classList.contains('is-description-open')) {
      document.querySelectorAll('.tile.is-description-open').forEach((openTile) => {
        if (openTile !== tile) setTileDescriptionState(openTile, false);
      });
    }
    setTileDescriptionState(tile, !tile.classList.contains('is-description-open'));
  });
  document.addEventListener('pointerout', (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    const tile = event.target.closest('.tile:not(.tile--space)');
    if (!tile || !tile.classList.contains('is-description-open')) return;
    if (event.relatedTarget && tile.contains(event.relatedTarget)) return;
    setTileDescriptionState(tile, false);
  });
  document.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile:not(.tile--space)');
    if (!tile || event.target.closest('.tile-actions, .tile-description-panel')) return;
    window.location.href = tile.dataset.catalogSearchHref || 'catalog-groups.third.html';
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const tile = event.target.closest('.tile:not(.tile--space)');
    if (!tile || event.target !== tile) return;
    event.preventDefault();
    window.location.href = tile.dataset.catalogSearchHref || 'catalog-groups.third.html';
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const openTile = document.querySelector('.tile.is-description-open');
    if (!openTile) return;
    setTileDescriptionState(openTile, false);
    openTile.querySelector('.tile-description-toggle')?.focus({ preventScroll: true });
  });
  return setupTileCursorSearch;
}
