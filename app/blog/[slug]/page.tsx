import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMeta } from '../../../components/seo';
import posts from '../../../public/blog.json';
import { safeArticleHtml } from '../../../lib/article-html.mjs';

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
  return (
    <main className="page narrow">
      <div className="eyebrow">PRIME perspectives</div>
      <h1>{post.title}</h1>
      <p>{post.archive === false ? 'Published ' : 'From the PRIME archive · Published '}{post.date.slice(0, 10)}</p>
      <article className="blog-article" dangerouslySetInnerHTML={{ __html: html }} />
      <section className="notice">
        <h2>Planning your next move?</h2>
        <p>Discuss your property questions and current plans with PRIME.</p>
        <Link className="button" href="/contact">Discuss my next move</Link>
      </section>
    </main>
  );
}
