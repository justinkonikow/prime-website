// Shared basemap for both public IDX maps. Browser caching remains enabled.
// Send only the site origin to the tile provider, never an account URL or token.
function addPrimeBasemap(map) {
  const tiles = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 16,
    referrerPolicy: 'origin',
  });
  const status = window.L.control({ position: 'bottomleft' });
  status.onAdd = () => {
    const el = window.L.DomUtil.create('div');
    el.setAttribute('role', 'status');
    el.style.cssText = 'background:white;color:#1b2562;padding:8px;max-width:240px;font:14px sans-serif;';
    el.textContent = 'Map unavailable. You can still browse the property list.';
    return el;
  };
  let showingError = false;
  tiles.on('tileerror', () => {
    if (!showingError) { status.addTo(map); showingError = true; }
  });
  tiles.on('load', () => {
    // Only clear the message when every currently visible tile loaded.
    const visible = Object.values(tiles._tiles || {});
    if (showingError && visible.length && visible.every(t => t.el?.complete && t.el.naturalWidth > 0)) {
      map.removeControl(status); showingError = false;
    }
  });
  tiles.addTo(map);
  window.L.control.attribution({ position: 'bottomleft', prefix: false })
    .addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>')
    .addTo(map);
  return tiles;
}

// HomeMapSearch — list-first preview with an optional region map.
// Only provider-confirmed coordinates produce property pins. Missing coordinates
// never fall back to city centres or fabricated per-property locations.

// Centroids for the SWO municipalities PRIME services. Add as we take on
// listings in new cities. Source: Google Maps centroid for each city.
const SWO_CITY_CENTERS = {
  // London + sub-quadrants — TRREB suffixes London with directional codes
  'london':            [42.984, -81.246],
  'london north':      [43.030, -81.275],
  'london south':      [42.945, -81.250],
  'london east':       [42.989, -81.190],
  'london west':       [42.985, -81.330],
  // Middlesex satellites
  'middlesex centre':  [43.020, -81.420],
  'lucan biddulph':    [43.181, -81.398],
  'lucan':             [43.181, -81.398],
  'north middlesex':   [43.139, -81.547],
  'strathroy-caradoc': [42.957, -81.620],
  'strathroy':         [42.957, -81.620],
  'adelaide metcalfe': [43.050, -81.700],
  'southwest middlesex': [42.838, -81.870],
  'thames centre':     [42.985, -81.060],
  // Elgin
  'st. thomas':        [42.781, -81.190],
  'central elgin':     [42.700, -81.140],
  'aylmer':            [42.770, -80.980],
  'bayham':            [42.731, -80.860],
  'malahide':          [42.797, -80.973],
  'dutton/dunwich':    [42.668, -81.491],
  'dutton-dunwich':    [42.668, -81.491],
  'west elgin':        [42.601, -81.616],
  'southwold':         [42.737, -81.273],
  // Huron + Bruce
  'bluewater':         [43.530, -81.700],
  'goderich':          [43.745, -81.717],
  'south huron':       [43.354, -81.484],
  'huron east':        [43.560, -81.250],
  'central huron':     [43.640, -81.560],
  'north huron':       [43.870, -81.300],
  'ashfield-colborne-wawanosh': [43.860, -81.660],
  'ashfield':          [43.860, -81.660],
  'howick':            [43.870, -81.000],
  'morris-turnberry':  [43.770, -81.290],
  'morris':            [43.770, -81.290],
  'kincardine':        [44.180, -81.633],
  'bayfield':          [43.566, -81.701],
  // Lambton
  'lambton shores':    [43.300, -81.890],
  'grand bend':        [43.323, -81.752],
  'sarnia':            [42.974, -82.405],
  'plympton-wyoming':  [42.917, -82.135],
  'plympton':          [42.917, -82.135],
  'point edward':      [42.998, -82.420],
  // Chatham-Kent
  'chatham-kent':      [42.408, -82.181],
  'chatham':           [42.408, -82.181],
  'wallaceburg':       [42.595, -82.387],
  'tilbury':           [42.270, -82.435],
  // Oxford
  'woodstock':         [43.130, -80.747],
  'tillsonburg':       [42.862, -80.728],
  'ingersoll':         [43.038, -80.886],
  'norwich':           [42.991, -80.598],
  'zorra':             [43.097, -80.846],
  'south-west oxford': [42.978, -80.815],
  // Greater region catch-alls
  'hamilton':          [43.255, -79.871],
};

function listingLatLng(l){return Number.isFinite(l.lat)&&Number.isFinite(l.lng)&&l.lat!==0&&l.lng!==0?[l.lat,l.lng]:null;}

