'use client';

import { usePathname } from 'next/navigation';

export function AnalyticsGate({ id }: { id: string }) {
  const path = usePathname() || '/';
  const bare = path.replace(/\/+$/, '') || '/';
  if (bare === '/sold' || bare.startsWith('/sold/') || bare.startsWith('/api/sold') || bare === '/listings' || bare.startsWith('/listings/') || bare.startsWith('/api/listings')) return null;
  const script = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    var path = location.pathname || '';
    var bare = path.replace(/\/+$/, '') || '/';
    if (bare === '/sold' || bare.indexOf('/sold/') === 0 || bare.indexOf('/api/sold') === 0 || bare === '/listings' || bare.indexOf('/listings/') === 0 || bare.indexOf('/api/listings') === 0) return;
    gtag('js', new Date());
    gtag('config', '${id}', { send_page_view: true });
    document.addEventListener('click', function (event) {
      var node = event.target && event.target.closest ? event.target.closest('a') : null;
      if (!node) return;
      var href = node.getAttribute('href') || '';
      var root = node.closest('[data-page-template]');
      var params = {
        page_template: root ? root.getAttribute('data-page-template') || '' : '',
        community: root ? root.getAttribute('data-community') || '' : '',
        asset_class: root ? root.getAttribute('data-asset-class') || '' : ''
      };
      var blocked = /listing|address|price|mls|postal|sold/i;
      if (Object.keys(params).some(function (key) { return blocked.test(key) || blocked.test(String(params[key] || '')); })) return;
      if (href.indexOf('tel:') === 0) { params.link_url = 'tel'; gtag('event', 'click_to_call', params); }
      else if (href.indexOf('mailto:') === 0) { params.link_url = 'mailto'; gtag('event', 'click_email', params); }
    });
  `;
  return (
    <>
      <script async src={'https://www.googletagmanager.com/gtag/js?id=' + id} />
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
}
