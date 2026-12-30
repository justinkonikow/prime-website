'use client';

import { ChecklistItem } from './ChecklistItem';

const ITEMS = [
  'Confirm the monthly payment you can carry before you book showings.',
  'Save the homes that fit, then compare the listing brokerage on each card.',
  'Ask a PRIME specialist to watch the search if the right home is not listed yet.',
];

export function BuyerPrep() {
  return (
    <section className="buyer-prep" aria-labelledby="buyer-prep-heading">
      <div className="eyebrow">Buyer prep</div>
      <h2 id="buyer-prep-heading">Tick these off before you tour.</h2>
      <div className="buyer-prep-list">
        {ITEMS.map(item => <ChecklistItem text={item} key={item} />)}
      </div>
      <details className="checklist-section buyer-prep-notes">
        <summary>What to bring to a showing</summary>
        <div className="checklist-section-body">
          <p>Bring your questions about the street, the monthly costs, and the offer timing. A PRIME specialist can walk the home with you.</p>
        </div>
      </details>
    </section>
  );
}
