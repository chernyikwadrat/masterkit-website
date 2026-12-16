import { catalogCardId, catalogCardKey } from '../../../domain/rules/catalog-card-id.js';

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[char]
  );

export async function mountCatalogCms(repository) {
  const list = document.querySelector('[data-catalog-cms-list]');
  const dialog = document.querySelector('[data-catalog-cms-dialog]');
  const form = document.querySelector('[data-catalog-cms-form]');
  const status = document.querySelector('[data-catalog-cms-status]');
  let sections = [];
  let editingId = null;

  const setStatus = (message) => {
    status.textContent = message;
  };
  const persistSections = async (next) => {
    try {
      sections = await repository.save(next);
      return true;
    } catch (error) {
      setStatus(`Не удалось сохранить каталог: ${error.message}`);
      return false;
    }
  };
  try {
    sections = await repository.list();
  } catch {
    setStatus(
      'Не удалось прочитать сохранённый каталог. Можно импортировать резервный JSON или восстановить демоданные.'
    );
  }
  const render = () => {
    document.querySelector('[data-catalog-cms-count]').textContent = sections.length;
    list.innerHTML = sections
      .map(
        (section, index) => `<article class="news-cms-row">
      <div class="news-cms-row-main"><button class="news-cms-row-title heading-3" type="button" data-catalog-cms-edit="${escapeHtml(section.id)}">${escapeHtml(section.title)}</button><div class="news-cms-row-meta label"><span>${escapeHtml(section.id)}</span><span>·</span><span>${section.cards.filter(([, type]) => type !== 'space').length} карточек</span></div></div>
      <span class="news-cms-row-status label ${section.visible !== false ? 'is-published' : ''}">${section.visible !== false ? 'Показывается' : 'Скрыт'}</span>
      <div class="news-cms-row-actions"><button class="news-cms-row-edit label" type="button" data-catalog-cms-up="${escapeHtml(section.id)}" ${index === 0 ? 'disabled' : ''}>Выше</button><button class="news-cms-row-edit label" type="button" data-catalog-cms-down="${escapeHtml(section.id)}" ${index === sections.length - 1 ? 'disabled' : ''}>Ниже</button><button class="news-cms-row-edit label" type="button" data-catalog-cms-edit="${escapeHtml(section.id)}">Изменить</button></div>
    </article>`
      )
      .join('');
  };
  const openEditor = (section) => {
    editingId = section.id;
    form.elements.title.value = section.title;
    form.elements.visible.checked = section.visible !== false;
    form.elements.card.innerHTML = `${section.cards
      .filter(([, type]) => type !== 'space')
      .map((card) => `<option value="${escapeHtml(catalogCardKey(card))}">${escapeHtml(card[0])}</option>`)
      .join('')}<option value="__new__">+ Добавить карточку</option>`;
    form.elements.card.value = form.elements.card.options[0]?.value || '';
    syncCardFields();
    document.querySelector('[data-catalog-cms-form-title]').textContent = `Раздел: ${section.title}`;
    dialog.showModal();
  };
  const syncCardFields = () => {
    const section = sections.find((item) => item.id === editingId);
    if (form.elements.card.value === '__new__') {
      form.elements.cardName.value = '';
      form.elements.cardType.value = 'vertical';
      form.elements.image.value = '';
      form.elements.description.value = '';
      return;
    }
    const meta = section?.cardMeta?.[form.elements.card.value] || {};
    const sourceCard = section?.cards.find((card) => catalogCardKey(card) === form.elements.card.value);
    const source = sourceCard?.[0] || '';
    form.elements.cardName.value = meta.name || source;
    form.elements.cardType.value = sourceCard?.[1] || 'vertical';
    form.elements.image.value = meta.image || '';
    form.elements.description.value = meta.description || '';
  };
  const move = async (id, direction) => {
    const index = sections.findIndex((section) => section.id === id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= sections.length) return;
    const reordered = sections.slice();
    [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
    if (!(await persistSections(reordered))) return;
    render();
    setStatus('Порядок разделов сохранён в браузере.');
  };

  render();
  list.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-catalog-cms-edit]');
    if (edit) openEditor(sections.find((section) => section.id === edit.dataset.catalogCmsEdit));
    const up = event.target.closest('[data-catalog-cms-up]');
    if (up) move(up.dataset.catalogCmsUp, -1);
    const down = event.target.closest('[data-catalog-cms-down]');
    if (down) move(down.dataset.catalogCmsDown, 1);
  });
  document.querySelector('[data-catalog-cms-close]').addEventListener('click', () => dialog.close());
  form.elements.card.addEventListener('change', syncCardFields);
  document.querySelector('[data-catalog-cms-delete-card]').addEventListener('click', async () => {
    const next = structuredClone(sections);
    const section = next.find((item) => item.id === editingId);
    const cardId = form.elements.card.value;
    if (!section || cardId === '__new__' || !window.confirm('Удалить эту карточку из раздела?')) return;
    section.cards = section.cards.filter((card) => catalogCardKey(card) !== cardId);
    if (section.cardMeta) delete section.cardMeta[cardId];
    if (!(await persistSections(next))) return;
    dialog.close();
    render();
    setStatus('Карточка удалена. Обновите страницу каталога для проверки.');
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const next = structuredClone(sections);
    const section = next.find((item) => item.id === editingId);
    if (!section) return;
    section.title = form.elements.title.value.trim();
    section.visible = form.elements.visible.checked;
    const name = form.elements.cardName.value.trim();
    if (!name) return;
    section.cardMeta ||= {};
    if (form.elements.card.value === '__new__') {
      const baseId = catalogCardId(name);
      const usedIds = new Set(section.cards.map((card) => catalogCardKey(card)));
      let cardId = baseId;
      let suffix = 2;
      while (usedIds.has(cardId)) cardId = `${baseId}-${suffix++}`;
      section.cards.push([name, form.elements.cardType.value, cardId]);
      section.cardMeta[cardId] = {
        name,
        image: form.elements.image.value.trim(),
        description: form.elements.description.value.trim(),
      };
    } else {
      section.cardMeta[form.elements.card.value] = {
        name,
        image: form.elements.image.value.trim(),
        description: form.elements.description.value.trim(),
      };
    }
    if (!(await persistSections(next))) return;
    dialog.close();
    render();
    setStatus('Изменения сохранены. Обновите страницу каталога для проверки.');
  });
  document.querySelector('[data-catalog-cms-reset]').addEventListener('click', async () => {
    sections = await repository.reset();
    render();
    setStatus('Моковые данные восстановлены.');
  });
  document.querySelector('[data-catalog-cms-export]').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(sections, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'masterkit-catalog-content.json';
    link.click();
    URL.revokeObjectURL(link.href);
  });
  document.querySelector('[data-catalog-cms-import]').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      sections = await repository.save(JSON.parse(await file.text()));
      render();
      setStatus('JSON импортирован и сохранён.');
    } catch (error) {
      setStatus(`Импорт не выполнен: ${error.message}`);
    }
    event.target.value = '';
  });
}
