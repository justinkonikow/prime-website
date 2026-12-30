import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { VOW_TERMS_TEXT } from '../../lib/vow-terms.mjs';

export const metadata = pageMeta(
  'VOW terms of use | PRIME Real Estate',
  'Terms for a free PRIME account used to view residential sold information.',
  '/vow-terms/',
  false,
);

export default function VowTermsPage() {
  const lines = VOW_TERMS_TEXT.split('\n').filter(line => line.trim());
  return (
    <main className="page narrow vow-page">
      <h1>VOW terms of use</h1>
      <p><Link href="/prime-privacy-policy/">Privacy policy</Link></p>
      {lines.map(line => <p key={line}>{renderLine(line)}</p>)}
    </main>
  );
}

function renderLine(line: string) {
  const marker = 'PRIME privacy policy at /prime-privacy-policy';
  const at = line.indexOf(marker);
  if (at < 0) return line;
  return (
    <>
      {line.slice(0, at)}
      <Link href="/prime-privacy-policy/">PRIME privacy policy</Link>
      {line.slice(at + 'PRIME privacy policy'.length)}
    </>
  );
}
