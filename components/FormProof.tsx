import { placeDetails, proofItems } from '../lib/google-place.mjs';

export async function FormProof() {
  const place = await placeDetails();
  const items = proofItems(place).filter((item: string) => /Google reviews$/.test(item) || item.startsWith('Consumer Choice Award'));
  if (!items.length) return null;
  return (
    <ul className="form-proof">
      {items.map(item => <li key={item}>{item}</li>)}
    </ul>
  );
}