// Compact price for a pin bubble. $1.2M / $745K / $2.4M
function fmtPinPrice(n) {
  if (!n) return '—';
  if (n >= 1000000) return '$' + (n / 1000000).toFixed(n >= 10000000 ? 1 : 2).replace(/\.?0+$/, '') + 'M';
  if (n >= 1000) return '$' + Math.round(n / 1000) + 'K';
  return '$' + n;
}

function HomeMapSearch({ go, listings = [], loading = false, count = null, error = null, retry }) {
  const containerRef = React.useRef(null);
  const mapRef = React.useRef(null);
  const markersLayerRef = React.useRef(null);
  const [showMap, setShowMap] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState(null);
  const preview = listings.slice(0, 8);
  const mapped = preview.filter(l => listingLatLng(l));
  const total = Number.isFinite(count) && count >= listings.length ? count : null;

  // The region map is optional. Do not contact the tile provider until requested.
  React.useEffect(() => {
    if (!showMap || !window.L || !containerRef.current) return;
    const map = window.L.map(containerRef.current, {
      center: [43.1, -81.3], zoom: 8, scrollWheelZoom: false,
      zoomControl: true, attributionControl: false,
    });
    addPrimeBasemap(map);
    mapRef.current = map;
    markersLayerRef.current = window.L.layerGroup().addTo(map);
    return () => {
      markersLayerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [showMap]);

  React.useEffect(() => {
    const layer = markersLayerRef.current;
    if (!showMap || !layer || !window.L) return;
    layer.clearLayers();
    preview.forEach(l => {
      const coords = listingLatLng(l);
      if (!coords) return;
      const icon = window.L.divIcon({
        className: 'prime-preview-pin',
        html: `<span>${fmtPinPrice(l.price)}</span>`,
        iconSize: [72, 32], iconAnchor: [36, 16],
      });
      window.L.marker(coords, { icon, title: 'View property', keyboard: true })
        .on('click', () => { setSelectedId(l.id); go('detail', l.id); })
        .addTo(layer);
    });
    return () => layer.clearLayers();
  }, [showMap, listings, go]);

  return (
    <section className="home-property-preview" aria-labelledby="home-property-heading">
      <div className="home-property-preview-inner">
        <div className="home-property-preview-heading">
          <div>
            <div style={hmsStyles.eyebrow}>Start exploring</div>
            <h2 id="home-property-heading" style={hmsStyles.h2}>Find a property that fits.</h2>
            <p style={hmsStyles.lede}>Browse recent listings below, or search by location, price and property type.</p>
          </div>
          <button className="home-property-primary" onClick={() => go('listings')}>Search properties →</button>
        </div>
        <div className="home-property-types" aria-label="Search by property type">
          {[
            { k: 'all', l: 'All properties' },
            { k: 'residential', l: 'Residential' },
            { k: 'commercial', l: 'Commercial' },
            { k: 'farm', l: 'Farm & land' },
            { k: 'recreational', l: 'Recreational' },
          ].map(c => <button key={c.k} onClick={() => go('listings', null, c.k === 'all' ? {} : { asset: c.k })}>{c.l} →</button>)}
        </div>
        <div className="home-property-preview-toolbar">
          <p role="status">
            {loading ? 'Loading recent listings…' : error ? 'Recent listings could not be loaded.' :
              preview.length ? `Showing ${preview.length} recent listings${total !== null ? ` from ${total.toLocaleString()} search matches` : ''}. This is a preview, not the full search.` :
                'No recent listings are available in this preview.'}
          </p>
          <button aria-expanded={showMap} aria-controls="home-region-map" onClick={() => setShowMap(value => !value)}>{showMap ? 'Hide region map' : 'Show region map'}</button>
        </div>
        {error && <div className="home-property-message" role="alert">
          <p>We could not load the latest listings. Try again or open property search.</p>
          {typeof retry === 'function' && <button onClick={retry}>Try again</button>}
        </div>}
        {showMap && <div id="home-region-map" className="home-region-map-panel">
          <p>{mapped.length ? `${mapped.length} of the ${preview.length} preview listings have confirmed map locations.` : 'This map shows the region. These preview listings do not have confirmed map locations.'} Use the property cards for available listings. Moving the map does not change this preview.</p>
          <div ref={containerRef} className="home-region-map" aria-label="Southwestern Ontario region map" />
          {!window.L && <p role="status">The map is unavailable. You can still browse the property cards.</p>}
        </div>}
        {!loading && !error && <div className="home-property-cards">
          {preview.map(l => <a key={l.id} className={`home-property-card${l.id === selectedId ? ' is-selected' : ''}`}
            href={'/listing/' + encodeURIComponent(l.id)} onClick={event => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault(); go('detail', l.id);
            }}>
            {l.img ? <img src={l.img} alt="" loading="lazy" /> : <div className="home-property-no-photo">Photo unavailable</div>}
            <div className="home-property-card-body">
              <div className="home-property-price">{Number.isFinite(l.price) && l.price > 0 ? '$' + l.price.toLocaleString() : 'Price unavailable'}</div>
              <div className="home-property-address">{l.addr}</div>
              <div className="home-property-meta">{l.cityRaw} · {l.beds ?? '—'} bd · {l.baths ?? '—'} ba{l.sqft ? ` · ${l.sqft.toLocaleString()} sq ft` : ''}</div>
              {l.listOfficeName && <div className="home-property-brokerage">Listed by {l.listOfficeName}</div>}
            </div>
          </a>)}
        </div>}
        <div className="home-property-preview-footer">
          <p>Each search displays up to 100 listings. Narrow the location or filters to explore more matches.</p>
          <button className="home-property-primary" onClick={() => go('listings')}>Open property search →</button>
        </div>
      </div>
    </section>
  );
}

const hmsStyles = {
  eyebrow: { fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', color: '#176A9B', textTransform: 'uppercase' },
  h2: { fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.02em', color: '#1B2562', margin: '12px 0' },
  lede: { fontSize: 16, lineHeight: 1.6, color: '#3F4A6B', margin: 0, maxWidth: '58ch' },
};

window.HomeMapSearch = HomeMapSearch;
window.SWO_CITY_CENTERS = SWO_CITY_CENTERS;
window.listingLatLng = listingLatLng;

// ============================================================
// PrimeLeafletMap — generic Leaflet-based map used on Listings
// and VOW. Wraps tile init, cluster, polygon-draw, price pins,
// and selection sync. Stateless on its own; parent owns the
// listings + draw state.
//
// Props:
//   listings       — filtered listing objects (with l.lat/l.lng or
//                    derivable via listingLatLng)
//   height         — px height (default 560)
//   selectedId     — id of pin to highlight (also raised z-index)
//   onSelect(id)   — pin click handler
//   onOpen(id)     — pin dblclick handler (typically routes to detail)
//   onMapClick(latLng) — map-surface click (used for polygon draw vertex add)
//   drawMode       — when true, cursor is crosshair + onMapClick fires
//   drawPoints     — array of { lat, lng } in-progress polygon vertices
//   savedPolygon   — array of { lat, lng } saved polygon (rendered dashed)
//   fitBoundsKey   — bump this to re-fit map to listing bounds (e.g. on
//                    city filter change). Pass null to skip auto-fit.
// ============================================================
function PrimeLeafletMap({
  listings,
  height = 560,
  selectedId,
  onSelect,
  onOpen,
  onMapClick,
  drawMode = false,
  drawPoints,
  savedPolygon,
  fitBoundsKey,
}) {
  const ref = React.useRef(null);
  const mapRef = React.useRef(null);
  const layersRef = React.useRef(null);
  const drawLayerRef = React.useRef(null);

  // Init map once.
  React.useEffect(() => {
    if (!window.L || !ref.current || mapRef.current) return;
    const map = window.L.map(ref.current, {
      center: [43.1, -81.3],
      zoom: 8,
      scrollWheelZoom: false,
      zoomControl: true,
      attributionControl: false,
    });
    addPrimeBasemap(map);
    const useCluster = !!(window.L.markerClusterGroup);
    const cluster = useCluster
      ? window.L.markerClusterGroup({
          showCoverageOnHover: false,
          spiderfyOnMaxZoom: true,
          maxClusterRadius: 48,
          iconCreateFunction: (c) => {
            const n = c.getChildCount();
            const size = n < 10 ? 32 : n < 50 ? 40 : 48;
            return window.L.divIcon({
              className: 'prime-cluster',
              html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:#1B2562;color:#fff;font-family:Avenir,sans-serif;font-weight:700;font-size:${size < 40 ? 12 : 13}px;display:flex;align-items:center;justify-content:center;border:2px solid #39B2F8;box-shadow:0 4px 12px rgba(16,23,63,0.28);">${n}</div>`,
              iconSize: [size, size],
              iconAnchor: [size / 2, size / 2],
            });
          },
        }).addTo(map)
      : window.L.layerGroup().addTo(map);
    const prime = window.L.layerGroup().addTo(map);
    const drawLayer = window.L.layerGroup().addTo(map);
    layersRef.current = { cluster, prime };
    drawLayerRef.current = drawLayer;
    mapRef.current = map;
  }, []);

  // Cursor follows drawMode.
  React.useEffect(() => {
    if (ref.current) ref.current.style.cursor = drawMode ? 'crosshair' : '';
  }, [drawMode]);

  // Map-surface click → forward to parent (only while drawing).
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const handler = (e) => {
      if (!drawMode || !onMapClick) return;
      onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    };
    map.on('click', handler);
    return () => map.off('click', handler);
  }, [drawMode, onMapClick]);

  // Pins (cluster + PRIME layers).
  React.useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers || !window.L) return;
    layers.cluster.clearLayers();
    layers.prime.clearLayers();
    listings.forEach(l => {
      const coords = listingLatLng(l);
      if (!coords) return;
      const isPrime = !!l.isPrime;
      const isSelected = selectedId === l.id;
      const bg   = isSelected ? '#39B2F8' : (isPrime ? '#1B2562' : '#fff');
      const fg   = isSelected ? '#1B2562' : (isPrime ? '#fff'    : '#1B2562');
      const bord = isSelected ? '#1B2562' : (isPrime ? '#39B2F8' : '#1B2562');
      const html = `<div class="prime-pin ${isPrime ? 'is-prime' : ''} ${isSelected ? 'is-selected' : ''}" style="background:${bg};color:${fg};border-color:${bord}">${fmtPinPrice(l.price)}</div>`;
      const icon = window.L.divIcon({ className: 'prime-pin-icon', html, iconSize: null, iconAnchor: [28, 14] });
      const m = window.L.marker(coords, { icon, zIndexOffset: isSelected ? 1000 : (isPrime ? 500 : 0) });
      m.on('click', () => { if (onSelect) onSelect(l.id); });
      m.on('dblclick', () => { if (onOpen) onOpen(l.id); });
      if (isPrime) m.addTo(layers.prime);
      else m.addTo(layers.cluster);
    });
  }, [listings, selectedId, onSelect, onOpen]);

  // Polygon overlays (saved + in-progress draw).
  React.useEffect(() => {
    const map = mapRef.current;
    const drawLayer = drawLayerRef.current;
    if (!map || !drawLayer || !window.L) return;
    drawLayer.clearLayers();
    if (savedPolygon && savedPolygon.length >= 3) {
      window.L.polygon(savedPolygon.map(p => [p.lat, p.lng]), {
        color: '#39B2F8', weight: 2, opacity: 1, dashArray: '6 3', fillColor: '#39B2F8', fillOpacity: 0.18,
      }).addTo(drawLayer);
      savedPolygon.forEach(p => {
        window.L.circleMarker([p.lat, p.lng], { radius: 4, color: '#fff', weight: 1.5, fillColor: '#1B2562', fillOpacity: 1 }).addTo(drawLayer);
      });
    }
    if (drawMode && drawPoints && drawPoints.length > 0) {
      if (drawPoints.length >= 3) {
        window.L.polygon(drawPoints.map(p => [p.lat, p.lng]), {
          color: '#39B2F8', weight: 2, opacity: 1, fillColor: '#39B2F8', fillOpacity: 0.22,
        }).addTo(drawLayer);
      } else if (drawPoints.length === 2) {
        window.L.polyline(drawPoints.map(p => [p.lat, p.lng]), { color: '#39B2F8', weight: 2 }).addTo(drawLayer);
      }
      drawPoints.forEach((p, i) => {
        const icon = window.L.divIcon({
          className: 'prime-draw-vertex',
          html: `<div style="width:18px;height:18px;border-radius:50%;background:#39B2F8;border:2px solid #1B2562;color:#1B2562;font-family:Avenir,sans-serif;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;">${i+1}</div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        window.L.marker([p.lat, p.lng], { icon, interactive: false }).addTo(drawLayer);
      });
    }
  }, [savedPolygon, drawMode, drawPoints]);

  // Auto-fit bounds on key change.
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || fitBoundsKey == null) return;
    const pts = listings.map(listingLatLng).filter(Boolean);
    if (pts.length < 2) return;
    const bounds = window.L.latLngBounds(pts);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
  }, [fitBoundsKey]);

  return React.createElement('div', { ref, style: { height, width: '100%' } });
}
window.PrimeLeafletMap = PrimeLeafletMap;

// Lat/lng point-in-polygon. Ray casting in geographic space.
// Works fine over short distances (SWO scale) without projection.
function pointInLatLngPoly(point, poly) {
  if (!point || !poly || poly.length < 3) return false;
  const x = point.lng, y = point.lat;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].lng, yi = poly[i].lat;
    const xj = poly[j].lng, yj = poly[j].lat;
    const intersect = ((yi > y) !== (yj > y))
      && (x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}
window.pointInLatLngPoly = pointInLatLngPoly;
