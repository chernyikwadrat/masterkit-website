(function () {
  var components = window.MasterKitComponents;
  if (!components) return;

  components.bindDisclosureGroup({
    rootSelector: '[data-warranty-benefits]',
    itemSelector: '.warranty-benefit',
    triggerSelector: '.warranty-benefit-trigger',
    panelSelector: '.warranty-benefit-panel',
    groupName: 'warranty-benefit'
  });

  components.bindDisclosureGroup({
    rootSelector: '[data-warranty-faq]',
    itemSelector: '.warranty-faq-item',
    triggerSelector: '.warranty-faq-trigger',
    panelSelector: '.warranty-faq-panel',
    groupName: 'warranty-faq'
  });
}());
