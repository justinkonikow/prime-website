'use client';

import { useEffect } from 'react';
import { ChecklistItem } from './ChecklistItem';

type Block = { type: string; text: string };

export function ChecklistSections({ sections }: { sections: { heading: string; blocks: Block[] }[] }) {
  useEffect(() => {
    const media = window.matchMedia('(min-width: 900px)');
    const sync = () => {
      document.querySelectorAll('details.checklist-section').forEach(node => {
        (node as HTMLDetailsElement).open = media.matches;
      });
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  return (
    <div className="checklist-sections">
      {sections.map(section => (
        <details className="checklist-section" key={section.heading}>
          <summary>{section.heading}</summary>
          <div className="checklist-section-body">
            {section.blocks.map((block, index) => (
              block.type === 'item'
                ? <ChecklistItem text={block.text} key={index} />
                : <p key={index}>{block.text}</p>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
