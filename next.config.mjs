import { appRedirects } from './lib/seo-catalog.mjs';
import { APPROVED_REDIRECTS, approvedPathRedirect } from './lib/approved-redirects.mjs';
import { wave13RedirectRules } from './lib/wave13-redirects.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: { position: 'bottom-right' },
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      {
        source: '/market-report/latest.pdf',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Content-Type', value: 'application/pdf' },
        ],
      },
      {
        source: '/market-report/thanks/',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
  async redirects() {
    const rules = [];
    const seen = new Set();
    const add = rule => {
      if (!rule.source || seen.has(rule.source)) return;
      seen.add(rule.source);
      rules.push(rule);
      if (!rule.source.includes(':') && rule.source !== '/' && !rule.source.endsWith('/')) {
        const slashed = rule.source + '/';
        if (!seen.has(slashed)) {
          seen.add(slashed);
          rules.push({ ...rule, source: slashed });
        }
      }
    };
    for (const rule of wave13RedirectRules()) add(rule);
    for (const row of APPROVED_REDIRECTS) {
      const destination = approvedPathRedirect(row.source);
      if (!destination) continue;
      const source = row.source.replace(/\/+$/, '') || '/';
      if (source === '/') continue;
      add({ source, destination, permanent: true });
    }
    add({ source: '/map-search', destination: '/listings/?view=map', permanent: false });
    for (const rule of appRedirects()) add(rule);
    return rules;
  },
};

export default nextConfig;
