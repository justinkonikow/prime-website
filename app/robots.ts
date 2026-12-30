import type { MetadataRoute } from 'next';
import { robotsPolicy } from '../lib/public-routes.mjs';

export default function robots(): MetadataRoute.Robots {
  const policy = robotsPolicy(process.env);
  if (!policy.index) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [{
      userAgent: '*',
      allow: '/',
      disallow: ['/account/', '/api/', '/sold', '/market-report/thanks/', '/market-report/latest.pdf', '/*?utm_', '/*?sid='],
    }],
    sitemap: 'https://www.primebrokerage.ca/sitemap.xml',
  };
}
