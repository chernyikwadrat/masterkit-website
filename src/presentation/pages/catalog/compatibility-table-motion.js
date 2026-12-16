export function createCompatibilityTableMotion({
  compatBody,
  compatMachineRowSurface,
  accordionDuration,
  accordionCloseDuration,
  accordionCloseLeadDuration,
}) {
  let activeCompatTransition = null;
  const compatPersistentAnimations = new Set();

  const cancel = () => {
    activeCompatTransition?.cancel?.();
    activeCompatTransition = null;
    cancelCompatibilityPersistentAnimations();
  };
  const cancelCompatibilityPersistentAnimations = () => {
    compatPersistentAnimations.forEach((animation) => animation.cancel());
    compatPersistentAnimations.clear();
  };
  const captureCompatibilityRows = () => {
    const snapshots = new Map();
    compatBody?.querySelectorAll('tr[data-compat-group]').forEach((row) => {
      const group = row.dataset.compatGroup;
      if (snapshots.has(group)) return;
      snapshots.set(group, {
        cells: [...row.children].map((cell, index) => ({
          index,
          rect: (cell.querySelector('.compat-sticky-label') || cell).getBoundingClientRect(),
          paddingTop: parseFloat(getComputedStyle(cell).paddingTop) || 0,
          shared: cell.classList.contains('compat-group-0') || cell.classList.contains('compat-group-1'),
        })),
      });
    });
    return snapshots;
  };
  const animateCompatibilityPersistentRows = (snapshots, duration = accordionDuration) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !snapshots.size) return;
    snapshots.forEach((before, group) => {
      const row = compatBody?.querySelector(`tr[data-compat-group="${CSS.escape(group)}"]`);
      if (!row) return;
      before.cells.forEach((cellSnapshot) => {
        if (!cellSnapshot.shared) return;
        const cell = row.children[cellSnapshot.index];
        if (!cell) return;
        const target = cell.querySelector('.compat-sticky-label') || cell;
        const nextRect = target.getBoundingClientRect();
        const deltaX = cellSnapshot.rect.left - nextRect.left;
        const deltaY = cellSnapshot.rect.top - nextRect.top;
        if (Math.abs(deltaX) < 0.5 && Math.abs(deltaY) < 0.5) return;
        const animation = target.animate(
          [{ transform: `translate(${deltaX}px, ${deltaY}px)` }, { transform: 'translate(0, 0)' }],
          { duration, easing: 'cubic-bezier(.22,1,.36,1)' }
        );
        compatPersistentAnimations.add(animation);
        animation.finished.then(
          () => compatPersistentAnimations.delete(animation),
          () => compatPersistentAnimations.delete(animation)
        );
      });
    });
  };
  const animateCompatibilityDetails = (rows, duration) => {
    rows
      .flatMap((row) => [...row.querySelectorAll('td[data-col]:not([data-col="2"])')])
      .forEach((target) =>
        target.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: Math.round(duration * 0.45),
          easing: 'linear',
          fill: 'both',
        })
      );
  };
  const animateCompatibilityModifications = (rows, duration, opening = true, delay = 0) => {
    rows
      .map((row) =>
        row.querySelector(
          'td[data-col="2"] .compat-modification-value, td[data-col="2"] .mk-machine-row__modifications'
        )
      )
      .filter(Boolean)
      .forEach((target) =>
        target.animate(
          [
            opening
              ? { opacity: 0, transform: 'translateY(calc(var(--mk-space-4) * -1))' }
              : { opacity: 1, transform: 'translateY(0)' },
            opening
              ? { opacity: 1, transform: 'translateY(0)' }
              : { opacity: 0, transform: 'translateY(calc(var(--mk-space-4) * -1))' },
          ],
          { duration, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }
        )
      );
  };
  const modificationTarget = (row) =>
    row.querySelector(
      'td[data-col="2"] .compat-modification-value, td[data-col="2"] .mk-machine-row__modifications'
    );
  const captureCompatibilityModificationRows = () => {
    const occurrences = new Map();
    return [...compatBody.querySelectorAll('tr[data-compat-group]')].map((row) => {
      const group = row.dataset.compatGroup;
      const modification = row.dataset.modification;
      const occurrenceKey = `${group}::${modification}`;
      const occurrence = occurrences.get(occurrenceKey) || 0;
      occurrences.set(occurrenceKey, occurrence + 1);
      const target = modificationTarget(row);
      return { group, modification, occurrence, rect: target?.getBoundingClientRect() || null };
    });
  };
  const animateCompatibilityModificationRows = (snapshots, duration) => {
    if (!snapshots.length) return;
    const occurrences = new Map();
    [...compatBody.querySelectorAll('tr[data-compat-group]')].forEach((row) => {
      const group = row.dataset.compatGroup;
      const modification = row.dataset.modification;
      const occurrenceKey = `${group}::${modification}`;
      const occurrence = occurrences.get(occurrenceKey) || 0;
      occurrences.set(occurrenceKey, occurrence + 1);
      const snapshot = snapshots.find(
        (item) => item.group === group && item.modification === modification && item.occurrence === occurrence
      );
      const target = modificationTarget(row);
      if (!snapshot?.rect || !target) return;
      const nextRect = target.getBoundingClientRect();
      const deltaX = snapshot.rect.left - nextRect.left;
      const deltaY = snapshot.rect.top - nextRect.top;
      if (Math.abs(deltaX) < 0.5 && Math.abs(deltaY) < 0.5) return;
      target.animate(
        [{ transform: `translate(${deltaX}px, ${deltaY}px)` }, { transform: 'translate(0, 0)' }],
        { duration, easing: 'cubic-bezier(.22,1,.36,1)' }
      );
    });
  };
  const animateCompatibilityTableChange = (change, key, opening) => {
    cancel();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change();
      return;
    }
    const duration = opening
      ? accordionDuration
      : Math.max(accordionCloseLeadDuration, accordionCloseDuration - accordionCloseLeadDuration);
    const persistentRowSnapshots = captureCompatibilityRows();
    const modificationRowSnapshots = captureCompatibilityModificationRows();
    const selector = `[data-compat-group="${CSS.escape(key)}"]`;
    const isSurface = window.matchMedia('(max-width:1023px)').matches;
    const oldRows = [...compatBody.querySelectorAll(`tr${selector}`)].slice(1);
    const allOldRows = [...compatBody.querySelectorAll(`tr${selector}`)];
    const oldPanel = compatMachineRowSurface?.querySelector(
      `[data-compat-surface-group="${CSS.escape(key)}"] .mk-machine-row-showcase__mobile-panel`
    );
    const targets = isSurface ? (oldPanel ? [oldPanel] : []) : oldRows;
    if (!opening && targets.length) {
      if (!isSurface) {
        animateCompatibilityDetails(allOldRows, duration);
        animateCompatibilityModifications(allOldRows, duration, false, Math.round(duration * 0.45));
      }
      const animations = targets.map((target) => {
        const height = target.getBoundingClientRect().height;
        return target.animate(
          [
            { height: `${height}px`, opacity: 1 },
            { height: '0px', opacity: 1 },
          ],
          { duration, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }
        );
      });
      const transition = {
        cancel() {
          animations.forEach((animation) => animation.cancel());
          if (activeCompatTransition === transition) activeCompatTransition = null;
        },
      };
      activeCompatTransition = transition;
      window.setTimeout(() => {
        if (activeCompatTransition !== transition) return;
        activeCompatTransition = null;
        animations.forEach((animation) => animation.cancel());
        change();
        animateCompatibilityPersistentRows(persistentRowSnapshots, duration);
        animateCompatibilityModificationRows(modificationRowSnapshots, duration);
      }, duration);
      return;
    }
    change();
    animateCompatibilityPersistentRows(persistentRowSnapshots, duration);
    animateCompatibilityModificationRows(modificationRowSnapshots, duration);
    const newTargets = isSurface
      ? [
          compatMachineRowSurface?.querySelector(
            `[data-compat-surface-group="${CSS.escape(key)}"] .mk-machine-row-showcase__mobile-panel`
          ),
        ].filter(Boolean)
      : [...compatBody.querySelectorAll(`tr${selector}`)].slice(1);
    if (!isSurface)
      animateCompatibilityModifications([...compatBody.querySelectorAll(`tr${selector}`)], duration);
    newTargets.forEach((target) => {
      const height = target.getBoundingClientRect().height;
      const animation = target.animate(
        [
          { height: '0px', opacity: 0 },
          { height: `${height}px`, opacity: 1 },
        ],
        { duration, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }
      );
      animation.onfinish = () => {
        if (target.closest('.mk-machine-row-showcase__mobile-card.is-open')) {
          target.style.height = 'auto';
          target.style.opacity = '1';
          target.style.overflow = '';
        }
      };
    });
  };
  return { animateCompatibilityTableChange, cancel };
}
