import { pageMeta } from '../../components/seo';
import posts from '../../public/blog.json';
import { BlogLeadCapture } from '../../components/BlogLeadCapture';
import { Wave4Hero } from '../../components/Wave4Hero';
import { BlogHub } from '../../components/BlogHub';
import { blogPhoto } from '../../lib/wave4.mjs';

export const metadata = pageMeta('PRIME Blog | PRIME Real Estate', 'Read property and real estate perspectives from PRIME.', '/blog');

function card(post: (typeof posts)[number]) {
  const photo = blogPhoto(post.slug);
  return {
    slug: post.slug,
    title: post.title,
    date: post.date,
    category: photo?.category || 'Guide',
    src: photo?.src || '/images/areas/area-london.jpg',
    alt: photo?.alt || 'Downtown London streetscape photographed by PRIME Media',
  };
}

export default function BlogPage() {
  const [featuredPost, ...rest] = posts;
  const featured = card(featuredPost);
  const cards = rest.map(card);
  const categories = [...new Set([featured, ...cards].map(post => post.category))];
  return (
    <main className="blog-hub">
      <Wave4Hero
        image={featured.src}
        imageAlt={featured.alt}
        kicker="PRIME perspectives"
        title="The PRIME blog"
        lede="Guides for buyers and sellers across Southwestern Ontario."
        primaryHref={'/blog/' + featured.slug + '/'}
        primaryLabel="Read the featured guide"
        secondaryHref="#blog-lead-heading"
        secondaryLabel="Ask for a consultation"
      />
      <div className="page">
        <BlogHub featured={featured} posts={cards} categories={categories} />
        <BlogLeadCapture sourcePage="/blog/" />
      </div>
    </main>
  );
}
