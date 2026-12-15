import { pageMeta } from '../../components/seo';
import { VOW_TERMS_TEXT } from '../../lib/vow-terms.mjs';

export const metadata = pageMeta(
  'VOW terms of use (draft) | PRIME Real Estate',
  'Draft terms for a free PRIME account. Pending review by Justin and the Broker of Record.',
  '/vow-terms/',
  false,
);

export default function VowTermsPage() {
  const lines = VOW_TERMS_TEXT.split('\n').filter(line => line.trim());
  return (
    <main className="page narrow">
      <p className="notice" data-draft="review">Pending Justin&apos;s review. This draft is not approved legal text. The Broker of Record still needs to sign off before these terms are treated as final.</p>
      <h1>VOW terms of use</h1>
      <p><a href="/prime-privacy-policy/">Privacy policy (draft)</a></p>
      {lines.map(line => <p key={line}>{line}</p>)}
      <h2>Proposed addition, not in the accepted terms yet</h2>
      <p>If you sign in from an email link instead of a password, that confirmation expires after 90 days. You then open these terms again and confirm your email before sold information is shown.</p>
    </main>
  );
}
