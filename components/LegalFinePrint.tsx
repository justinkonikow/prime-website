import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../lib/vow-policy.mjs';

export function LegalFinePrint() {
  return (
    <div className="fine-print">
      <p>{VOW_RELIABLE_NOTICE}</p>
      <p>{VOW_BONA_FIDE_NOTICE}</p>
      <p>{VOW_NOT_FULL_ACCESS_NOTICE}</p>
      <p>{VOW_COPYRIGHT_NOTICE}</p>
    </div>
  );
}
