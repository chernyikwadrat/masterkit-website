import { createSearchPlaceholderMotion } from './search-placeholder-motion.js';

function createCatalogPlaceholderMotion({ getValues, canAnimate, render }) {
  const typeSpeed = 54;
  const holdDuration = 1050;
  const fadeDuration = 140;
  let valueIndex = 0;
  let characterIndex = 0;
  let phase = 'typing';
  let timer = 0;

  function stop() {
    if (!timer) return;
    window.clearTimeout(timer);
    timer = 0;
  }

  function schedule(delay) {
    stop();
    timer = window.setTimeout(advance, delay);
  }

  function advance() {
    timer = 0;
    if (!canAnimate()) {
      render('', false);
      return;
    }
    const values = getValues();
    if (!values.length) return;
    const value = values[valueIndex % values.length];

    if (phase === 'typing') {
      characterIndex += 1;
      render(value.slice(0, characterIndex), false);
      const isComplete = characterIndex >= value.length;
      if (isComplete) phase = 'holding';
      schedule(isComplete ? holdDuration : typeSpeed);
      return;
    }
    if (phase === 'holding') {
      phase = 'fading';
      render(value, true);
      schedule(fadeDuration);
      return;
    }
    render('', false);
    characterIndex = 0;
    valueIndex = (valueIndex + 1) % values.length;
    phase = 'typing';
    schedule(0);
  }

  return {
    get running() { return Boolean(timer); },
    start() {
      valueIndex = 0;
      characterIndex = 0;
      phase = 'typing';
      schedule(0);
    },
    stop,
  };
}

export function createCatalogSearchField({
  field, container, placeholderNode, ghostNode, getAnimatedValues, getGhostMatch,
  onInput, animate = true, placeholderText = '', hidePlaceholderOnFocus = true,
}, { embedded = false, trimValue = false } = {}) {
  const measureNode = document.createElement('span');
  measureNode.setAttribute('aria-hidden', 'true');
  Object.assign(measureNode.style, {
    position: 'absolute',
    visibility: 'hidden',
    whiteSpace: 'pre',
    width: 'max-content',
    pointerEvents: 'none',
  });
  document.body.append(measureNode);
  // The menu keeps the cadence of the existing shared header placeholder.
  const createMotion = embedded ? createSearchPlaceholderMotion : createCatalogPlaceholderMotion;
  const motion = createMotion({
    getValues: getAnimatedValues,
    canAnimate: () => !field.value && document.activeElement !== field,
    render(value, isErasing) {
      // Preserve the text already drawn when the catalog starts its fade.
      if (embedded || !isErasing) placeholderNode.textContent = value;
      placeholderNode.classList.toggle('is-erasing', isErasing);
    },
  });

  function updateGhost() {
    const value = field.value;
    const match = getGhostMatch(value);
    if (!match) {
      ghostNode.textContent = '';
      ghostNode.style.transform = 'translateX(0)';
      ghostNode.classList.remove('is-visible');
      return;
    }
    const styles = getComputedStyle(field);
    const { fontWeight, fontSize, fontFamily, fontStyle, fontStretch, letterSpacing, textTransform } = styles;
    Object.assign(measureNode.style, {
      fontFamily,
      fontSize,
      fontWeight,
      fontStyle,
      fontStretch,
      letterSpacing,
      textTransform,
    });
    const renderedValue = textTransform === 'uppercase' ? value.toLocaleUpperCase('ru') : value;
    measureNode.textContent = renderedValue;
    ghostNode.textContent = match.slice(value.length);
    ghostNode.style.transform = `translateX(${measureNode.getBoundingClientRect().width}px)`;
    ghostNode.classList.add('is-visible');
  }

  function reset() {
    if (!embedded) motion.stop();
    placeholderNode.textContent = animate ? '' : placeholderText;
    placeholderNode.classList.remove('is-erasing', 'is-hidden');
    if (animate) motion.start();
  }

  function sync() {
    const hasValue = Boolean(trimValue ? field.value.trim() : field.value);
    const isFocused = document.activeElement === field;
    container?.toggleAttribute('data-has-value', hasValue);
    updateGhost();
    if (hasValue || (isFocused && hidePlaceholderOnFocus)) {
      motion.stop();
      placeholderNode.textContent = '';
      placeholderNode.classList.remove('is-erasing');
      placeholderNode.classList.add('is-hidden');
    } else if (animate && !motion.running) {
      reset();
    } else if (!animate) {
      placeholderNode.textContent = placeholderText;
      placeholderNode.classList.remove('is-erasing');
      if (trimValue) placeholderNode.classList.remove('is-hidden');
    }
  }

  field.addEventListener('focus', sync);
  field.addEventListener('blur', sync);
  field.addEventListener('input', () => {
    sync();
    onInput?.();
  });
  return { sync, reset, stop: motion.stop, updateGhost };
}
