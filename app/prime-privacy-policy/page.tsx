import privacy from '../../public/privacy.json';
import { pageMeta } from '../../components/seo';
import { safeArticleHtml } from '../../lib/article-html.mjs';

export const metadata = pageMeta(
  'Privacy Notice | PRIME Real Estate',
  'Draft privacy notice for PRIME website inquiries, accounts and service providers. Pending review.',
  '/prime-privacy-policy/',
  false,
);

export default function PrivacyPage() {
  return (
    <main className="page narrow">
      <p className="notice" data-draft="review">Pending Justin&apos;s review. This draft is not final until Justin and the Broker of Record sign off.</p>
      <h1>Privacy Policy</h1>
      <p><a href="/vow-terms/">VOW terms of use (draft)</a></p>
      <article className="blog-article" dangerouslySetInnerHTML={{ __html: safeArticleHtml(privacy.content) }} />
    </main>
  );
}
