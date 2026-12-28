'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

type Post = {
  slug: string;
  title: string;
  date: string;
  category: string;
  src: string;
  alt: string;
};

export function BlogHub({ featured, posts, categories }: { featured: Post; posts: Post[]; categories: string[] }) {
  const [category, setCategory] = useState('All');
  const visible = useMemo(
    () => (category === 'All' ? posts : posts.filter(post => post.category === category)),
    [category, posts],
  );
  const showFeatured = category === 'All' || featured.category === category;
  return (
    <>
      <div className="blog-chips" role="group" aria-label="Filter guides by topic">
        {['All', ...categories].map(item => (
          <button
            key={item}
            type="button"
            className={item === category ? 'status-chip is-current' : 'status-chip'}
            aria-pressed={item === category}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {showFeatured ? (
        <article className="blog-featured">
          <img src={featured.src} alt={featured.alt} />
          <div>
            <p className="eyebrow">{featured.category}</p>
            <h2><Link href={'/blog/' + featured.slug + '/'}>{featured.title}</Link></h2>
            <p>Published {featured.date.slice(0, 10)}</p>
            <p><Link className="button" href={'/blog/' + featured.slug + '/'}>Read the featured guide</Link></p>
          </div>
        </article>
      ) : null}
      <div className="blog-hub-grid">
        {visible.map(post => (
          <article className="blog-card" key={post.slug}>
            <img src={post.src} alt={post.alt} />
            <p className="eyebrow">{post.category}</p>
            <h2><Link href={'/blog/' + post.slug + '/'}>{post.title}</Link></h2>
            <small>Published {post.date.slice(0, 10)}</small>
            <p><Link href={'/blog/' + post.slug + '/'}>Read article</Link></p>
          </article>
        ))}
      </div>
    </>
  );
}
