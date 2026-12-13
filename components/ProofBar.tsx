import { placeDetails, proofItems } from '../lib/google-place.mjs';

export async function ProofBar() {
  const place = await placeDetails();
  const items = proofItems(place);
  return (
    <section className="proof-bar" data-proof-bar="true" aria-label="PRIME proof">
      <ul>
        {items.map(item => <li key={item}>{item}</li>)}
      </ul>
    </section>
  );
}
