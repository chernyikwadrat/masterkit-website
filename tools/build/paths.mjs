import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
export const manifest = JSON.parse(fs.readFileSync(path.join(projectRoot, 'config/site-manifest.json'), 'utf8'));
export const sourcePath = url => path.join(projectRoot, manifest.files[manifest.redirects?.[url] ?? url]?.source ?? `public/${url}`);
export const sourceExists = url => fs.existsSync(sourcePath(url));
export const sourceRead = url => fs.readFileSync(sourcePath(url), 'utf8');

export function listFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symbolic link in build input: ${file}`);
    return entry.isDirectory() ? listFiles(file) : [file];
  });
}
