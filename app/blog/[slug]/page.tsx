import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMeta } from '../../../components/seo';
import posts from '../../../public/blog.json';
import { safeArticleHtml } from '../../../lib/article-html.mjs';
import { BlogLeadCapture } from '../../../components/BlogLeadCapture';
import { Wave4Hero } from '../../../components/Wave4Hero';
import { blogPhoto } from '../../../lib/wave4.mjs';

export function generateStaticParams() {
  return posts.map(post => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = posts.find(item => item.slug === slug);
  if (!post) return {};
  return pageMeta(post.title + ' | PRIME', 'Published ' + post.date.slice(0, 10) + ': ' + post.title, '/blog/' + slug);
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = posts.find(item => item.slug === slug);
  if (!post) notFound();
  const html = safeArticleHtml(post.content);
  if (!html) notFound();
  const photo = blogPhoto(post.slug);
  const related = posts.filter(item => item.slug !== post.slug).slice(0, 3);
  return (
    <main className="blog-article-page">
      <Wave4Hero
        image={photo?.src || '/images/areas/area-london.jpg'}
        imageAlt={photo?.alt || 'Downtown London streetscape photographed by PRIME Media'}
        kicker={photo?.category || 'PRIME perspectives'}
        title={post.title}
        lede={(post.archive === false ? 'Published ' : 'From the PRIME archive. Published ') + post.date.slice(0, 10)}
        primaryHref="#blog-lead-heading"
        primaryLabel="Ask for a consultation"
        secondaryHref="/blog/"
        secondaryLabel="All guides"
      />
      <div className="page">
        <article className="blog-article blog-measure" dangerouslySetInnerHTML={{ __html: html }} />
        <aside className="blog-author">
          <img src="/shared/assets/agents/jk.png" alt="Justin Konikow and Shannon Grogan" />
          <div>
            <h2>PRIME Real Estate</h2>
            <p>These guides help buyers and sellers prepare the questions that matter, then talk with a specialist about the property in front of them.</p>
            <p className="blog-quiet-cta">
              <Link href="/buyers/">Buyer guide</Link>
              <Link href="/sellers/">Seller guide</Link>
              <Link href="/agents/justin-konikow/">Open the specialist profile</Link>
            </p>
          </div>
        </aside>
        <section className="blog-related" aria-labelledby="related-heading">
          <h2 id="related-heading">Related guides</h2>
          <div className="blog-hub-grid">
            {related.map(item => {
              const relatedPhoto = blogPhoto(item.slug);
              return (
                <article className="blog-card" key={item.slug}>
                  {relatedPhoto ? <img src={relatedPhoto.src} alt={relatedPhoto.alt} /> : null}
                  <h3><Link href={'/blog/' + item.slug + '/'}>{item.title}</Link></h3>
                </article>
              );
            })}
          </div>
        </section>
        <BlogLeadCapture sourcePage={'/blog/' + post.slug + '/'} />
      </div>
    </main>
  );
}
