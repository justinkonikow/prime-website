import { checklistBlocks, readChecklist } from '../lib/checklist-render.mjs';

export function ChecklistPage({ file, kicker }: { file: string; kicker: string }) {
  const blocks = checklistBlocks(readChecklist(file));
  return (
    <main className="page narrow checklist-page">
      <p className="eyebrow">{kicker}</p>
      {blocks.map((block, index) => {
        if (block.type === 'h1') return <h1 key={index}>{block.text}</h1>;
        if (block.type === 'h2') return <h2 key={index}>{block.text}</h2>;
        if (block.type === 'item') return <p className="check-item" key={index}>{block.text}</p>;
        return <p key={index}>{block.text}</p>;
      })}
      <p><a href="tel:+15194739992">Call 519-473-9992</a></p>
    </main>
  );
}
