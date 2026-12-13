import privacy from '../../public/privacy.json';
import { pageMeta } from '../../components/seo';
import { safeArticleHtml } from '../../lib/article-html.mjs';

export const metadata = pageMeta(
  'Privacy Notice | PRIME Real Estate',
  'Learn how PRIME handles website inquiries, contact details and service providers.',
  '/prime-privacy-policy/',
);

export default function PrivacyPage() {
  return (
    <main className="page narrow">
      <h1>Privacy Policy</h1>
      <article className="blog-article" dangerouslySetInnerHTML={{ __html: safeArticleHtml(privacy.content) }} />
    </main>
  );
}
