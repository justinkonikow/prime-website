import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import posts from '../../public/blog.json';
import { BlogLeadCapture } from '../../components/BlogLeadCapture';
import { Wave4Hero } from '../../components/Wave4Hero';
import { BLOG_PHOTOS, blogPhoto } from '../../lib/wave4.mjs';

export const metadata = pageMeta('PRIME Blog | PRIME Real Estate', 'Read property and real estate perspectives from PRIME.', '/blog');

export default function BlogPage() {
  const [featured, ...rest] = posts;
  const featuredPhoto = blogPhoto(featured.slug);
  const categories = [...new Set(posts.map(post => blogPhoto(post.slug)?.category).filter(Boolean))];
  return (
    <main className="blog-hub">
      <Wave4Hero
        image={featuredPhoto?.src || '/images/areas/area-london.jpg'}
        imageAlt={featuredPhoto?.alt || 'Downtown London streetscape photographed by PRIME Media'}
        kicker="PRIME perspectives"
        title="The PRIME blog"
        lede="Guides for buyers and sellers across Southwestern Ontario."
        primaryHref={'/blog/' + featured.slug + '/'}
        primaryLabel="Read the featured guide"
        secondaryHref="#blog-lead-heading"
        secondaryLabel="Ask for a consultation"
      />
      <div className="page">
        <article className="blog-featured">
          {featuredPhoto ? <img src={featuredPhoto.src} alt={featuredPhoto.alt} /> : null}
          <div>
            <p className="eyebrow">{featuredPhoto?.category || 'Guide'}</p>
            <h2><Link href={'/blog/' + featured.slug + '/'}>{featured.title}</Link></h2>
            <p>Published {featured.date.slice(0, 10)}</p>
          </div>
        </article>
        <p className="blog-chips" aria-label="Categories">
          {categories.map(category => <span className="status-chip" key={category}>{category}</span>)}
        </p>
        <div className="blog-hub-grid">
          {rest.map(post => {
            const photo = blogPhoto(post.slug);
            return (
              <article className="blog-card" key={post.slug}>
                {photo ? <img src={photo.src} alt={photo.alt} /> : null}
                <p className="eyebrow">{photo?.category || 'Guide'}</p>
                <h2><Link href={'/blog/' + post.slug + '/'}>{post.title}</Link></h2>
                <small>Published {post.date.slice(0, 10)}</small>
                <p><Link href={'/blog/' + post.slug + '/'}>Read article</Link></p>
              </article>
            );
          })}
        </div>
        <BlogLeadCapture sourcePage="/blog/" />
      </div>
    </main>
  );
}
