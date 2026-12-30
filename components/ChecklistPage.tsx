import Link from 'next/link';
import { checklistBlocks, readChecklist } from '../lib/checklist-render.mjs';
import { ChecklistItem } from './ChecklistItem';
import { ChecklistSections } from './ChecklistSections';

type Block = { type: string; text: string };

function sectionsOf(blocks: Block[]) {
  const intro: Block[] = [];
  const sections: { heading: string; blocks: Block[] }[] = [];
  let current: { heading: string; blocks: Block[] } | null = null;
  for (const block of blocks) {
    if (block.type === 'h1') {
      intro.push(block);
      continue;
    }
    if (block.type === 'h2') {
      current = { heading: block.text, blocks: [] };
      sections.push(current);
      continue;
    }
    if (current) current.blocks.push(block);
    else intro.push(block);
  }
  return { intro, sections };
}

export function ChecklistPage({
  file,
  kicker,
  photo,
  photoAlt,
  close,
}: {
  file: string;
  kicker: string;
  photo?: string;
  photoAlt?: string;
  close?: { primaryHref: string; primaryLabel: string; secondaryHref: string; secondaryLabel: string };
}) {
  const blocks = checklistBlocks(readChecklist(file)) as Block[];
  const { intro, sections } = sectionsOf(blocks);
  return (
    <main className={file.includes('buyer') ? 'checklist-page buyer-checklist-page' : 'checklist-page seller-prep-page'}>
      {photo ? (
        <section className="wave4-hero">
          <img className="wave4-hero-photo" src={photo} alt={photoAlt || ''} />
          <div className="wave4-hero-grad" />
          <div className="wave4-hero-copy">
            <p className="hc-kicker">{kicker}</p>
            {intro.map((block, index) => {
              if (block.type === 'h1') return <h1 key={index}>{block.text}</h1>;
              return null;
            })}
          </div>
        </section>
      ) : null}
      <div className="page">
      {!photo ? <p className="eyebrow">{kicker}</p> : null}
      {intro.map((block, index) => {
        if (block.type === 'h1') return photo ? null : <h1 key={index}>{block.text}</h1>;
        if (block.type === 'item') return <ChecklistItem text={block.text} key={index} />;
        return <p key={index}>{block.text}</p>;
      })}
      <ChecklistSections sections={sections} />
      {close ? (
        <p className="checklist-close">
          <Link className="button" href={close.primaryHref}>{close.primaryLabel}</Link>
          {' '}
          <Link className="button secondary" href={close.secondaryHref}>{close.secondaryLabel}</Link>
        </p>
      ) : null}
      <p><a href="tel:+15194739992">Call 519-473-9992</a></p>
      </div>
    </main>
  );
}
