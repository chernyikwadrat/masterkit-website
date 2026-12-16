import fs from 'node:fs';
import path from 'node:path';
import { projectRoot, manifest, sourceRead, sourceExists } from '../build/paths.mjs';

const root = projectRoot;
const args = new Set(process.argv.slice(2));
const strict = !args.has('--report-only');
const errors = [];
const warnings = [];
const read = sourceRead;
const exists = sourceExists;
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isExternal = value => /^(?:[a-z]+:|\/\/|#|data:|mailto:|tel:|javascript:)/i.test(value);
const localPath = value => value.split(/[?#]/, 1)[0];
const issue = (collection, message) => collection.push(message);

// Backups are intentionally excluded from the adoption gate.
const pageFiles = Object.keys(manifest.files)
  .filter(file => file.endsWith('.html'))
  .filter(file => !/\.backup(?:-[\w-]+)?\.html$/i.test(file));
const htmlFiles = pageFiles;
const htmlSource = htmlFiles.map(read).join('\n');
const activeHtmlSource = pageFiles.map(read).join('\n');
const activeMarkupSource = activeHtmlSource.replace(/<script\b[\s\S]*?<\/script>/gi, '');

const tokenSource = read('masterkit-tokens.css');
const tokenNames = new Set([...tokenSource.matchAll(/(--mk-[a-z0-9-]+)\s*:/gi)].map(match => match[1]));
const cssFiles = Object.keys(manifest.files).filter(file => file.endsWith('.css'));
const strictStyleFiles = [
  'masterkit-components.css',
  'masterkit-home.css',
  'masterkit-home-system.css',
  'masterkit-responsive.css',
  'catalog-search.css',
  'masterkit-warranty.css',
  'masterkit-system.css',
].filter(exists);
const styleSources = new Map(strictStyleFiles.map(file => [file, read(file)]));
const allCssSource = cssFiles.map(read).join('\n');

function checkLocalReferences() {
  for (const file of htmlFiles) {
    const source = read(file);
    for (const match of source.matchAll(/\b(?:href|src)=['"]([^'"]+)['"]/g)) {
      const reference = match[1];
      if (isExternal(reference)) continue;
      const target = localPath(reference);
      const resolved = target && path.relative(root, path.resolve(root, path.dirname(file), target));
      if (resolved && !exists(resolved)) issue(errors, `${file}: локальная ссылка не найдена — ${reference}`);
    }
  }
}

function checkSharedSearchContract() {
  const sharedSearchClasses = [
    'mk-catalog-search__field',
    'search-line',
    'search-large-icon',
    'search-input-wrap',
    'search-input-suggestion-layer',
    'search-input-placeholder',
    'search-input-ghost',
    'search-input',
  ];

  for (const file of ['catalog-search.html', 'catalog-groups.third.html', 'masterkit-parts-catalog.html']) {
    const source = read(file);
    for (const [size, purpose] of [['l', 'catalog'], ['m', 'vehicle']]) {
      const label = `${file}: общий поиск ${size.toUpperCase()}`;
      const marker = new RegExp(`\\bdata-mk-search-size=['"]${size}['"]`);
      const field = [...source.matchAll(/<div\b[^>]*>/g)].find(match => marker.test(match[0]));
      if (!field || !new RegExp(`\\bdata-mk-search=['"]${purpose}['"]`).test(field[0])) {
        issue(errors, `${label}: не найден контейнер поиска ${purpose}`);
        continue;
      }
      const divTag = /<\/?div\b[^>]*>/g;
      divTag.lastIndex = field.index + field[0].length;
      let depth = 1;
      let tag;
      while (depth > 0 && (tag = divTag.exec(source))) depth += tag[0].startsWith('</') ? -1 : 1;
      const markup = depth === 0 ? source.slice(field.index, tag.index) : '';
      const classes = new Set([...markup.matchAll(/\bclass=['"]([^'"]+)['"]/g)].flatMap(match => match[1].split(/\s+/)));
      for (const className of sharedSearchClasses) {
        if (!classes.has(className)) issue(errors, `${label}: отсутствует общий класс .${className}`);
      }
      const input = markup.match(/<input\b[^>]*\btype=['"]search['"][^>]*>/)?.[0] ?? '';
      const inputClasses = input.match(/\bclass=['"]([^'"]+)['"]/)?.[1].split(/\s+/) ?? [];
      if (!inputClasses.includes('search-input')) {
        issue(errors, `${label}: не найден input[type=search] с классом .search-input`);
      }
    }
  }

  const vehicleSuggestionViews = fs.readFileSync(
    path.join(root, 'src/presentation/components/vehicle-suggestion-views.js'), 'utf8'
  );
  if (!vehicleSuggestionViews.includes('search-suggestions-note machine-suggestion-label')) {
    issue(errors, 'Подсказки марок/моделей не используют общий стиль .search-suggestions-note');
  }

  // Every search input must use the same DOM contract. This catches page-local
  // lookalikes before they drift in typography, focus behavior or suggestions.
  for (const file of pageFiles) {
    const source = read(file);
    for (const match of source.matchAll(/<input\b[^>]*type=['"]search['"][^>]*>/gi)) {
      const before = source.slice(Math.max(0, match.index - 900), match.index);
      if (!/data-mk-search=['"][^'"]+['"]/.test(before) || !/class=['"][^'"]*search-input[^'"]*['"]/.test(match[0])) {
        issue(errors, `${file}: input[type=search] не использует канонический .search-line/.search-input компонент`);
      }
    }
  }
}

function checkComponentBindings() {
  const componentClasses = new Set();
  const structuralClasses = new Set(['compat-summary-models', 'compat-data']);
  for (const match of activeMarkupSource.matchAll(/class\s*=\s*['"]([^'"]+)['"]/g)) {
    for (const className of match[1].split(/\s+/).filter(Boolean)) {
      if (/^(?:mk|search|machine|compat)-/.test(className) && /^[A-Za-z][\w-]*$/.test(className)) componentClasses.add(className);
    }
  }
  for (const className of componentClasses) {
    if (structuralClasses.has(className)) continue;
    const selector = new RegExp(`\\.${escapeRegExp(className)}(?:[\\s:{.,>#]|$)`);
    if (!selector.test(allCssSource)) issue(errors, `Компонентный класс .${className} не привязан к стилям проекта`);
  }

  const deprecatedTagUses = [...activeMarkupSource.matchAll(/class=['"]([^'"]*)['"]/g)].filter(match => match[1].split(/\s+/).includes('tag'));
  for (const match of deprecatedTagUses) {
    if (!match[1].split(/\s+/).some(className => className === 'mk-tag' || className === 'search-mode-tag')) {
      issue(errors, 'Найден legacy-класс .tag без канонического .mk-tag/search-mode-tag компонента');
    }
  }

  const ctaPatterns = [
    /class=['"][^'"]*\bhome-(?:button|catalog-link|club-link)\b[^'"]*['"]/g,
    /class=['"][^'"]*\bdealer-banner\b[^'"]*['"]/g,
  ];
  for (const pattern of ctaPatterns) {
    for (const match of activeMarkupSource.matchAll(pattern)) {
      if (!/\bmk-button\b/.test(match[0])) issue(errors, `CTA-компонент ${match[0]} не использует .mk-button`);
    }
  }
}

function checkTokenCoverage() {
  const visualProperties = new Set([
    'color', 'background', 'background-color', 'border', 'border-color', 'border-radius',
    'box-shadow', 'font', 'font-family', 'font-size', 'font-weight', 'line-height',
    'letter-spacing', 'margin', 'margin-block', 'margin-block-end', 'margin-block-start',
    'margin-inline', 'margin-inline-end', 'margin-inline-start', 'padding', 'padding-block',
    'padding-inline', 'gap', 'column-gap', 'row-gap', 'width', 'min-width', 'max-width',
    'height', 'min-height', 'max-height', 'inset', 'top', 'right', 'bottom', 'left',
  ]);
  const hardcodedPattern = /(?:#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|\b(?:white|black|red|gray|grey)\b|(?:^|[^\w])(?:-?\d+(?:\.\d+)?)(?:px|rem|em|vh|vw|%)\b)/i;
  let visualDeclarations = 0;
  let tokenizedDeclarations = 0;
  const hardcoded = [];
  const coverageByFile = [];
  const typographyProperties = new Set(['font', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing']);
  let typographyDeclarations = 0;
  let typographyTokenized = 0;
  const hardcodedTypography = [];

  for (const [file, source] of styleSources) {
    let fileVisualDeclarations = 0;
    let fileTokenizedDeclarations = 0;
    for (const block of source.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = block[1].trim().replace(/\s+/g, ' ');
      if (selector.startsWith('@') || selector.includes('@font-face')) continue;
      for (const declaration of block[2].split(';')) {
        const separator = declaration.indexOf(':');
        if (separator < 0) continue;
        const property = declaration.slice(0, separator).trim().toLowerCase();
        const value = declaration.slice(separator + 1).trim();
        if (!visualProperties.has(property) || !value) continue;
        visualDeclarations += 1;
        fileVisualDeclarations += 1;
        const usesProjectToken = /var\(\s*--mk-[a-z0-9-]+/i.test(value);
        if (usesProjectToken) {
          tokenizedDeclarations += 1;
          fileTokenizedDeclarations += 1;
        }
        if (!usesProjectToken && hardcodedPattern.test(value)) {
          hardcoded.push(`${file}: ${selector} { ${property}: ${value} }`);
        }
        if (typographyProperties.has(property)) {
          typographyDeclarations += 1;
          const isIntentionalZero = value === '0';
          const isInherited = /^(?:inherit|initial|unset)$/i.test(value);
          if (usesProjectToken || isIntentionalZero || isInherited) typographyTokenized += 1;
          else if (hardcodedPattern.test(value)) hardcodedTypography.push(`${file}: ${selector} { ${property}: ${value} }`);
        }
      }
    }
    coverageByFile.push(`${file} ${fileVisualDeclarations ? Math.round((fileTokenizedDeclarations / fileVisualDeclarations) * 100) : 100}% (${fileTokenizedDeclarations}/${fileVisualDeclarations})`);
  }

  const coverage = visualDeclarations ? Math.round((tokenizedDeclarations / visualDeclarations) * 100) : 100;
  const typographyCoverage = typographyDeclarations ? Math.round((typographyTokenized / typographyDeclarations) * 100) : 100;
  console.log(`- покрытие визуальных CSS-значений токенами: ${coverage}% (${tokenizedDeclarations}/${visualDeclarations})`);
  console.log(`- покрытие типографики токенами: ${typographyCoverage}% (${typographyTokenized}/${typographyDeclarations})`);
  coverageByFile.forEach(item => console.log(`  · ${item}`));
  if (coverage < 90) issue(errors, `Покрытие визуальных CSS-значений токенами ниже 90%: ${coverage}%`);
  if (hardcoded.length) {
    const sample = hardcoded.slice(0, 18);
    issue(errors, `Найдены hardcoded visual values: ${hardcoded.length}; примеры: ${sample.join(' | ')}`);
  }
  if (hardcodedTypography.length) {
    issue(errors, `Найдены hardcoded typography values: ${hardcodedTypography.length}; примеры: ${hardcodedTypography.slice(0, 12).join(' | ')}`);
  }

  for (const match of activeMarkupSource.matchAll(/<(?!col\b)[^>]*\bstyle\s*=\s*['"][^'"]+['"][^>]*>/gi)) {
    issue(errors, `Inline style запрещён в UI-разметке: ${match[0]}`);
  }
  for (const file of pageFiles) {
    const source = read(file);
    if (/<style\b/i.test(source)) issue(warnings, `${file}: inline <style> блок требует выноса в токены/компонентный CSS`);
  }
  for (const [file, source] of styleSources) {
    if (/!important/i.test(source)) issue(errors, `${file}: найден !important — исправить каскад, а не усиливать селектор`);
    const localTokens = new Set([...source.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map(match => match[1]));
    const references = new Set([...source.matchAll(/var\(\s*(--[a-z0-9-]+)/gi)].map(match => match[1]));
    for (const token of references) {
      if (!token.startsWith('--mk-') && !localTokens.has(token)) issue(errors, `${file}: используется неразрешённый токен ${token}`);
      else if (!token.startsWith('--mk-')) issue(warnings, `${file}: локальный токен ${token}; если это общий контракт, перенесите его в masterkit-tokens.css`);
      else if (!tokenNames.has(token)) issue(errors, `${file}: токен ${token} не объявлен в masterkit-tokens.css`);
    }
  }
}

function checkCanonicalContracts() {
  const components = read('masterkit-components.css');
  const contracts = [
    ['.mk-button', ['--mk-font-body', '--mk-type-body-size', '--mk-type-body-line', '--mk-button-height']],
    ['.mk-tag', ['--mk-font-body', '--mk-type-body-sm-size', '--mk-type-body-line', '--mk-radius-pill']],
    ['.mk-search-field', ['--mk-control-height', '--mk-border-thin']],
    ['.mk-search-field__input', ['--mk-font-body', '--mk-type-body-size', '--mk-type-body-line']],
    ['.search-mode-tag', ['--mk-font-body', '--mk-type-body-sm-size', '--mk-radius-pill']],
  ];
  for (const [selector, requiredTokens] of contracts) {
    const selectorPattern = new RegExp(`${escapeRegExp(selector)}[^\\{]*\\{([^}]*)\\}`, 's');
    const match = components.match(selectorPattern);
    if (!match) {
      issue(errors, `Канонический компонент ${selector} не найден в masterkit-components.css`);
      continue;
    }
    for (const token of requiredTokens) {
      if (!match[1].includes(`var(${token})`)) issue(errors, `${selector}: отсутствует обязательный токен var(${token})`);
    }
  }

  const typography = read('masterkit-typography.css');
  for (const [selector, typographyClass, tokens] of [
    ['.home-club-status-trigger', '.label', ['--mk-type-label-size', '--mk-type-label-line']],
    ['.home-club-kicker', '.body', ['--mk-type-body-size', '--mk-type-body-line']],
  ]) {
    const matches = [...typography.matchAll(new RegExp(`${escapeRegExp(typographyClass)}[^\\{]*\\{([^}]*)\\}`, 'gs'))];
    if (!matches.some(match => tokens.every(token => match[1].includes(`var(${token})`)))) {
      issue(errors, `${selector}: не привязан к каноническому классу ${typographyClass}`);
    }
  }
}

checkLocalReferences();
checkSharedSearchContract();
checkComponentBindings();
checkTokenCoverage();
checkCanonicalContracts();

if (warnings.length) {
  console.log(`- предупреждения: ${warnings.length}`);
  warnings.slice(0, 12).forEach(item => console.log(`  ⚠ ${item}`));
}

if (errors.length && strict) {
  console.error('MasterKit consistency check: FAIL');
  errors.forEach(error => console.error(`- ${error}`));
  process.exitCode = 1;
} else {
  console.log(`MasterKit consistency check: ${errors.length ? 'REPORT' : 'PASS'}`);
  console.log(`- проверены локальные ссылки: ${htmlFiles.join(', ')}`);
  console.log('- проверен канонический поиск L/M и его использование на страницах');
  console.log('- проверена привязка компонентных классов и CTA к mk-компонентам');
  console.log('- проверены токены, inline-стили, !important и обязательные контракты');
  if (errors.length) {
    console.log(`- нарушений: ${errors.length} (запуск с --report-only не меняет exit code)`);
    errors.forEach(error => console.log(`  ✕ ${error}`));
  }
}
