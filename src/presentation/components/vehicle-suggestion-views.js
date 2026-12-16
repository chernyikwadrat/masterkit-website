export function createVehicleSuggestionViews({
  suggestions,
  input,
  model,
  machineBrands,
  machineModelsByBrand,
  getMachineBrandLabel,
  apiCatalog,
  machineSuggestionButton,
  machineSuggestionScrollMarkup,
  escapeHtml,
  renderSuggestionContent,
  updateMachineSuggestionLayout,
  renderMachineConfigurations,
  getVehicleSelection,
  selectBrand,
  isLoading,
  invalidatePendingRender,
  getCatalogSuggestionItems,
}) {
  const machineSuggestionLoader = () =>
    `<div class="search-suggestions-content"><div class="search-suggestions-loader machine-search-suggestions-loader" role="status" aria-live="polite"><span class="sr-only">Подбираем марки и модели</span><div class="machine-search-suggestions-skeleton" aria-hidden="true"><div class="machine-search-suggestions-skeleton-column"><i class="machine-search-suggestions-skeleton-label"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--wide"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--medium"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--short"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--wide"></i></div><div class="machine-search-suggestions-skeleton-column"><i class="machine-search-suggestions-skeleton-label"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--medium"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--wide"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--short"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--medium"></i></div></div></div></div>`;
  const renderMachineSuggestions = ({
    animate = false,
    preserveBrandScrollTop = null,
    animateSelectedBrand = false,
  } = {}) => {
    let { brand: selectedMachineBrand, model: selectedMachineModel } = getVehicleSelection();
    suggestions.classList.add('is-machine-suggestions');
    if (isLoading()) {
      suggestions.hidden = false;
      if (!suggestions.querySelector('.search-suggestions-loader')) {
        invalidatePendingRender();
        suggestions.innerHTML = machineSuggestionLoader();
      }
      return;
    }
    if (selectedMachineModel) {
      renderMachineConfigurations();
      return;
    }
    const query = input.value.trim().toLocaleUpperCase('ru');
    if (!selectedMachineBrand) {
      const inferredBrand = machineBrands
        .filter((brand) => query === brand || query.startsWith(`${brand} `))
        .sort((left, right) => right.length - left.length)[0];
      if (inferredBrand) {
        selectedMachineBrand = inferredBrand;
        selectBrand(inferredBrand);
      }
    }
    const brandQuery = selectedMachineBrand ? '' : query;
    const visibleBrands = machineBrands
      .filter((brand) => !brandQuery || brand.startsWith(brandQuery))
      .slice(0, 40);
    const brandsMarkup = visibleBrands
      .map((brand) =>
        machineSuggestionButton(getMachineBrandLabel(brand), 'brand', brand === selectedMachineBrand, brand)
      )
      .join('');
    if (!selectedMachineBrand) {
      suggestions.hidden = false;
      renderSuggestionContent(
        `<div class="mk-vehicle-picker machine-suggestion-layout is-brands-only"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Марка</p><div class="machine-suggestion-list">${brandsMarkup || '<p class="search-suggestion-empty">Марка не найдена</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,
        animate,
        () => updateMachineSuggestionLayout(preserveBrandScrollTop)
      );
      return;
    }
    const models = (machineModelsByBrand.get(selectedMachineBrand) || [])
      .filter((item) => {
        const modelQuery = apiCatalog
          ? query.startsWith(selectedMachineBrand)
            ? query.slice(selectedMachineBrand.length).trim()
            : query
          : query === selectedMachineBrand
            ? ''
            : query.replace(new RegExp(`^${selectedMachineBrand}\\s*`, 'i'), '').trim();
        return !modelQuery || item.label.toLocaleUpperCase('ru').startsWith(modelQuery);
      })
      .slice(0, 40);
    const modelMarkup = models.map((item) => machineSuggestionButton(item.label, 'model')).join('');
    suggestions.hidden = false;
    if (window.matchMedia('(max-width:650px)').matches) {
      renderSuggestionContent(
        `<div class="mk-vehicle-picker machine-suggestion-layout is-models-only"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Модель</p><div class="machine-suggestion-list">${modelMarkup || '<p class="search-suggestion-empty">Модель не найдена</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,
        animate,
        () => updateMachineSuggestionLayout(null, animateSelectedBrand)
      );
      return;
    }
    renderSuggestionContent(
      `<div class="mk-vehicle-picker machine-suggestion-layout has-selected-brand"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Марка</p><div class="machine-suggestion-list">${machineBrands.map((brand) => machineSuggestionButton(getMachineBrandLabel(brand), 'brand', brand === selectedMachineBrand, brand)).join('')}</div></div>${machineSuggestionScrollMarkup}</div></section><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Модель</p><div class="machine-suggestion-list">${modelMarkup || '<p class="search-suggestion-empty">Модель не найдена</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,
      animate,
      () => updateMachineSuggestionLayout(preserveBrandScrollTop, animateSelectedBrand)
    );
  };
  const renderEngineSuggestions = ({ animate = false } = {}) => {
    suggestions.classList.add('is-machine-suggestions');
    if (isLoading()) {
      suggestions.hidden = false;
      if (!suggestions.querySelector('.search-suggestions-loader')) {
        invalidatePendingRender();
        suggestions.innerHTML = machineSuggestionLoader().replace(
          'Подбираем марки и модели',
          'Подбираем коды двигателей'
        );
      }
      return;
    }
    const engineItems =
      apiCatalog && input.value.trim()
        ? getCatalogSuggestionItems()
        : model.getEngineSuggestionItems(input.value.trim());
    const codes = engineItems
      .filter((item) => item.type === 'motorCode' || item.type === 'article')
      .map((item) => String(item.value || ''))
      .filter(Boolean);
    suggestions.hidden = false;
    const codeMarkup = codes
      .map(
        (value) =>
          `<button class="machine-suggestion-option mk-vehicle-picker__option" type="button" data-suggestion-value="${escapeHtml(value)}">${escapeHtml(value)}</button>`
      )
      .join('');
    renderSuggestionContent(
      `<div class="mk-vehicle-picker machine-suggestion-layout is-engine-suggestions is-brands-only"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Код двигателя</p><div class="machine-suggestion-list">${codeMarkup || '<p class="search-suggestion-empty">Код двигателя не найден</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,
      animate,
      () => updateMachineSuggestionLayout()
    );
  };

  return { renderMachineSuggestions, renderEngineSuggestions };
}
