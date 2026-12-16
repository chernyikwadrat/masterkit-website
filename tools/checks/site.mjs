import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { projectRoot, manifest, listFiles } from '../build/paths.mjs';

const failures = [];
const output = path.join(projectRoot, 'dist');
if (!fs.existsSync(path.join(output, '.masterkit-build'))) throw new Error('Run npm run build first.');
const external = value => /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value);
const checkReference = (file, value) => {
  if (!value || external(value)) return;
  let clean = value.split(/[?#]/)[0];
  clean = manifest.redirects?.[clean.replace(/^\//, '')] ?? clean;
  const target = clean.startsWith('/') ? path.join(output, clean) : path.resolve(path.dirname(file), clean);
  if (!target.startsWith(output + path.sep) || !fs.existsSync(target)) failures.push(`${path.relative(output, file)}: missing ${value}`);
};

for (const file of listFiles(path.join(projectRoot, 'src')).filter(file => file.endsWith('.js'))) {
  const syntax = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (syntax.status !== 0) failures.push(syntax.stderr);
  const source = fs.readFileSync(file, 'utf8');
  if (file.includes('/domain/') && /(?:from\s*|import\s*\()['"][^'"]*(?:infrastructure|presentation|bootstrap|config)/.test(source)) {
    failures.push(`Domain dependency violation: ${file}`);
  }
  if (file.includes('/application/') && /(?:from\s*|import\s*\()['"][^'"]*(?:infrastructure|presentation|bootstrap)/.test(source)) {
    failures.push(`Application dependency violation: ${file}`);
  }
}

for (const file of listFiles(output)) {
  const relative = path.relative(output, file);
  if (/(?:^|\/)(?:tools|tests|docs|node_modules|\.git)(?:\/|$)|\.py$|\.env(?:\.|$)/.test(relative)) failures.push(`Private/development input published: ${relative}`);
  if (/\.(html|css|js)$/.test(file)) {
    const source = fs.readFileSync(file, 'utf8');
    if (/https?:\/\/(?:127\.0\.0\.1|localhost):8766/.test(source)) failures.push(`Local proxy dependency published: ${relative}`);
    if (source.includes('mk-dev-toggle') || source.includes('mk-grid-dev-panel')) failures.push(`Development editor published: ${relative}`);
    if (file.endsWith('.html')) {
      const markup = source.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
      for (const match of markup.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) checkReference(file, match[1]);
    }
    if (file.endsWith('.css')) for (const match of source.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g)) checkReference(file, match[1]);
    if (file.endsWith('.js')) {
      for (const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\()\s*['"]([^'"]+)['"]/g)) {
        if (match[1].startsWith('.')) checkReference(file, match[1]);
      }
    }
  }
}
for (const [url, entry] of Object.entries(manifest.files)) {
  if (entry.scope === 'development' && url.endsWith('.html') && fs.existsSync(path.join(output, url))) failures.push(`Prototype published: ${url}`);
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else console.log('Site checks passed: syntax, layer boundaries, assets, modules and production output.');
