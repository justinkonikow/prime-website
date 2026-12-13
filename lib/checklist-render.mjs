import fs from 'node:fs';
import path from 'node:path';

export function readChecklist(name) {
  return fs.readFileSync(path.join(process.cwd(), 'content', name), 'utf8');
}

export function checklistBlocks(markdown) {
  const blocks = [];
  for (const raw of String(markdown || '').split(/\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) blocks.push({ type: 'h2', text: line.slice(3) });
    else if (line.startsWith('# ')) blocks.push({ type: 'h1', text: line.slice(2) });
    else if (line.startsWith('- [')) blocks.push({ type: 'item', text: line.replace(/^- \[[ xX]\] /, '') });
    else if (line.startsWith('- ')) blocks.push({ type: 'item', text: line.slice(2) });
    else blocks.push({ type: 'p', text: line.replace(/^\*|\*$/g, '').replace(/\*(.*?)\*/g, '$1') });
  }
  return blocks;
}

export function checklistPlain(markdown) {
  return checklistBlocks(markdown).map(block => (block.type === 'item' ? '- ' : '') + block.text).join('\n');
}
