import { appRedirects } from './lib/seo-catalog.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  async redirects() {
    const rules = [];
    for (const rule of appRedirects()) {
      rules.push(rule);
      if (!rule.source.includes(':') && rule.source !== '/') {
        rules.push({ ...rule, source: rule.source + '/' });
      }
    }
    rules.push(
      { source: '/grand-bend/residential', destination: '/areas/grand-bend-homes/', permanent: true },
      { source: '/grand-bend/residential/', destination: '/areas/grand-bend-homes/', permanent: true },
      { source: '/bayfield/residential', destination: '/areas/bayfield-homes/', permanent: true },
      { source: '/bayfield/residential/', destination: '/areas/bayfield-homes/', permanent: true },
    );
    return rules;
  },
};

export default nextConfig;
