import privacy from '../public/privacy.json';
import { safeArticleHtml } from '../lib/article-html.mjs';

export function PrivacyPolicy() {
  return (
    <main className="page narrow privacy-page">
      <h1>Privacy Policy</h1>
      <p><a href="/vow-terms/">VOW terms of use</a></p>
      <article className="blog-article" dangerouslySetInnerHTML={{ __html: safeArticleHtml(privacy.content) }} />
      <section aria-labelledby="youtube-api-services">
        <h2 id="youtube-api-services">YouTube API Services</h2>
        <p>PRIME Real Estate uses YouTube API Services to manage its own YouTube channels (including video uploads, metadata, thumbnails, and channel analytics).</p>
        <p>By interacting with our YouTube-connected features or content, users are bound by the YouTube Terms of Service (<a href="https://www.youtube.com/t/terms">https://www.youtube.com/t/terms</a>) and the Google Privacy Policy (<a href="https://policies.google.com/privacy">https://policies.google.com/privacy</a>).</p>
        <p>Any granted Google account access can be reviewed or revoked at any time through the Google security settings page (<a href="https://security.google.com/settings/security/permissions">https://security.google.com/settings/security/permissions</a>).</p>
        <p>No YouTube user data is sold or shared with third parties.</p>
      </section>
    </main>
  );
}
