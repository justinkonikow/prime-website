import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let specs;

function specHeadings() {
  if (specs) return specs;
  specs = new Map();
  const text = fs.readFileSync(path.join(root, 'content/seo/p1-onpage-specs.csv'), 'utf8');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(cell); cell = ''; }
    else if (char === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (char !== '\r') cell += char;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  const [header, ...body] = rows.filter(item => item.some(value => value !== ''));
  const urlIndex = header.indexOf('url');
  const h1Index = header.indexOf('h1');
  for (const item of body) {
    const raw = item[urlIndex] || '';
    const h1 = item[h1Index] || '';
    if (!raw || !h1) continue;
    const url = raw.endsWith('/') ? raw : raw + '/';
    specs.set(url, h1);
  }
  return specs;
}

export function visibleHeading(page) {
  if (!page) return '';
  const url = String(page.path || '');
  const path = url.endsWith('/') ? url : url + '/';
  const specified = specHeadings().get(path);
  if (specified) return specified;
  const main = String(page.title || '').split('|')[0].trim();
  return main || page.h1 || '';
}
