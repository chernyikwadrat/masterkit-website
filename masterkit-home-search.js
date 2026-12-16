(function () {
  const form = document.querySelector('#home-catalog-search-form');
  const input = form?.querySelector('#home-catalog-search-input');
  const placeholder = form?.querySelector('.search-input-placeholder');
  const contextualPlaceholder = form?.querySelector('.search-input-ghost');
  const modeTags = [...document.querySelectorAll('[data-search-mode]')];
  const modeInput = form?.querySelector('#home-search-mode');
  if (!form || !input || !placeholder || !contextualPlaceholder || !modeTags.length) return;

  const initialSearchParams = new URLSearchParams(window.location.search);
  const hasExplicitSearchMode = ['part', 'machine', 'engine'].includes(initialSearchParams.get('mode'));
  let searchMode = hasExplicitSearchMode
    ? initialSearchParams.get('mode')
    : 'part';
  let searchModeLocked = hasExplicitSearchMode;
  const machinePrefixes = ['AU', 'VO', 'VW', 'BM', 'TO', 'FO', 'ME', 'SK', 'KI', 'HY', 'RE', 'PE', 'CI', 'OP', 'MA', 'HO', 'NI', 'LE', 'CH', 'PO', 'JA', 'JE', 'LA', 'MI', 'SU', 'TE', 'SA', 'SE', 'DA', 'FI', 'GE', 'HA', 'IN', 'IS', 'IZ', 'GA', 'DO', 'DS', 'EX', 'FA', 'FE', 'AL', 'AR', 'AS', 'BE', 'BU', 'CA', 'DE', 'LI', 'LO', 'MA', 'MO', 'RO', 'TA', 'TR', 'TV', 'ZA'];
  const enginePrefixes = ['CM', 'BK', 'BW', 'CD', 'CC', 'AX'];
  const russianBrandAliases = new Map([
    ['БМВ', 'BMW'], ['АУДИ', 'AUDI'], ['ФОЛЬКСВАГЕН', 'VOLKSWAGEN'], ['ВОЛЬВО', 'VOLVO'], ['МЕРСЕДЕС', 'MERCEDES'], ['МЕРСЕДЕС-БЕНЦ', 'MERCEDES-BENZ'],
    ['НИССАН', 'NISSAN'], ['ТОЙОТА', 'TOYOTA'], ['ФОРД', 'FORD'], ['КИА', 'KIA'], ['ХЕНДАЙ', 'HYUNDAI'], ['ХЕНДЭЙ', 'HYUNDAI'], ['РЕНО', 'RENAULT'],
    ['ПЕЖО', 'PEUGEOT'], ['СИТРОЕН', 'CITROEN'], ['ОПЕЛЬ', 'OPEL'], ['МАЗДА', 'MAZDA'], ['ХОНДА', 'HONDA'], ['ЛЕКСУС', 'LEXUS'], ['ШКОДА', 'SKODA'],
    ['ПОРШЕ', 'PORSCHE'], ['ЯГУАР', 'JAGUAR'], ['ДЖИП', 'JEEP'], ['ЛАДА', 'LADA'], ['МИЦУБИСИ', 'MITSUBISHI'], ['СУБАРУ', 'SUBARU'], ['СУЗУКИ', 'SUZUKI'],
    ['ТЕСЛА', 'TESLA'], ['СААБ', 'SAAB'], ['СЕАТ', 'SEAT'], ['ДАЧИЯ', 'DACIA'], ['ФИАТ', 'FIAT'], ['ДЖИЛИ', 'GEELY'], ['ЧЕРИ', 'CHERY']
  ]);
  const placeholderValuesByMode = {
    part: ['77A2281', '77AP198', '77A2696', '77A2281'],
    machine: ['AUDI A1 SPORTBACK (8XA, 8XF)', 'VOLKSWAGEN PASSAT B8 (3G2, 3G5)', 'BMW 3 SERIES (F30, F31)', 'NISSAN QASHQAI (J10, J11)', 'TOYOTA CAMRY (XV70)', 'FORD FOCUS (III, IV)', 'MERCEDES-BENZ E-CLASS (W213)', 'KIA SPORTAGE (QL, NQ5)', 'HYUNDAI TUCSON (TL, NX4)', 'PORSCHE CAYENNE (9YA, 9YB)', 'JAGUAR XE (X760)', 'JEEP GRAND CHEROKEE (WK2)', 'LADA VESTA (GFL)', 'MITSUBISHI OUTLANDER (III)', 'SUBARU FORESTER (SJ, SK)', 'TESLA MODEL 3', 'SAAB 9-3 (YS3F)', 'SEAT LEON (5F)', 'DACIA DUSTER (HM)', 'FIAT DUCATO (250)', 'GEELY ATLAS (NL-3)', 'HONDA CIVIC (X)', 'MAZDA CX-5 (KE, KF)', 'OPEL ASTRA K', 'PEUGEOT 308 (II)', 'RENAULT DUSTER (HS)', 'SKODA OCTAVIA (A7, A8)', 'SUZUKI VITARA (LY)', 'VOLVO XC60 (II)'],
    engine: ['CMTA', 'BKS', 'BWA', 'CDAA', 'CCTA']
  };
  const getPlaceholderValues = () => placeholderValuesByMode[searchMode] || placeholderValuesByMode.part;
  const measureCanvas = document.createElement('canvas');
  const measureContext = measureCanvas.getContext('2d');

  const setSearchMode = (mode) => {
    searchMode = mode;
    if (modeInput) modeInput.value = mode;
    modeTags.forEach((tag) => {
      const isActive = tag.dataset.searchMode === searchMode;
      tag.classList.toggle('is-active', isActive);
      tag.setAttribute('aria-selected', String(isActive));
      tag.tabIndex = isActive ? 0 : -1;
    });
  };

  const detectSearchMode = (value) => {
    const raw = value.trim();
    const compact = raw.toLocaleUpperCase('ru').replace(/[\s-]+/g, '');
    if (compact.length < 2) return searchMode;
    if (/^\d{2}/.test(compact)) return 'part';
    const upper = raw.toLocaleUpperCase('ru');
    if (machinePrefixes.some((prefix) => compact.startsWith(prefix))) return 'machine';
    if (enginePrefixes.some((prefix) => compact.startsWith(prefix))) return 'engine';
    if (compact.length >= 3 && /^[A-ZА-ЯЁ0-9]+$/.test(compact) && /[A-ZА-ЯЁ]/.test(compact)) return 'engine';
    if (/\s/.test(upper) && /^[A-ZА-ЯЁ]/.test(upper)) return 'machine';
    return searchMode;
  };

  const createSearchFieldMotion = ({ field, container, placeholderNode, ghostNode, getAnimatedValues, getGhostMatch }) => {
    let valueIndex = 0;
    let characterIndex = 0;
    let animationMode = 'typing';
    let animationTimer = 0;
    const typeSpeed = 54;
    const eraseFadeDuration = 140;
    const holdAfterTyping = 1050;
    const stop = () => {
      if (!animationTimer) return;
      window.clearTimeout(animationTimer);
      animationTimer = 0;
    };
    const updateGhost = () => {
      const value = field.value;
      const match = getGhostMatch(value);
      if (!match) {
        ghostNode.textContent = '';
        ghostNode.style.transform = 'translateX(0)';
        ghostNode.classList.remove('is-visible');
        return;
      }
      const inputStyle = getComputedStyle(field);
      measureContext.font = `${inputStyle.fontWeight} ${inputStyle.fontSize} ${inputStyle.fontFamily}`;
      ghostNode.textContent = match.slice(value.length);
      ghostNode.style.transform = `translateX(${measureContext.measureText(value).width}px)`;
      ghostNode.classList.add('is-visible');
    };
    const schedule = (delay) => {
      stop();
      animationTimer = window.setTimeout(run, delay);
    };
    function run() {
      animationTimer = 0;
      if (field.value || document.activeElement === field) {
        placeholderNode.textContent = '';
        placeholderNode.classList.remove('is-erasing');
        return;
      }
      const currentValues = getAnimatedValues();
      if (!currentValues.length) return;
      const currentValue = currentValues[valueIndex % currentValues.length];
      if (animationMode === 'typing') {
        characterIndex += 1;
        placeholderNode.textContent = currentValue.slice(0, characterIndex);
        if (characterIndex >= currentValue.length) {
          animationMode = 'holding';
          schedule(holdAfterTyping);
        } else {
          schedule(typeSpeed);
        }
        return;
      }
      if (animationMode === 'holding') {
        animationMode = 'deleting';
        placeholderNode.classList.add('is-erasing');
        schedule(eraseFadeDuration);
        return;
      }
      placeholderNode.textContent = '';
      placeholderNode.classList.remove('is-erasing');
      characterIndex = 0;
      valueIndex = (valueIndex + 1) % currentValues.length;
      animationMode = 'typing';
      schedule(0);
    }
    const reset = () => {
      stop();
      valueIndex = 0;
      characterIndex = 0;
      animationMode = 'typing';
      placeholderNode.textContent = '';
      placeholderNode.classList.remove('is-erasing', 'is-hidden');
      schedule(0);
    };
    const sync = () => {
      const hasValue = Boolean(field.value);
      const isFocused = document.activeElement === field;
      container?.toggleAttribute('data-has-value', hasValue);
      updateGhost();
      if (hasValue || isFocused) {
        stop();
        placeholderNode.textContent = '';
        placeholderNode.classList.remove('is-erasing');
        placeholderNode.classList.add('is-hidden');
      } else if (!animationTimer) {
        reset();
      }
    };
    field.addEventListener('focus', sync);
    field.addEventListener('blur', sync);
    field.addEventListener('input', sync);
    return { sync, reset };
  };

  const mainSearchMotion = createSearchFieldMotion({
    field: input,
    container: form,
    placeholderNode: placeholder,
    ghostNode: contextualPlaceholder,
    getAnimatedValues: getPlaceholderValues,
    getGhostMatch: (value) => {
      const normalizedValue = value.toLocaleUpperCase('ru');
      return normalizedValue === '77A2'
        ? '77A2281'
        : getPlaceholderValues().find((example) => {
          const normalizedExample = example.toLocaleUpperCase('ru');
          return value.length >= (searchMode === 'engine' ? 1 : 2)
            && normalizedExample.startsWith(normalizedValue)
            && example.length > value.length;
        }) || '';
    }
  });

  const normalizeInput = () => {
    const value = input.value;
    const normalized = value.toLocaleUpperCase('ru');
    const trimmed = normalized.trim();
    const alias = russianBrandAliases.get(trimmed);
    const nextValue = alias ? normalized.replace(trimmed, alias) : normalized;
    if (value === nextValue) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = nextValue;
    input.setSelectionRange(start, end);
  };

  modeTags.forEach((tag) => tag.addEventListener('click', () => {
    searchModeLocked = true;
    setSearchMode(tag.dataset.searchMode);
    input.value = '';
    mainSearchMotion.reset();
  }));
  input.addEventListener('input', () => {
    normalizeInput();
    if (!searchModeLocked) {
      const detectedMode = detectSearchMode(input.value);
      if (detectedMode !== searchMode) {
        searchModeLocked = true;
        setSearchMode(detectedMode);
      }
    }
    mainSearchMotion.sync();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    input.value = '';
    mainSearchMotion.sync();
    input.blur();
  });
  form.addEventListener('submit', (event) => {
    if (!input.value.trim()) event.preventDefault();
  });

  const initialQuery = initialSearchParams.get('q')?.trim() || '';
  if (initialQuery && !hasExplicitSearchMode) {
    const detectedMode = detectSearchMode(initialQuery);
    if (detectedMode !== searchMode) {
      searchMode = detectedMode;
      searchModeLocked = true;
    }
  }
  setSearchMode(searchMode);
  if (initialQuery) input.value = initialQuery;
  mainSearchMotion.sync();

  const dealerForm = document.querySelector('.home-cta-search');
  const dealerInput = dealerForm?.querySelector('.search-input');
  const dealerPlaceholder = dealerForm?.querySelector('.search-input-placeholder');
  const dealerClear = dealerForm?.querySelector('.home-cta-search__clear');
  if (dealerForm && dealerInput && dealerPlaceholder) {
    const syncDealerSearchField = () => {
      const hasValue = Boolean(dealerInput.value.trim());
      dealerForm.toggleAttribute('data-has-value', hasValue);
      dealerPlaceholder.classList.toggle('is-hidden', hasValue || document.activeElement === dealerInput);
    };

    ['focus', 'blur', 'input'].forEach((event) => dealerInput.addEventListener(event, syncDealerSearchField));
    dealerClear?.addEventListener('click', () => {
      dealerInput.value = '';
      syncDealerSearchField();
      dealerInput.focus();
    });
    syncDealerSearchField();
  }
})();
