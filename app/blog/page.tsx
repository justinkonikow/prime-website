import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import posts from '../../public/blog.json';
import { BlogLeadCapture } from '../../components/BlogLeadCapture';

export const metadata = pageMeta('PRIME Blog | PRIME Real Estate', 'Read property and real estate perspectives from PRIME.', '/blog');

export default function BlogPage() {
  return (
    <main className="page narrow">
      <div className="eyebrow">PRIME perspectives</div>
      <h1>The PRIME blog</h1>
      {posts.map(post => (
        <article className="blog-card" key={post.slug}>
          <h2><Link href={'/blog/' + post.slug}>{post.title}</Link></h2>
          <small>Published {post.date.slice(0, 10)}</small>
          <p><Link href={'/blog/' + post.slug}>Read article →</Link></p>
        </article>
      ))}
      <BlogLeadCapture sourcePage="/blog/" />
    </main>
  );
}
