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
      var digits = href.replace(/\\D/g, '');
      var tracked = String(window.__primeWebsiteTel || '').replace(/\\D/g, '');
      var phoneType = tracked && digits && digits.slice(-10) === tracked.slice(-10) && tracked.slice(-10) !== '5194739992' ? 'tracked_website' : 'office_fallback';
      var consent = window.__primeConsent === 'granted' || /(?:^|; )prime_consent=granted(?:;|$)/.test(document.cookie || '');
      var payload = { link_url: name === 'phone_call_click' ? 'tel:' : 'mailto:', page_location: page.split('?')[0] };
      if (name === 'phone_call_click') payload.phone_target_type = phoneType;
      if (!consent) {
        window.__primeTrackingDebug = window.__primeTrackingDebug || [];
        window.__primeTrackingDebug.push({ name: name, params: payload });
        return;
      }
      gtag('event', name, payload);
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
