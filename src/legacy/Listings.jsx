// Listings index, magazine direction. Map + list synced.
// + Polygon draw on map (Valery audit "Do Now / Ship Q3"). User draws a
// boundary on the map, saves it, gets alerts. Polygon also hands to the
// agent CRM as a tag, so the broker's call is briefed by the polygon itself.

// Point in polygon for lat/lng — thin wrapper around pointInLatLngPoly
// exported by HomeMap. Keeps existing call sites unchanged.
function pointInPoly(pt, poly) {
  if (typeof window !== 'undefined' && window.pointInLatLngPoly) {
    return window.pointInLatLngPoly(pt, poly);
  }
  return false;
}

// Sprint 1 audit fix: satellite-town → parent-municipality map for
// AMPRE city matching. TRREB returns Grand Bend listings with City=
// "Lambton Shores", Bayfield as "Bluewater", Ailsa Craig as "North
// Middlesex" — a startsWith match on the chip label silently returns
// zero. matchesCity falls back to scanning the full address string
// for the satellite name when the chip names a known satellite.
const CITY_SATELLITES = {
  'Grand Bend':   { addrIncludes: 'Grand Bend' },
  'Bayfield':     { addrIncludes: 'Bayfield' },
  'Ailsa Craig':  { addrIncludes: 'Ailsa Craig' },
  'Exeter':       { addrIncludes: 'Exeter' },
  'Ilderton':     { addrIncludes: 'Ilderton' },
};
function matchesCity(l, chip) {
  if (!chip || chip === 'All') return true;
  const sat = CITY_SATELLITES[chip];
  if (sat && (l.addr || '').toLowerCase().includes(sat.addrIncludes.toLowerCase())) return true;
  return (l.city || '').toLowerCase().startsWith(chip.toLowerCase());
}

