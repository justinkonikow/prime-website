import type { Metadata } from 'next';

const SITE = 'https://www.primebrokerage.ca';

function absolute(path: string) {
  if (path.startsWith('http')) return path;
  if (path === '/' || path === '') return SITE + '/';
  return SITE + (path.endsWith('/') ? path : path + '/');
}

export function pageMeta(title: string, description: string, path: string, index = true): Metadata {
  const canonical = absolute(path);
  const allow = process.env.PRIME_PUBLIC === '1' && index;
  return {
    title,
    description,
    alternates: { canonical },
    robots: allow ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'PRIME Real Estate Brokerage',
      locale: 'en_CA',
      type: 'website',
    },
    twitter: { card: 'summary', title, description },
  };
}
