import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const strict = !args.has('--report-only');
const errors = [];
const warnings = [];
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const exists = file => fs.existsSync(path.join(root, file));
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isExternal = value => /^(?:[a-z]+:|\/\/|#|data:|mailto:|tel:|javascript:)/i.test(value);
const localPath = value => value.split(/[?#]/, 1)[0];
const issue = (collection, message) => collection.push(message);

// Backups and exploratory catalog exports are intentionally excluded from the
// adoption gate. Active product pages and the canonical catalog search are the
// source of truth for shared UI.
const pageFiles = fs.readdirSync(root)
  .filter(file => file.endsWith('.html'))
  .filter(file => !/\.backup(?:-[\w-]+)?\.html$/i.test(file))
  .filter(file => !file.startsWith('catalog-groups.'))
  .filter(file => file !== 'masterkit-parts-catalog.html');
const htmlFiles = pageFiles;
const htmlSource = htmlFiles.map(read).join('\n');
const activeHtmlSource = pageFiles.map(read).join('\n');
const activeMarkupSource = activeHtmlSource.replace(/<script\b[\s\S]*?<\/script>/gi, '');

const tokenSource = read('masterkit-tokens.css');
const tokenNames = new Set([...tokenSource.matchAll(/(--mk-[a-z0-9-]+)\s*:/gi)].map(match => match[1]));
const cssFiles = fs.readdirSync(root).filter(file => file.endsWith('.css'));
const strictStyleFiles = [
  'masterkit-components.css',
  'masterkit-home.css',
  'masterkit-home-system.css',
  'masterkit-responsive.css',
  'catalog-search.css',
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
  const catalog = read('catalog-search.html');
  const sharedSearchClasses = [
    'search-line',
    'search-input-wrap',
    'search-input-suggestion-layer',
    'search-input-placeholder',
    'search-input-ghost',
    'search-input',
  ];

  for (const size of ['l', 'm']) {
    const marker = `data-mk-search-size="${size}"`;
    const scope = catalog.includes(marker) ? catalog : '';
    if (!scope) issue(errors, `Общий поиск: не найден канонический вариант ${size.toUpperCase()}`);
    for (const className of sharedSearchClasses) {
      if (!scope.includes(className)) issue(errors, `Общий поиск ${size.toUpperCase()}: отсутствует общий класс .${className}`);
    }
  }

  if (!read('catalog-search.js').includes('search-suggestions-note machine-suggestion-label')) {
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
    for (const match of source.matchAll(/var\(\s*(--[a-z0-9-]+)/gi)) {
      const token = match[1];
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
    ['.mk-tag', ['--mk-font-body', '--mk-type-body-sm-size', '--mk-type-body-sm-line', '--mk-radius-pill']],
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

  const home = read('masterkit-home-system.css');
  for (const [selector, tokens] of [
    ['.home-hero-index', ['--mk-type-body-sm-size', '--mk-type-body-sm-line']],
    ['.home-club-status-trigger', ['--mk-type-body-sm-size', '--mk-type-body-sm-line']],
    ['.home-club-kicker', ['--mk-type-body-sm-size', '--mk-type-body-sm-line']],
  ]) {
    const matches = [...home.matchAll(new RegExp(`${escapeRegExp(selector)}[^\\{]*\\{([^}]*)\\}`, 'gs'))];
    if (!matches.some(match => tokens.every(token => match[1].includes(`var(${token})`)))) {
      issue(errors, `${selector}: нет полного контракта малого текстового стиля`);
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
