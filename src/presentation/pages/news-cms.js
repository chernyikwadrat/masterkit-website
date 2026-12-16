import { escapeHtml } from '../components/html-escape.js';

const categoryLabels = {
  promotions: 'Акции',
  product: 'Продукция',
  guides: 'Советы',
  company: 'О компании',
  partners: 'Партнёрам',
};
const statusLabels = { published: 'Опубликовано', draft: 'Черновик', archived: 'В архиве' };

function formatDate(value) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(
      /[а-яё]/g,
      (char) =>
        ({
          а: 'a',
          б: 'b',
          в: 'v',
          г: 'g',
          д: 'd',
          е: 'e',
          ё: 'e',
          ж: 'zh',
          з: 'z',
          и: 'i',
          й: 'y',
          к: 'k',
          л: 'l',
          м: 'm',
          н: 'n',
          о: 'o',
          п: 'p',
          р: 'r',
          с: 's',
          т: 't',
          у: 'u',
          ф: 'f',
          х: 'h',
          ц: 'c',
          ч: 'ch',
          ш: 'sh',
          щ: 'sh',
          ъ: '',
          ы: 'y',
          ь: '',
          э: 'e',
          ю: 'yu',
          я: 'ya',
        })[char] ?? char
    )
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
}

export function mountNewsCms(repository) {
  const list = document.querySelector('[data-cms-list]');
  const dialog = document.querySelector('[data-cms-dialog]');
  const form = document.querySelector('[data-cms-form]');
  if (!list || !dialog || !form) return;

  let stories = [];
  let view = 'all';
  let query = '';
  let editingId = null;
  const previewToken =
    sessionStorage.getItem('masterkit.news.preview-token') ??
    crypto.randomUUID?.() ??
    `${Date.now()}-${Math.random()}`;
  sessionStorage.setItem('masterkit.news.preview-token', previewToken);

  const status = (message) => {
    document.querySelector('[data-cms-status]').textContent = message;
  };
  const filteredStories = () =>
    stories.filter(
      (story) =>
        (view === 'all' || story.status === view) && story.title.toLowerCase().includes(query.toLowerCase())
    );

  function render() {
    const visible = filteredStories();
    document.querySelector('[data-cms-count]').textContent = stories.length;
    for (const key of ['all', 'published', 'draft', 'archived']) {
      const target = document.querySelector(`[data-cms-stat="${key}"]`);
      if (target)
        target.textContent =
          key === 'all' ? stories.length : stories.filter((story) => story.status === key).length;
    }
    list.innerHTML = visible.length
      ? visible
          .map(
            (story) => `
      <article class="news-cms-row">
        <div class="news-cms-row-main"><button class="news-cms-row-title heading-3" type="button" data-cms-edit="${escapeHtml(story.id)}">${escapeHtml(story.title)}</button><div class="news-cms-row-meta label"><span>${escapeHtml(categoryLabels[story.category] ?? story.category)}</span><span>·</span><span>${escapeHtml(story.id)}</span></div></div>
        <time class="news-cms-row-date label" datetime="${escapeHtml(story.date)}">${formatDate(story.date)}</time>
        <span class="news-cms-row-status label ${story.status === 'published' ? 'is-published' : ''}">${statusLabels[story.status] ?? story.status}</span>
        <div class="news-cms-row-actions"><a class="news-cms-row-preview label" href="masterkit-news-article.html?id=${encodeURIComponent(story.id)}&preview=1&token=${encodeURIComponent(previewToken)}" target="_blank" rel="noreferrer">Предпросмотр</a><button class="news-cms-row-edit label" type="button" data-cms-edit="${escapeHtml(story.id)}">Изменить</button></div>
      </article>`
          )
          .join('')
      : '<p class="news-cms-empty body">Публикаций не найдено.</p>';
  }

  function openEditor(story = null) {
    editingId = story?.id ?? null;
    document.querySelector('[data-cms-form-title]').textContent = story
      ? 'Редактировать публикацию'
      : 'Новая публикация';
    document.querySelector('[data-cms-delete]').hidden = !story;
    form.elements.id.disabled = Boolean(story);
    for (const field of form.elements) {
      if (!field.name) continue;
      const value = story?.[field.name];
      const defaultValue =
        field.name === 'date'
          ? new Date().toISOString().slice(0, 10)
          : field.name === 'status'
            ? 'draft'
            : field.name === 'category'
              ? 'company'
              : field.name === 'layout'
                ? 'standard'
                : '';
      field.value = Array.isArray(value)
        ? value.join(field.name === 'bodyParagraphs' ? '\n\n' : '\n')
        : (value ?? defaultValue);
      if (field.type === 'checkbox') field.checked = value === true;
    }
    dialog.showModal();
    form.elements.title.focus();
  }

  form.elements.title.addEventListener('input', (event) => {
    if (!editingId && !form.elements.id.value) form.elements.id.value = slugify(event.target.value);
  });
  document.querySelector('[data-cms-new]').addEventListener('click', () => openEditor());
  document.querySelector('[data-cms-close]').addEventListener('click', () => dialog.close());
  document.querySelector('[data-cms-delete]').addEventListener('click', async () => {
    if (!editingId || !window.confirm('Удалить публикацию без возможности восстановления?')) return;
    try {
      await repository.remove(editingId);
      dialog.close();
      await load();
      status('Публикация удалена');
    } catch (error) {
      console.error('MasterKit news delete failed', error);
      status('Не удалось удалить публикацию. Попробуйте ещё раз.');
    }
  });
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cms-edit]');
    if (button) openEditor(stories.find((story) => story.id === button.dataset.cmsEdit));
  });
  document.querySelectorAll('[data-cms-view]').forEach((button) =>
    button.addEventListener('click', () => {
      view = button.dataset.cmsView;
      document
        .querySelectorAll('[data-cms-view]')
        .forEach((item) => item.classList.toggle('is-active', item === button));
      render();
    })
  );
  document.querySelector('[data-cms-search]').addEventListener('input', (event) => {
    query = event.target.value;
    render();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(form));
      data.id = editingId ?? data.id;
      data.featuredOnHome = form.elements.featuredOnHome.checked;
      data.bodyParagraphs = data.bodyParagraphs
        .split(/\n\s*\n/)
        .map((item) => item.trim())
        .filter(Boolean);
      data.listItems = data.listItems
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean);
      const previous = stories.find((story) => story.id === editingId);
      await repository.save({ ...previous, ...data });
      dialog.close();
      await load();
      status('Сохранено');
    } catch (error) {
      console.error('MasterKit news save failed', error);
      status(
        error?.issues?.join(' · ') ?? 'Не удалось сохранить публикацию. Проверьте поля и попробуйте снова.'
      );
    }
  });
  document.querySelector('[data-cms-export]').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(stories, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'masterkit-news.json';
    link.click();
    URL.revokeObjectURL(link.href);
  });
  document.querySelector('[data-cms-import]').addEventListener('change', async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      if (!Array.isArray(imported)) throw new Error('invalid');
      await repository.replaceAll(imported);
      await load();
      status(`Импортировано: ${imported.length}`);
    } catch {
      status('Не удалось импортировать JSON');
    }
    event.target.value = '';
  });
  window.addEventListener('masterkit:news-updated', load);

  async function load() {
    stories = (await repository.listAll()).sort((a, b) => b.date.localeCompare(a.date));
    render();
  }
  load().catch((error) => {
    console.error(error);
    status('Не удалось загрузить публикации');
  });
}
