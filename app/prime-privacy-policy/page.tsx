import privacy from '../../public/privacy.json';
import { pageMeta } from '../../components/seo';
import { safeArticleHtml } from '../../lib/article-html.mjs';

export const metadata = pageMeta(
  'Privacy Notice | PRIME Real Estate',
  'How PRIME collects, uses, and discloses personal information.',
  '/prime-privacy-policy/',
  false,
);

export default function PrivacyPage() {
  return (
    <main className="page narrow">
      <h1>Privacy Policy</h1>
      <p><a href="/vow-terms/">VOW terms of use</a></p>
      <article className="blog-article" dangerouslySetInnerHTML={{ __html: safeArticleHtml(privacy.content) }} />
    </main>
  );
}
