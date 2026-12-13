import { nextRedirects } from './lib/seo-catalog.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  async redirects() {
    const rules = [];
    for (const rule of nextRedirects()) {
      rules.push(rule);
      if (!rule.source.includes(':') && rule.source !== '/') {
        rules.push({ ...rule, source: rule.source + '/' });
      }
    }
    return rules;
  },
};

export default nextConfig;
