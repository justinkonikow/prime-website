export function analyticsBootstrap({ id, debug }) {
  const pageView = debug ? 'false' : 'true';
  const debugMode = debug ? 'true' : 'false';
  return `(function () {
    window.dataLayer = window.dataLayer || [];
    function gtag(){window.dataLayer.push(arguments);}
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', '${id}', { send_page_view: ${pageView}, debug_mode: ${debugMode} });
    if (window.__primeAnalyticsBound) return;
    window.__primeAnalyticsBound = true;
    document.addEventListener('click', function (event) {
      var node = event.target && event.target.closest ? event.target.closest('a') : null;
      if (!node) return;
      var href = node.getAttribute('href') || '';
      var name = '';
      if (href.indexOf('tel:') === 0) name = 'phone_call_click';
      else if (href.indexOf('mailto:') === 0) name = 'email_click';
      if (!name) return;
      var path = location.pathname || '/';
      var page = location.origin + path;
      if (path.indexOf('/listings') === 0) page = location.origin + '/listings/';
      else if (path.indexOf('/sold') === 0) page = location.origin + '/sold/';
      gtag('event', name, { link_url: href.split('?')[0], page_location: page.split('?')[0] });
    });
    document.addEventListener('submit', function (event) {
      var form = event.target;
      if (!form || !form.getAttribute) return;
      var action = form.getAttribute('action') || '';
      if (action.indexOf('/listings') === -1) return;
      var asset = form.querySelector('[name="asset"],[name="class"]');
      var area = form.querySelector('[name="area"],[name="city"]');
      gtag('event', 'idx_search', {
        asset_class: asset ? String(asset.value || '') : '',
        area: area ? String(area.value || '') : ''
      });
    });
  })();`;
}
