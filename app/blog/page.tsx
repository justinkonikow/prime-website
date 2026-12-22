import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import posts from '../../public/blog.json';
import { BlogLeadCapture } from '../../components/BlogLeadCapture';

export const metadata = pageMeta('PRIME Blog | PRIME Real Estate', 'Read property and real estate perspectives from PRIME.', '/blog');

const POST_PHOTOS: Record<string, { src: string; alt: string }> = {
  'moving-to-sarnia-and-lambton-shores-family-relocation-guide': {
    src: '/images/areas/area-grand-bend.jpg',
    alt: 'Grand Bend pier at sunset photographed by PRIME Media',
  },
  'signs-that-now-is-the-time-to-sell-your-home': {
    src: '/images/areas/sellers-hero.jpg',
    alt: 'Architectural home photographed by PRIME Media',
  },
  'remodeling-projects-that-will-boost-your-homes-value': {
    src: '/images/homepage/hero-glendon-twilight.jpg',
    alt: 'Modern home at twilight photographed by PRIME Media',
  },
  'tips-for-first-time-homebuyers': {
    src: '/images/homepage/asset-residential.jpg',
    alt: 'Neighbourhood home exterior photographed by PRIME Media',
  },
};

export default function BlogPage() {
  return (
    <main className="page blog-hub">
      <div className="eyebrow">PRIME perspectives</div>
      <h1>The PRIME blog</h1>
      <div className="blog-hub-grid">
        {posts.map(post => {
          const photo = POST_PHOTOS[post.slug];
          return (
            <article className="blog-card" key={post.slug}>
              {photo ? <img src={photo.src} alt={photo.alt} /> : null}
              <h2><Link href={'/blog/' + post.slug}>{post.title}</Link></h2>
              <small>Published {post.date.slice(0, 10)}</small>
              <p><Link href={'/blog/' + post.slug}>Read article →</Link></p>
            </article>
          );
        })}
      </div>
      <BlogLeadCapture sourcePage="/blog/" />
    </main>
  );
}