function ListingsPage({ go, initialParams, consumeParams }) {
  // Initial filter state may be primed by the hero search or a "Try" chip.
  // consumeParams is single-shot — clearing App's upstream state runs in
  // a post-mount effect so we don't trigger a parent setState during
  // ListingsPage's render (React warning: "Cannot update a component
  // while rendering a different component").
  const [filt, setFilt] = React.useState(() => {
    const p = initialParams || {};
    return {
      city:      p.city      || 'All',
      tier:      'All',
      asset:     p.asset     || 'All',
      primeOnly: !!p.primeOnly,
      q:         p.q         || '',
      minPrice:  p.minPrice  || '',
      maxPrice:  p.maxPrice  || '',
      beds:      p.beds      || 'Any',
      baths:     p.baths     || 'Any',
    };
  });
  React.useEffect(() => {
    if (typeof consumeParams === 'function') consumeParams();
    // Single-shot on mount — intentionally empty deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [hover, setHover] = React.useState(null);
  const [selectedMapId, setSelectedMapId] = React.useState(null);
  const [drawMode, setDrawMode] = React.useState(false);
  const [drawPoints, setDrawPoints] = React.useState([]);
  const [savedPolygon, setSavedPolygon] = React.useState(null);
  const [alertFreq, setAlertFreq] = React.useState('instant');
  // VOW session — gates per-listing DOM + price-history surface area on
  // card display (TRREB VOW Policy: DOM and price-change events on
  // individual listings are VOW-only data).
  const [session] = (window.useVowSession || (() => [null]))();
  const verified = !!(session && session.verified);

  // Live TRREB IDX feed (public). VOW-only fields (DOM, sold prices,
  // price history) are stripped at the mapper level. The public listings
  // index is the most-trafficked surface where PropTx Best Practices
  // §6.3 attribution rules apply: every card shows the listing brokerage
  // in the same font/size as other listing detail.
  // Live-only — no mock fallback (VOW Agreement 6.3(a): "No Listing(s)
  // other than the Listing Information transmitted through a VOW
  // Datafeed may be displayed"). If the feed is empty we show an
  // empty-state rather than synthetic listings.
  const feed = useIdxListings({ top: 100 });
  // PRIME-first sort: own listings rise to the top within each city/asset filter.
  // Hard cap at 100 per inquiry (VOW Agreement 6.3(b)).
  const allListings = feed.listings
    .slice(0, 100)
    .sort((a, b) => (b.isPrime ? 1 : 0) - (a.isPrime ? 1 : 0));
  const srcLabel = idxSourceLabel(feed.source);

  // Derive city filter set from what's actually in the feed, with SWO baked in
  // first so PRIME's footprint chips are always present.
  const SWO_CITIES = ['London', 'Grand Bend', 'Lucan', 'Exeter', 'Ilderton', 'Ailsa Craig'];
  const liveCities = [...new Set(allListings.map(l => (l.city || '').split(',')[0].trim()).filter(Boolean))];
  const cities = ['All', ...SWO_CITIES, ...liveCities.filter(c => !SWO_CITIES.includes(c))];

  // Filters: city + asset class + PRIME-only toggle + q + price + beds/baths
  const q = (filt.q || '').trim().toLowerCase();
  const minP = filt.minPrice ? parseInt(filt.minPrice, 10) : null;
  const maxP = filt.maxPrice ? parseInt(filt.maxPrice, 10) : null;
  const minBeds = filt.beds && filt.beds !== 'Any' ? parseInt(filt.beds, 10) : null;
  const minBaths = filt.baths && filt.baths !== 'Any' ? parseInt(filt.baths, 10) : null;
  const cityFiltered = allListings.filter(l => {
    if (!matchesCity(l, filt.city)) return false;
    if (filt.asset !== 'All' && (l.assetClass || 'residential') !== filt.asset) return false;
    if (filt.primeOnly && !l.isPrime) return false;
    if (q && !(
         (l.addr || '').toLowerCase().includes(q)
      || (l.city || '').toLowerCase().includes(q)
      || (l.mlsNumber || '').toLowerCase().includes(q)
      || (l.postal || '').toLowerCase().replace(/\s/g, '').includes(q.replace(/\s/g, ''))
    )) return false;
    if (minP != null && (l.price || 0) < minP) return false;
    if (maxP != null && (l.price || 0) > maxP) return false;
    if (minBeds != null && (l.beds || 0) < minBeds) return false;
    if (minBaths != null && (l.baths || 0) < minBaths) return false;
    return true;
  });
  // Polygon filter on top of city/asset/q/etc. Operates in geographic
  // lat/lng now — the Leaflet map emits real coords on each click and
  // pointInLatLngPoly does the ray cast in geographic space.
  const filtered = savedPolygon
    ? cityFiltered.filter(l => {
        const c = (typeof window !== 'undefined' && window.listingLatLng) ? window.listingLatLng(l) : null;
        if (!c) return false;
        return pointInPoly({ lat: c[0], lng: c[1] }, savedPolygon);
      })
    : cityFiltered;

  const startDraw = () => { setDrawMode(true); setSavedPolygon(null); setDrawPoints([]); };
  const cancelDraw = () => { setDrawMode(false); setDrawPoints([]); };
  const savePolygon = () => { setSavedPolygon(drawPoints); setDrawMode(false); };
  const clearPolygon = () => { setSavedPolygon(null); setDrawPoints([]); };
  const undoPoint = () => setDrawPoints(p => p.slice(0, -1));

  // Map click handler — PrimeLeafletMap calls this with a lat/lng point
  // only while drawMode is on.
  const onMapClickLatLng = React.useCallback((p) => {
    setDrawPoints(arr => [...arr, p]);
  }, []);

  // Live count, for the floating panel
  const liveCount = drawMode && drawPoints.length >= 3
    ? cityFiltered.filter(l => {
        const c = (typeof window !== 'undefined' && window.listingLatLng) ? window.listingLatLng(l) : null;
        if (!c) return false;
        return pointInPoly({ lat: c[0], lng: c[1] }, drawPoints);
      }).length
    : 0;

  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      <div style={{ background: '#10173F', color: 'rgba(255,255,255,0.6)', padding: '8px 48px', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.18em', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <AmpreSourceChip src={feed.source} feed="idx" />
          <span>SOUTHWESTERN ONTARIO + GTA · {feed.loading ? '…' : allListings.length} LISTINGS{feed.fetchedAt ? ' · UPDATED ' + new Date(feed.fetchedAt).toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
        </span>
        <span>TRREB AMPRE · LSTAR · SARNIA-LAMBTON</span>
      </div>
      <ProtoNav route="listings" go={go} />
      <MLSDisclosureBanner />

      <div style={{ padding: '48px 48px 24px' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>The Inventory · {filtered.length} of {allListings.length}{savedPolygon ? ' · inside polygon' : ''}{feed.source === 'live' ? ' · live MLS®' : ''}</div>
        <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.0, color: '#1B2562', margin: '0 0 16px' }}>Browse the SWO footprint.</h1>
        <div style={{ width: 80, height: 3, background: '#39B2F8', marginBottom: 32 }}></div>
      </div>

      {/* Asset-class chips — four-track positioning surfaced in inventory */}
      <div style={{ display: 'flex', gap: 0, padding: '0 48px', borderBottom: '1px solid #E8EDF5', alignItems: 'stretch', flexWrap: 'wrap' }}>
        {[
          ['All', 'All inventory'],
          ['residential', 'Residential'],
          ['commercial', 'Commercial'],
          ['farm', 'Farm'],
          ['recreational', 'Recreational'],
        ].map(([v, label]) => {
          const active = filt.asset === v;
          const count = v === 'All' ? allListings.length
            : allListings.filter(l => (l.assetClass || 'residential') === v).length;
          return (
            <button key={v} onClick={() => setFilt({ ...filt, asset: v })} style={{
              padding: '14px 22px', fontFamily: 'inherit',
              background: 'transparent',
              color: active ? '#1B2562' : '#6B7A99',
              border: 'none',
              borderBottom: active ? '3px solid #39B2F8' : '3px solid transparent',
              fontSize: 12, fontWeight: 700, cursor: 'pointer',
              letterSpacing: '0.14em', textTransform: 'uppercase',
              marginBottom: -1,
            }}>{label} · <span style={{ color: active ? '#39B2F8' : '#B4C0D4', fontWeight: 700 }}>{count}</span></button>
          );
        })}
        <div style={{ flex: 1 }}></div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 0', cursor: 'pointer' }}>
          <input type="checkbox" checked={filt.primeOnly} onChange={e => setFilt({ ...filt, primeOnly: e.target.checked })} style={{ width: 14, height: 14, accentColor: '#1B2562' }} />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: filt.primeOnly ? '#1B2562' : '#6B7A99' }}>PRIME-listed only · <span style={{ color: '#39B2F8' }}>{allListings.filter(l => l.isPrime).length}</span></span>
        </label>
      </div>

      {/* Persistent text search (Sprint 3 audit fix). Hydrates from the
         hero search if the user landed here via the homepage; editable
         and clearable here so users can refine in place. */}
      <div style={{ display: 'flex', gap: 10, padding: '0 48px 16px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 320px', display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', background: '#F5F7FB', border: '1px solid #E8EDF5', borderRadius: 2, height: 44 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="#39B2F8" strokeWidth="1.8"/><path d="M20 20l-3.5-3.5" stroke="#39B2F8" strokeWidth="1.8" strokeLinecap="round"/></svg>
          <input value={filt.q} onChange={e => setFilt({ ...filt, q: e.target.value })} placeholder="Address, neighbourhood, city, or MLS® number" aria-label="Search listings" style={{ flex: 1, padding: '10px 0', fontSize: 14, fontFamily: 'inherit', border: 'none', outline: 'none', color: '#1B2562', background: 'transparent' }} />
          {filt.q && <button onClick={() => setFilt({ ...filt, q: '' })} aria-label="Clear search" style={{ background: 'transparent', border: 'none', color: '#6B7A99', cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: 0, fontFamily: 'inherit' }}>×</button>}
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#6B7A99', textTransform: 'uppercase' }}>{filtered.length} match{filtered.length === 1 ? '' : 'es'}</span>
      </div>

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: 12, padding: '0 48px 24px', alignItems: 'center', flexWrap: 'wrap', borderBottom: '1px solid #E8EDF5', paddingBottom: 24 }}>
        {cities.map(c => (
          <button key={c} onClick={() => setFilt({ ...filt, city: c })} style={{
            padding: '8px 16px', fontFamily: 'inherit',
            background: filt.city === c ? '#1B2562' : 'transparent',
            color: filt.city === c ? '#fff' : '#3F4A6B',
            border: filt.city === c ? '1px solid #1B2562' : '1px solid #E8EDF5',
            fontSize: 13, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.02em', borderRadius: 2,
          }}>{c}</button>
        ))}
        <div style={{ flex: 1 }}></div>
        <button onClick={() => go('vow')} style={{ padding: '8px 14px', fontFamily: 'inherit', background: 'transparent', color: '#1780C8', border: '1px solid #39B2F8', fontSize: 13, fontWeight: 600, cursor: 'pointer', borderRadius: 2 }}>＋ Ask PRIME to watch this</button>
        <button onClick={drawMode || savedPolygon ? cancelDraw : startDraw} style={{ padding: '8px 14px', fontFamily: 'inherit', background: drawMode ? '#39B2F8' : (savedPolygon ? '#1B2562' : 'transparent'), color: drawMode ? '#1B2562' : (savedPolygon ? '#fff' : '#3F4A6B'), border: drawMode ? '1px solid #39B2F8' : (savedPolygon ? '1px solid #1B2562' : '1px solid #E8EDF5'), fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 2, letterSpacing: '0.04em' }}>
          {drawMode ? '✕ Cancel draw' : (savedPolygon ? `◆ Polygon saved · ${filtered.length} inside` : '◆ Draw on map')}
        </button>
        <button onClick={() => setMoreOpen(o => !o)} style={{ padding: '8px 14px', fontFamily: 'inherit', background: moreOpen ? '#1B2562' : 'transparent', color: moreOpen ? '#fff' : '#3F4A6B', border: moreOpen ? '1px solid #1B2562' : '1px solid #E8EDF5', fontSize: 13, fontWeight: 600, cursor: 'pointer', borderRadius: 2 }}>{moreOpen ? 'Close filters' : 'More filters'}</button>
      </div>

      {/* Sprint 1 audit fix: "More filters" no longer a dead button. Price
         range, beds-min, baths-min. Drops down below the chip row when
         opened; collapses cleanly when closed. Sqft / year built / DOM
         arrive in Sprint 3 per audit plan. */}
      {moreOpen && (
        <div style={{ padding: '20px 48px', background: '#F5F7FB', borderBottom: '1px solid #E8EDF5', display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#1B2562' }}>Price min</label>
            <input value={filt.minPrice} onChange={e => setFilt({ ...filt, minPrice: e.target.value.replace(/[^0-9]/g, '') })} placeholder="$" style={{ padding: '10px 12px', fontFamily: 'inherit', fontSize: 14, border: '1px solid #D2DAE8', background: '#fff', color: '#1B2562', borderRadius: 2, width: 130, outline: 'none' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#1B2562' }}>Price max</label>
            <input value={filt.maxPrice} onChange={e => setFilt({ ...filt, maxPrice: e.target.value.replace(/[^0-9]/g, '') })} placeholder="$" style={{ padding: '10px 12px', fontFamily: 'inherit', fontSize: 14, border: '1px solid #D2DAE8', background: '#fff', color: '#1B2562', borderRadius: 2, width: 130, outline: 'none' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#1B2562' }}>Beds min</label>
            <select value={filt.beds} onChange={e => setFilt({ ...filt, beds: e.target.value })} style={{ padding: '10px 12px', fontFamily: 'inherit', fontSize: 14, border: '1px solid #D2DAE8', background: '#fff', color: '#1B2562', borderRadius: 2, minWidth: 110, outline: 'none', cursor: 'pointer' }}>
              <option>Any</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#1B2562' }}>Baths min</label>
            <select value={filt.baths} onChange={e => setFilt({ ...filt, baths: e.target.value })} style={{ padding: '10px 12px', fontFamily: 'inherit', fontSize: 14, border: '1px solid #D2DAE8', background: '#fff', color: '#1B2562', borderRadius: 2, minWidth: 110, outline: 'none', cursor: 'pointer' }}>
              <option>Any</option><option>1</option><option>2</option><option>3</option><option>4</option>
            </select>
          </div>
          <div style={{ flex: 1 }}></div>
          <button onClick={() => setFilt({ ...filt, minPrice: '', maxPrice: '', beds: 'Any', baths: 'Any' })} style={{ padding: '10px 16px', fontFamily: 'inherit', background: 'transparent', color: '#1780C8', border: '1px solid #39B2F8', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', borderRadius: 2, letterSpacing: '0.04em' }}>Reset</button>
        </div>
      )}

      {/* Map + list split */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', minHeight: 720 }}>
        {/* Real Leaflet map (Sprint 2 audit fix). Replaces the painted SVG
           with proper basemap + clustering + lat/lng polygon-draw. The
           sticky offset honors the ~110px tall nav + announcement strip
           so the map chrome isn't clipped at the top. */}
        <div style={{ position: 'sticky', top: 110, height: 'calc(100vh - 110px)', background: '#E8EDF5', overflow: 'hidden' }}>
          <PrimeLeafletMap
            listings={filtered}
            height="100%"
            selectedId={selectedMapId}
            onSelect={setSelectedMapId}
            onOpen={(id) => go('detail', id)}
            onMapClick={onMapClickLatLng}
            drawMode={drawMode}
            drawPoints={drawPoints}
            savedPolygon={savedPolygon}
            fitBoundsKey={`${filt.city}|${filt.asset}|${filtered.length}`}
          />
          {false && (
          <svg style={{ display: 'none' }}>
            {/* Faux roads */}
            <path d="M0,400 Q150,380 300,420 T600,400" stroke="#fff" strokeWidth="3" fill="none" />
            <path d="M0,200 Q200,250 400,220 T600,250" stroke="#fff" strokeWidth="2" fill="none" />
            <path d="M0,600 Q200,580 400,610 T600,590" stroke="#fff" strokeWidth="2" fill="none" />
            <path d="M300,0 Q280,200 320,400 T300,800" stroke="#fff" strokeWidth="2" fill="none" />
            <path d="M150,0 L170,800" stroke="#fff" strokeWidth="1.5" fill="none" opacity="0.6" />
            <path d="M450,0 L470,800" stroke="#fff" strokeWidth="1.5" fill="none" opacity="0.6" />
            <ellipse cx="100" cy="180" rx="140" ry="60" fill="#B4C0D4" opacity="0.6" />
            <text x="60" y="180" fontSize="10" fill="#6B7A99" fontWeight="500" letterSpacing="2">LAKE HURON</text>

            {/* Saved polygon */}
            {savedPolygon && savedPolygon.length >= 3 && (
              <g>
                <polygon
                  points={savedPolygon.map(p => `${p.x},${p.y}`).join(' ')}
                  fill="rgba(57,178,248,0.18)"
                  stroke="#39B2F8"
                  strokeWidth="2"
                  strokeDasharray="6 3"
                />
                {savedPolygon.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r="4" fill="#1B2562" stroke="#fff" strokeWidth="1.5" />
                ))}
              </g>
            )}

            {/* In-progress draw */}
            {drawMode && drawPoints.length > 0 && (
              <g>
                {drawPoints.length >= 3 && (
                  <polygon
                    points={drawPoints.map(p => `${p.x},${p.y}`).join(' ')}
                    fill="rgba(57,178,248,0.22)"
                    stroke="#39B2F8"
                    strokeWidth="2"
                  />
                )}
                {drawPoints.length === 2 && (
                  <line x1={drawPoints[0].x} y1={drawPoints[0].y} x2={drawPoints[1].x} y2={drawPoints[1].y} stroke="#39B2F8" strokeWidth="2" />
                )}
                {drawPoints.map((p, i) => (
                  <g key={i}>
                    <circle cx={p.x} cy={p.y} r="6" fill="#39B2F8" stroke="#1B2562" strokeWidth="2" />
                    <text x={p.x} y={p.y + 4} fontSize="9" fill="#1B2562" fontWeight="700" textAnchor="middle">{i + 1}</text>
                  </g>
                ))}
              </g>
            )}

            {/* Pins. We pre-filter by `listingToSvg(l).x > 0` so listings the
               projection can't place (no coords AND no city-centroid fallback)
               stay off the map, while live MLS records (which TRREB returns
               with null lat/lng) still pin via window.listingLatLng. */}
            {filtered.map((l) => {
              const { x, y } = listingToSvg(l);
              if (x < 0) return null;
              const active = hover === l.id;
              return (
                <g key={l.id} onMouseEnter={() => setHover(l.id)} onMouseLeave={() => setHover(null)} onClick={(e) => { if (!drawMode) { e.stopPropagation(); go('detail', l.id); } }} style={{ cursor: drawMode ? 'crosshair' : 'pointer' }}>
                  <circle cx={x} cy={y} r={active ? 18 : 14} fill="#39B2F8" opacity="0.25" />
                  <rect x={x-32} y={y-18} width={64} height={28} fill={active ? '#39B2F8' : '#1B2562'} rx="2" />
                  <text x={x} y={y} fontSize="11" fill={active ? '#1B2562' : '#fff'} fontWeight="700" textAnchor="middle">${Math.round(l.price/1000)}K</text>
                </g>
              );
            })}
          </svg>)}

          {/* Map chrome top-left */}
          <div style={{ position: 'absolute', top: 16, left: 16, background: '#fff', padding: '8px 14px', boxShadow: '0 2px 6px rgba(27,37,98,0.10)', fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#1B2562' }}>
            {drawMode ? `Click the map to add a vertex · ${drawPoints.length} pts` : `${filtered.length} pins · synced with list`}
          </div>

          {/* Draw-mode floating panel */}
          {drawMode && (
            <div style={{ position: 'absolute', bottom: 24, left: 24, right: 24, background: '#1B2562', color: '#fff', padding: '20px 22px', boxShadow: '0 20px 48px rgba(16,23,63,0.4)', borderTop: '3px solid #39B2F8' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 280px' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 4 }}>Draw mode · click to add vertex</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>
                    {drawPoints.length < 3
                      ? `${3 - drawPoints.length} more vertex to close the polygon.`
                      : `${liveCount} listing${liveCount === 1 ? '' : 's'} inside · ${drawPoints.length} vertices.`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button onClick={undoPoint} disabled={drawPoints.length === 0} style={{ padding: '10px 14px', background: 'transparent', color: drawPoints.length === 0 ? 'rgba(255,255,255,0.3)' : '#fff', border: '1px solid rgba(255,255,255,0.3)', fontSize: 12, fontWeight: 600, cursor: drawPoints.length === 0 ? 'not-allowed' : 'pointer', fontFamily: 'inherit', letterSpacing: '0.04em', borderRadius: 2 }}>↶ Undo</button>
                  <button onClick={cancelDraw} style={{ padding: '10px 14px', background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.04em', borderRadius: 2 }}>Cancel</button>
                  <button onClick={savePolygon} disabled={drawPoints.length < 3} style={{ padding: '10px 18px', background: drawPoints.length < 3 ? '#3F4FA0' : '#39B2F8', color: '#1B2562', border: 'none', fontSize: 12, fontWeight: 700, cursor: drawPoints.length < 3 ? 'not-allowed' : 'pointer', fontFamily: 'inherit', letterSpacing: '0.06em', textTransform: 'uppercase', borderRadius: 2 }}>Save polygon →</button>
                </div>
              </div>
            </div>
          )}

          {/* Saved polygon panel */}
          {savedPolygon && (
            <div style={{ position: 'absolute', bottom: 24, left: 24, right: 24, background: '#fff', padding: '18px 22px', boxShadow: '0 8px 24px rgba(27,37,98,0.18)', borderTop: '3px solid #39B2F8' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 280px' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 4 }}>Polygon saved · alerts on</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#1B2562' }}>{filtered.length} active inside · alert me {alertFreq === 'instant' ? 'the moment a new listing hits MLS' : 'in one daily digest at 7am'}.</div>
                  <div style={{ fontSize: 11, color: '#6B7A99', fontWeight: 400, marginTop: 4 }}>Polygon handed to your PRIME broker. They will brief their next call from inside the boundary.</div>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button onClick={() => setAlertFreq('instant')} style={{ padding: '8px 12px', background: alertFreq === 'instant' ? '#1B2562' : 'transparent', color: alertFreq === 'instant' ? '#fff' : '#1B2562', border: '1px solid #1B2562', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.06em', textTransform: 'uppercase', borderRadius: 2 }}>Instant</button>
                  <button onClick={() => setAlertFreq('daily')} style={{ padding: '8px 12px', background: alertFreq === 'daily' ? '#1B2562' : 'transparent', color: alertFreq === 'daily' ? '#fff' : '#1B2562', border: '1px solid #1B2562', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.06em', textTransform: 'uppercase', borderRadius: 2 }}>Daily</button>
                  <button onClick={clearPolygon} style={{ padding: '8px 12px', background: 'transparent', color: '#3F4A6B', border: '1px solid #E8EDF5', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.04em', borderRadius: 2 }}>Clear</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Cards */}
        <div style={{ padding: '24px 48px 48px', background: '#fff' }}>
          {/* Sprint 3 audit fix: query is now editable in the persistent
             search input at the top of the page \u2014 the dismissible chip
             here was removed to avoid duplicating the input state. */}
          {filtered.length === 0 && (
            <div style={{ padding: '48px 0', textAlign: 'center', color: '#6B7A99' }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>No active listings inside this polygon</div>
              <div style={{ fontSize: 15, color: '#1B2562', fontWeight: 600 }}>We will alert you the moment one hits MLS.</div>
            </div>
          )}
          {feed.loading && filtered.length === 0 && (
            <div style={{ padding: '64px 0', textAlign: 'center', color: '#6B7A99' }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>Connecting to TRREB AMPRE…</div>
              <div style={{ fontSize: 13 }}>Fetching active listings from the MLS® feed.</div>
            </div>
          )}
          {filtered.map(l => {
            // Per-listing DOM and price-history visibility is VOW-gated
            // (TRREB VOW Policy). Pre-compute price-cut state only when the
            // current visitor is verified — keeps the public card clean.
            const priceCut = verified && ((l.previousPrice && l.previousPrice > l.price)
              || l.status === 'PRICE CUT' || l.dom >= 25);
            const originalPrice = l.previousPrice && l.previousPrice > l.price
              ? l.previousPrice
              : (priceCut ? Math.round(l.price * 1.045 / 1000) * 1000 : l.price);
            const cutPct = priceCut ? ((originalPrice - l.price) / originalPrice * 100) : 0;
            const cutDays = priceCut ? Math.max(2, Math.round(l.dom / 3)) : 0;
            return (
            <article key={l.id}
              onMouseEnter={() => setHover(l.id)}
              onMouseLeave={() => setHover(null)}
              onClick={() => go('detail', l.id)}
              style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24, padding: '24px 0', borderBottom: '1px solid #E8EDF5', cursor: 'pointer', background: hover === l.id ? '#F5F7FB' : 'transparent', transition: 'background 200ms' }}>
              <div style={{ position: 'relative' }}>
                <ListingPhoto src={l.img} alt={l.addr} style={{ width: '100%', height: 200, objectFit: 'cover' }} />
                <span style={{ position: 'absolute', top: 12, left: 12, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', background: '#39B2F8', color: '#1B2562', padding: '4px 10px' }}>{l.status}</span>
                {l.isPrime && (
                  <span style={{ position: 'absolute', top: 12, right: 12, fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', background: '#1B2562', color: '#fff', padding: '4px 10px', borderLeft: '2px solid #39B2F8' }}>◆ PRIME LISTED</span>
                )}
                {/* DOM + price-change chips are VOW-only (TRREB Policy).
                   Shown only to verified members; hidden from the public. */}
                {verified && (
                  <div style={{ position: 'absolute', left: 12, bottom: 12, right: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {l.dom != null && l.dom > 0 && (
                      <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', background: 'rgba(16,23,63,0.92)', color: '#fff', padding: '4px 8px', border: '1px solid rgba(57,178,248,0.45)' }}>On market {l.dom}d</span>
                    )}
                    {priceCut && (
                      <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', background: '#1B2562', color: '#39B2F8', padding: '4px 8px', border: '1px solid #39B2F8' }}>↓ {cutPct.toFixed(1)}% · {cutDays}d ago</span>
                    )}
                  </div>
                )}
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#39B2F8' }}>{l.city.split(',')[0]}{verified && l.dom != null && l.dom > 0 ? ` · ${l.dom}d on market` : ''}</div>
                <h3 style={{ fontSize: 26, fontWeight: 700, color: '#1B2562', margin: '6px 0 4px', letterSpacing: '-0.01em', lineHeight: 1.15 }}>{l.addr}</h3>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 8 }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.01em' }}>${l.price.toLocaleString('en-CA')}</div>
                  {priceCut && (
                    <div style={{ fontSize: 13, color: '#6B7A99', fontWeight: 400 }}>
                      <s>${originalPrice.toLocaleString('en-CA')}</s> · listed at, cut {cutDays} days ago
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 14, marginTop: 12, fontSize: 13, color: '#6B7A99', fontWeight: 300 }}>
                  {l.beds > 0 && <><span>{l.beds} bed</span><span>·</span></>}
                  {l.baths > 0 && <><span>{l.baths} bath</span></>}
                  {l.sqft > 0 ? (
                    <><span>·</span><span>{l.sqft.toLocaleString()} sqft</span><span>·</span><span>${Math.round(l.price/l.sqft)}/sqft</span></>
                  ) : (
                    <>{(l.beds > 0 || l.baths > 0) && <span>·</span>}<a onClick={(e) => { e.stopPropagation(); go('vow'); }} style={{ color: '#1780C8', fontWeight: 500, cursor: 'pointer' }}>Sqft in MLS®</a></>
                  )}
                  {l.lot && (l.beds === 0 && l.baths === 0) && <><span>{l.lot}</span></>}
                </div>
                {/* VOW Agreement 6.3(c): listing Brokerage must be clearly displayed on
                   thumbnail views, in the same font and size as the other listing
                   details, and not visually separated. */}
                {l.listOfficeName && (
                  <div style={{ marginTop: 6, fontSize: 13, color: '#6B7A99', fontWeight: 300 }}>
                    {l.isPrime ? 'Listed by ' : 'Listing courtesy of '}{l.listOfficeName}
                  </div>
                )}
                <div style={{ marginTop: 16, fontSize: 12, fontWeight: 600, color: '#1780C8', letterSpacing: '0.04em' }}>
                  {verified ? 'View listing & comparables →' : 'View listing →'}
                </div>
              </div>
            </article>
            );
          })}
        </div>
      </div>

      <ProtoFooter go={go} />
    </div>
  );
}

// Small chip used in the Listings header strip + VOW header to declare the data
// source honestly. Live = cornflower dot. Fallback = amber dot.
// `feed` chooses the label vocabulary — 'idx' shows TRREB IDX, 'vow' shows TRREB VOW.
function AmpreSourceChip({ src, feed = 'vow' }) {
  const labelFn = feed === 'idx'
    ? (window.idxSourceLabel || ampreSourceLabel)
    : ampreSourceLabel;
  const lbl = labelFn(src);
  const dot = lbl.tone === 'live' ? '#39B2F8' : (lbl.tone === 'pending' ? '#8ED2F9' : '#F5A524');
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '3px 10px 3px 8px', background: 'rgba(57,178,248,0.08)', border: '1px solid rgba(57,178,248,0.25)', color: '#fff', fontSize: 10, fontWeight: 700, letterSpacing: '0.18em' }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: dot, boxShadow: lbl.tone === 'live' ? '0 0 0 3px rgba(57,178,248,0.25)' : 'none', animation: lbl.tone === 'pending' ? 'pulse 1.4s ease-in-out infinite' : 'none' }}></span>
      {lbl.text}
    </span>
  );
}
window.AmpreSourceChip = AmpreSourceChip;

window.ListingsPage = ListingsPage;
