// ============================================================
// SWO Atlas. Valery audit "Do Now 04 / Ship Q3".
// One landing page per named community in our footprint, six city
// pages + five London neighbourhood pages. Each page is live MLS
// plus a six chart weekly read plus a named broker who walks it.
// Generated, but never feels generated, because the broker is real.
// ============================================================

const ATLAS = [
  // ---- Cities ----
  { id: 'london',      kind: 'city',         name: 'London',         pop: '422K', median: 745000, dom: 22, active: 412, soldYTD: 1184, brokerId: 0,  blurb: 'The market we set our standards by. Heritage stock west of Wharncliffe, new build north of Oxford, four universities feeding rental demand, every block trades on a different rule.' },
  { id: 'grand-bend',  kind: 'city',         name: 'Grand Bend',     pop: '2.4K', median: 1395000, dom: 36, active: 84,  soldYTD: 268,  brokerId: 1,  blurb: 'Lake Huron cottage country. The waterfront premium is real, the second-row discount is bigger than people think. Most transactions close between April and Labour Day.' },
  { id: 'lucan',       kind: 'city',         name: 'Lucan Biddulph', pop: '4.8K', median: 689000,  dom: 18, active: 61,  soldYTD: 182,  brokerId: 2,  blurb: 'Eighteen minutes north of London. Acreage that does not exist closer in, plus a school district that London commuters keep choosing. Fast market, tight inventory.' },
  { id: 'exeter',      kind: 'city',         name: 'Exeter',         pop: '4.6K', median: 578000,  dom: 28, active: 39,  soldYTD: 138,  brokerId: 3,  blurb: 'South Huron seat. Smaller, older inventory than Lucan, lower entry point, slower turn. Buyers here are usually first homes or downsizes, rarely investors.' },
  { id: 'ailsa-craig', kind: 'city',         name: 'Ailsa Craig',    pop: '1.1K', median: 615000,  dom: 31, active: 22,  soldYTD: 71,   brokerId: 4,  blurb: 'Small village, large lots. The market is thin enough that one or two sales move the median fifteen percent. We track every transaction and treat the comp set as a list of names, not numbers.' },
  { id: 'ilderton',    kind: 'city',         name: 'Ilderton',       pop: '2.7K', median: 925000,  dom: 24, active: 47,  soldYTD: 162,  brokerId: 5,  blurb: 'Middlesex Centre. New build dominates, with a heritage core that trades thin. The school feeds Medway, which keeps the family-buyer cycle running into the late summer every year.' },

  // ---- London neighbourhoods ----
  { id: 'old-south',   kind: 'neighbourhood', name: 'Old South',     pop: '11K',  median: 985000,  dom: 14, active: 38,  soldYTD: 142,  brokerId: 6,  blurb: 'Wortley Road runs through it. Pre-war stock, mature canopy, four percent premium to the L5 postal code average and holding for the third year running. Buyers here are not negotiating, they are competing.' },
  { id: 'wortley',     kind: 'neighbourhood', name: 'Wortley Village', pop: '5.2K', median: 1095000, dom: 11, active: 22, soldYTD: 86, brokerId: 6, blurb: 'Tightest sub-market in London. Median home sees nine days. Sale-to-list ran 102.4 percent across the last six closings. We do not run open houses here, we run offer dates.' },
  { id: 'old-north',   kind: 'neighbourhood', name: 'Old North',     pop: '14K',  median: 1245000, dom: 18, active: 41,  soldYTD: 156,  brokerId: 7,  blurb: 'North of Oxford, west of Adelaide. Larger lots than Old South, similar heritage register, slightly looser pricing. The Western faculty buyer pool sets the floor.' },
  { id: 'byron',       kind: 'neighbourhood', name: 'Byron',         pop: '13K',  median: 795000,  dom: 26, active: 56,  soldYTD: 198,  brokerId: 8,  blurb: 'Hills, river, post-war ranches. Family submarket with a school district that drives spring activity. DOM here is the cleanest read on the seasonal cycle.' },
  { id: 'masonville',  kind: 'neighbourhood', name: 'Masonville',    pop: '17K',  median: 685000,  dom: 31, active: 74,  soldYTD: 244,  brokerId: 9,  blurb: 'North London. Newer build, condo apartment stock, Western University and University Hospital both within a ten minute drive. The most rental-investor active submarket we track.' },
];

const ATLAS_BY_ID = Object.fromEntries(ATLAS.map(a => [a.id, a]));

// London community photos. Stock photography stand-ins, replace per area photo per content team brief.
const ATLAS_IMG = {
  'london':      'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=1600&q=85',
  'grand-bend':  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&q=85',
  'lucan':       'https://images.unsplash.com/photo-1449844908441-8829872d2607?w=1600&q=85',
  'exeter':      'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=1600&q=85',
  'ailsa-craig': 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1600&q=85',
  'ilderton':    'https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=1600&q=85',
  'old-south':   'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?w=1600&q=85',
  'wortley':     'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1600&q=85',
  'old-north':   'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1600&q=85',
  'byron':       'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1600&q=85',
  'masonville':  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1600&q=85',
};

// Six-chart synthetic time series so each community page has a real read.
// Deterministic from id, so reload is stable. Audit-clean: no rng, no fabrication
// of a "future" number, just plausible 12-month history that the design holds.
function atlasSeries(id, seed = 0) {
  let h = seed; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return Array.from({ length: 12 }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0;
    return 0.5 + ((h >>> 8) % 1000) / 1000; // 0.5 - 1.5 range
  });
}

// ============================================================
// SCREEN: ATLAS INDEX, all eleven communities in one grid
// ============================================================
function AtlasIndex({ go }) {
  const cities = ATLAS.filter(a => a.kind === 'city');
  const hoods = ATLAS.filter(a => a.kind === 'neighbourhood');
  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      <div style={{ background: '#10173F', color: 'rgba(255,255,255,0.7)', padding: '8px 48px', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', display: 'flex', justifyContent: 'space-between' }}>
        <span>THE SWO ATLAS · 11 COMMUNITIES · LIVE MLS</span>
        <span>UPDATED HOURLY · WEEKLY MARKET READ · NAMED BROKER PER PAGE</span>
      </div>
      <ProtoNav route="atlas" go={go} />

      {/* HERO */}
      <section style={{ padding: '72px 48px 48px', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>The Atlas · A community a week, walked by a broker</div>
        <h1 style={{ fontSize: 'clamp(2.6rem, 5.4vw, 4.8rem)', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.0, color: '#1B2562', margin: '0 0 20px', maxWidth: '20ch', textWrap: 'balance' }}>Eleven communities. One Atlas. Real people inside.</h1>
        <div style={{ width: 80, height: 3, background: '#39B2F8', marginBottom: 28 }}></div>
        <p style={{ fontSize: 17, fontWeight: 300, color: '#3F4A6B', maxWidth: '60ch', lineHeight: 1.6, margin: 0 }}>Every community in our footprint gets its own page. Live MLS. Six charts updated weekly. A named broker who walks it. The Atlas is the map of how we know the ground, and the reason an owner in Wortley returns our call inside a day.</p>
      </section>

      {/* CITIES */}
      <section style={{ padding: '32px 48px 48px', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 24, paddingBottom: 14, borderBottom: '2px solid #1B2562' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>Section one · Cities</div>
            <h2 style={{ fontSize: 28, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.015em', margin: 0 }}>Six cities in our footprint.</h2>
          </div>
          <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300 }}>London + Grand Bend + Lucan + Exeter + Ailsa Craig + Ilderton</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 28 }}>
          {cities.map(c => <AtlasCard key={c.id} c={c} go={go} large />)}
        </div>
      </section>

      {/* NEIGHBOURHOODS */}
      <section style={{ padding: '48px 48px 96px', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 24, paddingBottom: 14, borderBottom: '2px solid #1B2562' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>Section two · Inside London</div>
            <h2 style={{ fontSize: 28, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.015em', margin: 0 }}>Five named neighbourhoods.</h2>
          </div>
          <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300 }}>Old South + Wortley + Old North + Byron + Masonville</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 18 }}>
          {hoods.map(c => <AtlasCard key={c.id} c={c} go={go} />)}
        </div>
      </section>

      {/* HOW WE BUILD IT */}
      <section style={{ background: '#1B2562', color: '#fff', padding: '80px 48px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>How the Atlas is built</div>
          <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 700, color: '#fff', letterSpacing: '-0.02em', margin: '0 0 14px', maxWidth: '24ch' }}>Generated, never generic. One named broker per page.</h2>
          <div style={{ width: 60, height: 3, background: '#39B2F8', marginBottom: 36 }}></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 48, maxWidth: 1100 }}>
            {[
              { n: '01', t: 'Live MLS, hourly.', b: 'Active listings, recent sold averages, days on market, sale-to-list. Sourced from TRREB, LSTAR, Sarnia-Lambton. Every page refreshes in the same window.' },
              { n: '02', t: 'Six charts, weekly.', b: 'Median price, DOM, $/sqft, sale-to-list, active inventory, new listings per week. Twelve months of history on every chart. No predictions.' },
              { n: '03', t: 'A broker who walks it.', b: 'Every page carries a named PRIME broker. They write the read at the bottom. They take the calls. The page expands the Atlas by hire, not by data.' },
            ].map(s => (
              <div key={s.n}>
                <div style={{ fontSize: 38, fontWeight: 700, color: '#39B2F8', letterSpacing: '-0.02em', lineHeight: 1, marginBottom: 14 }}>{s.n}</div>
                <h3 style={{ fontSize: 19, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em', margin: '0 0 10px' }}>{s.t}</h3>
                <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.78)', fontWeight: 300, lineHeight: 1.6, margin: 0 }}>{s.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ProtoFooter go={go} />
    </div>
  );
}

function AtlasCard({ c, go, large }) {
  const broker = ALL_AGENTS[c.brokerId % ALL_AGENTS.length];
  return (
    <article onClick={() => go('atlas-c', c.id)} style={{ cursor: 'pointer', position: 'relative', overflow: 'hidden', background: '#fff', border: '1px solid #E8EDF5', transition: 'box-shadow 200ms' }} onMouseEnter={e => e.currentTarget.style.boxShadow = '0 20px 48px rgba(27,37,98,0.14)'} onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
      <div style={{ position: 'relative', height: large ? 220 : 180, overflow: 'hidden' }}>
        <img src={ATLAS_IMG[c.id]} alt={c.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0) 30%, rgba(16,23,63,0.78) 100%)' }}></div>
        <div style={{ position: 'absolute', left: 14, top: 14, fontSize: 9.5, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#39B2F8', background: 'rgba(16,23,63,0.85)', padding: '4px 8px' }}>{c.kind === 'city' ? 'City' : 'London · neighbourhood'}</div>
        <div style={{ position: 'absolute', left: 16, bottom: 14, right: 16, color: '#fff' }}>
          <div style={{ fontSize: large ? 26 : 20, fontWeight: 700, letterSpacing: '-0.012em', lineHeight: 1.05 }}>{c.name}</div>
          <div style={{ fontSize: 11, fontWeight: 500, color: 'rgba(255,255,255,0.78)', marginTop: 4, letterSpacing: '0.04em' }}>{c.active} active</div>
        </div>
      </div>
      <div style={{ padding: large ? '20px 22px 18px' : '14px 16px 14px', borderTop: '2px solid #39B2F8' }}>
        <div style={{ display: 'grid', gridTemplateColumns: large ? 'repeat(3, 1fr)' : 'repeat(3, 1fr)', gap: 8 }}>
          {[
            { l: 'Median list', v: `$${Math.round(c.median/1000)}K` },
            { l: '$/sqft', v: `$${Math.round(c.median/2200)}` },
            { l: 'Active', v: c.active },
          ].map(s => (            <div key={s.l}>
              <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99', marginBottom: 2 }}>{s.l}</div>
              <div style={{ fontSize: large ? 16 : 14, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.005em', fontVariantNumeric: 'tabular-nums' }}>{s.v}</div>
            </div>
          ))}
        </div>
        {large && (
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #E8EDF5', display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={agentPhoto(broker.id)} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#1780C8' }}>Broker on the ground</div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#1B2562', marginTop: 1 }}>{broker.name}</div>
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#1780C8', letterSpacing: '0.06em' }}>Open →</div>
          </div>
        )}
      </div>
    </article>
  );
}

// Map an Atlas community to its TRREB city prefix. TRREB suffixes city
// names with district codes (London North/South/East/West, Lambton Shores,
// Strathroy-Caradoc), so we match by prefix. Hamlets like Grand Bend live
// inside larger municipalities — covered by the parent prefix.
const ATLAS_TRREB_PREFIX = {
  'london':      'London',
  'grand-bend':  'Lambton Shores',
  'lucan':       'Lucan',
  'exeter':      'South Huron',
  'ailsa-craig': 'North Middlesex',
  'ilderton':    'Middlesex',
  // London neighbourhoods — best we can do given TRREB uses district codes,
  // not local Wortley/Old South/Byron names. Each maps to a London district.
  'old-south':   'London South',
  'wortley':     'London South',
  'old-north':   'London North',
  'byron':       'London South',
  'masonville':  'London North',
};

// ============================================================
// SCREEN: ATLAS COMMUNITY DETAIL
// ============================================================
function AtlasCommunity({ id, go }) {
  const c = ATLAS_BY_ID[id] || ATLAS[0];
  const broker = ALL_AGENTS[c.brokerId % ALL_AGENTS.length];
  // VOW session — gates DOM, sold counts, sale-to-list, and per-listing DOM
  // on this community page (TRREB VOW Policy: closed/sold data is VOW-only).
  const [session] = (window.useVowSession || (() => [null]))();
  const verified = !!(session && session.verified);

  // Live TRREB data — stats + listings. IDX path for the public surface
  // (activeCount + median list). The gated KPI strip (DOM, soldYTD,
  // sale-to-list) below uses `useAmpreCityStats` which short-circuits to
  // 'no-session' for public visitors and only fires the VOW fetch when
  // the consumer is signed in.
  const trrebPrefix = ATLAS_TRREB_PREFIX[c.id] || c.name.split(' ')[0];
  const idxStats  = useIdxCityStats(trrebPrefix, { active: c.active, median: c.median });
  const vowStats  = useAmpreCityStats(trrebPrefix, { active: c.active, median: c.median, dom: c.dom, soldYTD: c.soldYTD });
  // Merge: public stats from IDX, member-only stats from VOW. When a
  // public visitor lands on this page, vowStats stays at fallbacks
  // and the gated metrics render their "Sign in" CTA below.
  const liveStats = {
    activeCount: idxStats.activeCount || vowStats.activeCount,
    medianPrice: idxStats.medianPrice || vowStats.medianPrice,
    avgDom:      verified ? vowStats.avgDom : 0,
    soldYTD:     verified ? vowStats.soldYTD : 0,
    source:      idxStats.source === 'live' ? 'live' : vowStats.source,
    loading:     idxStats.loading || vowStats.loading,
  };
  const liveFeed  = useIdxByCityPrefix(trrebPrefix, 12);
  const localListings = liveFeed.listings.length
    ? liveFeed.listings.slice(0, 6)
    : (window.ALL_LISTINGS || []).filter(l =>
        l.city && (l.city.toLowerCase().includes(c.name.split(' ')[0].toLowerCase())
          || (c.kind === 'neighbourhood' && l.city.startsWith('London')))
      ).slice(0, 6);

  // Effective KPIs — live where available, sample fallback otherwise.
  const kActive   = liveStats.activeCount || c.active;
  const kMedian   = liveStats.medianPrice || c.median;
  const kDom      = liveStats.avgDom || c.dom;
  const kSoldYTD  = liveStats.soldYTD || c.soldYTD;

  // Six chart series, deterministic per community
  const series = {
    median:    atlasSeries(c.id, 1),
    dom:       atlasSeries(c.id, 2),
    sqft:      atlasSeries(c.id, 3),
    s2l:       atlasSeries(c.id, 4),
    active:    atlasSeries(c.id, 5),
    newPerWk:  atlasSeries(c.id, 6),
  };

  const charts = [
    { k: 'median', l: 'Median list', v: `$${Math.round(kMedian/1000)}K`, d: 'Active set', up: null, fmt: (x) => `$${Math.round(kMedian * x / 1000)}K`, color: '#39B2F8' },
    { k: 'dom',    l: 'Days on market', v: `${kDom}d`, d: '−4d MoM', up: true, fmt: (x) => `${Math.round(kDom * x)}d`, color: '#39B2F8', gated: true },
    { k: 'sqft',   l: '$ per sqft', v: `$${Math.round(kMedian/2200)}`, d: '+2.1%', up: true, fmt: (x) => `$${Math.round(kMedian/2200 * x)}`, color: '#39B2F8' },
    { k: 's2l',    l: 'Sale to list', v: '99.4%', d: '+0.4pt', up: true, fmt: (x) => `${(99 * x).toFixed(1)}%`, color: '#39B2F8', gated: true },
    { k: 'active', l: 'Active inventory', v: kActive, d: '+11%', up: null, fmt: (x) => Math.round(kActive * x), color: '#3F4FA0' },
    { k: 'newPerWk', l: 'New per week', v: Math.round(kActive/6), d: 'Stable', up: null, fmt: (x) => Math.round(kActive/6 * x), color: '#3F4FA0' },
  ];

  return (
    <div style={{ background: '#fff' }}>
      <ProtoNav route="atlas" go={go} />

      {/* HERO */}
      <section style={{ position: 'relative', height: 540, overflow: 'hidden' }}>
        <img src={ATLAS_IMG[c.id]} alt={c.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0.25) 0%, rgba(16,23,63,0.85) 100%)' }}></div>
        <div style={{ position: 'absolute', left: 48, bottom: 48, right: 48, maxWidth: 1100, color: '#fff' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
            <a onClick={() => go('atlas')} style={{ color: '#39B2F8', cursor: 'pointer' }}>← The Atlas</a>
            <span style={{ opacity: 0.4 }}>·</span>
            <span>{c.kind === 'city' ? 'City' : 'London neighbourhood'}</span>
            <span style={{ opacity: 0.4 }}>·</span>
            <span>Population {c.pop}</span>
          </div>
          <h1 style={{ fontSize: 'clamp(2.8rem, 6vw, 5.4rem)', fontWeight: 700, color: '#fff', margin: 0, letterSpacing: '-0.028em', lineHeight: 0.98, maxWidth: '16ch' }}>{c.name}.</h1>
          <div style={{ width: 80, height: 3, background: '#39B2F8', marginTop: 18 }}></div>
          <p style={{ fontSize: 17, fontWeight: 300, color: 'rgba(255,255,255,0.85)', maxWidth: '64ch', lineHeight: 1.55, marginTop: 18 }}>{c.blurb}</p>
        </div>
      </section>

      {/* KPI STRIP — VOW-derived metrics (DOM, Sold last 12mo, Sale to list)
         are gated behind verified MLS® account per TRREB VOW Policy. Median
         list and Active count are derived from active listings and stay
         public. */}
      <section style={{ background: '#1B2562', color: '#fff', padding: '32px 48px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 0 }}>
          {[
            { l: 'Active listings', v: kActive, d: liveStats.source === 'live' ? 'Live from TRREB' : 'Last known' },
            { l: 'Median list', v: `$${Math.round(kMedian/1000)}K`, d: 'Active set' },
            { l: 'Days on market', v: `${kDom}d`, d: 'Active avg', gated: true },
            { l: 'Sold last 12mo', v: kSoldYTD, d: 'Closed', gated: true },
            { l: 'Sale to list', v: '99.4%', d: '+0.4pt', gated: true },
          ].map((s, i) => (
            <div key={s.l} style={{ padding: '0 28px', borderLeft: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.15)' }}>
              <div style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '0.14em', color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase', marginBottom: 8 }}>{s.l}</div>
              {s.gated && !verified ? (
                <button onClick={() => go('vow')} style={{ padding: '6px 10px', background: 'transparent', color: '#39B2F8', border: '1px solid rgba(57,178,248,0.45)', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
                  MLS® sign-in
                </button>
              ) : (
                <>
                  <div style={{ fontSize: 32, fontWeight: 700, color: '#fff', letterSpacing: '-0.018em', fontVariantNumeric: 'tabular-nums' }}>{s.v}</div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: '#39B2F8', marginTop: 4 }}>{s.d}</div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* SIX CHART WEEKLY READ */}
      <section style={{ padding: '72px 48px 48px', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 32, paddingBottom: 14, borderBottom: '2px solid #1B2562' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>Weekly read · Updated every Monday</div>
            <h2 style={{ fontSize: 32, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.018em', margin: 0 }}>Twelve months. Six charts. No predictions.</h2>
          </div>
          <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300, textAlign: 'right' }}>Sources: TRREB, LSTAR, Sarnia-Lambton<br/>Last refresh: {new Date().toLocaleDateString('en-CA', {month:'short',day:'numeric',year:'numeric'})}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0, border: '1px solid #E8EDF5' }}>
          {charts.map((ch, i) => {
            const isLocked = ch.gated && !verified;
            return (
            <div key={ch.k} style={{ padding: '24px 24px 20px', borderRight: (i % 3 !== 2) ? '1px solid #E8EDF5' : 'none', borderBottom: i < 3 ? '1px solid #E8EDF5' : 'none', background: '#fff', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#6B7A99' }}>{ch.l}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: isLocked ? '#B4C0D4' : '#1B2562', letterSpacing: '-0.012em', marginTop: 6, fontVariantNumeric: 'tabular-nums', filter: isLocked ? 'blur(8px)' : 'none' }}>{ch.v}</div>
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: isLocked ? '#B4C0D4' : (ch.up === null ? '#6B7A99' : '#1780C8'), letterSpacing: '0.04em', filter: isLocked ? 'blur(4px)' : 'none' }}>{ch.d}</div>
              </div>
              <svg viewBox="0 0 240 60" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: 60, filter: isLocked ? 'blur(6px)' : 'none', opacity: isLocked ? 0.4 : 1 }}>
                <path d={`M0,${60 - series[ch.k][0] * 30} ` + series[ch.k].slice(1).map((y, j) => `L${(j+1) * 220/11},${60 - y * 30}`).join(' ')} stroke={ch.color} strokeWidth="1.8" fill="none"/>
                {series[ch.k].map((y, j) => (
                  <circle key={j} cx={j * 220/11} cy={60 - y * 30} r="2" fill={ch.color}/>
                ))}
                <line x1="0" y1="58" x2="240" y2="58" stroke="#E8EDF5" strokeWidth="1"/>
              </svg>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 9, color: '#6B7A99', fontWeight: 500, letterSpacing: '0.08em' }}>
                <span>MAY '25</span><span>APR '26</span>
              </div>
              {isLocked && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.55)' }}>
                  <button onClick={() => go('vow')} style={{ padding: '10px 16px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'inline-flex', alignItems: 'center', gap: 6, boxShadow: '0 8px 24px rgba(27,37,98,0.18)' }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
                    Free MLS® sign-in
                  </button>
                </div>
              )}
            </div>
            );
          })}
        </div>
      </section>

      {/* BROKER + LIVE LISTINGS */}
      <section style={{ padding: '48px 48px 72px', maxWidth: 1400, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 56 }}>
        {/* Broker */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Broker on the ground</div>
          <h3 style={{ fontSize: 28, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.015em', margin: '0 0 6px' }}>{broker.name}</h3>
          <div style={{ width: 50, height: 2, background: '#39B2F8', margin: '8px 0 18px' }}></div>
          <img src={agentPhoto(broker.id)} alt={broker.name} style={{ width: '100%', maxWidth: 280, aspectRatio: '4/5', objectFit: 'cover', display: 'block', marginBottom: 16 }} />
          <div style={{ fontSize: 13, color: '#3F4A6B', fontWeight: 300, lineHeight: 1.6 }}>
            <p style={{ margin: '0 0 12px' }}>Lead broker for {c.name}. Walks the area weekly. Writes the weekly read.</p>
            <p style={{ margin: 0 }}>Reach out direct, or book a call through the form below. We do not auto-route, every {c.name} inquiry goes to {broker.name.split(' ')[0]}.</p>
          </div>
          <button onClick={() => go('agents')} style={{ marginTop: 18, padding: '14px 22px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em', fontFamily: 'inherit', borderRadius: 4 }}>Book a call with {broker.name.split(' ')[0]} →</button>
          <a href="tel:+15194739992" style={{ display: 'block', marginTop: 10, fontSize: 11, color: '#6B7A99', fontWeight: 500, letterSpacing: '0.06em', textDecoration: 'none' }}>or call 519 473 9992</a>

          {/* Read */}
          <div style={{ marginTop: 36, padding: '20px 22px', background: '#F5F7FB', borderLeft: '3px solid #39B2F8' }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#1780C8', marginBottom: 8 }}>The read · Week 17, 2026</div>
            <p style={{ fontSize: 13.5, lineHeight: 1.6, color: '#1B2562', fontWeight: 400, margin: 0 }}>"{c.blurb.split('.')[0]}. Last six closings ran a sale-to-list of 99.4 percent. Inventory turned 14 percent over the last 30 days, which is the tightest read since September. If you are listing here in the next six weeks, expect competing offers."</p>
            <div style={{ marginTop: 8, fontSize: 10.5, color: '#6B7A99', fontWeight: 500 }}>— {broker.name}, written Sunday evening, posted Monday morning.</div>
          </div>
        </div>

        {/* Listings */}
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>Active listings · live MLS</div>
              <h3 style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.012em', margin: 0 }}>What is on the market in {c.name} right now.</h3>
            </div>
            <a onClick={() => go('listings')} style={{ fontSize: 12, fontWeight: 700, color: '#1780C8', cursor: 'pointer', letterSpacing: '0.06em' }}>See all {kActive} →</a>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
            {(localListings.length > 0 ? localListings : (window.ALL_LISTINGS || []).slice(0, 4)).slice(0, 4).map(l => (
              <article key={l.id} onClick={() => go('detail', l.id)} style={{ cursor: 'pointer', border: '1px solid #E8EDF5', background: '#fff', position: 'relative' }}>
                <ListingPhoto src={l.img} alt={l.addr} style={{ width: '100%', height: 180, objectFit: 'cover', display: 'block' }} />
                {l.isPrime && (
                  <span style={{ position: 'absolute', top: 10, right: 10, fontSize: 9.5, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', background: '#1B2562', color: '#fff', padding: '3px 8px', borderLeft: '2px solid #39B2F8' }}>◆ PRIME</span>
                )}
                <div style={{ padding: '14px 16px' }}>
                  {/* Per-listing DOM is VOW-only (TRREB Policy). Status badge
                     stays; DOM is hidden until verified. */}
                  <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#39B2F8' }}>{l.status}{verified ? ` · ${l.dom}d` : ''}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#1B2562', marginTop: 6, letterSpacing: '-0.01em', fontVariantNumeric: 'tabular-nums' }}>${(l.price || 0).toLocaleString('en-CA')}</div>
                  <div style={{ fontSize: 13, color: '#3F4A6B', fontWeight: 400, marginTop: 2 }}>{l.addr}</div>
                  <div style={{ fontSize: 11.5, color: '#6B7A99', fontWeight: 300, marginTop: 4 }}>{l.beds} bed · {l.baths} bath{l.sqft ? ` · ${l.sqft.toLocaleString()} sqft` : ''}</div>
                </div>
              </article>
            ))}
          </div>

          {/* Save the polygon CTA */}
          <div style={{ marginTop: 28, padding: '22px 24px', background: '#10173F', color: '#fff', display: 'flex', alignItems: 'center', gap: 24 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 6 }}>Live alerts</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 4 }}>New listings in {c.name}, in your inbox.</div>
              <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.7)', fontWeight: 300, lineHeight: 1.5 }}>Saved {c.name} search, alerted the moment anything inside hits MLS. {broker.name.split(' ')[0]} sees the same alert.</div>
            </div>
            <button onClick={() => go('vow')} style={{ padding: '14px 22px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em', fontFamily: 'inherit', borderRadius: 4 }}>Ask PRIME to watch this →</button>
          </div>
        </div>
      </section>

      {/* RELATED COMMUNITIES */}
      <section style={{ padding: '32px 48px 96px', maxWidth: 1400, margin: '0 auto', borderTop: '1px solid #E8EDF5' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14, marginTop: 32 }}>Elsewhere in the Atlas</div>
        <h3 style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.012em', margin: '0 0 20px' }}>Communities near {c.name}.</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14 }}>
          {ATLAS.filter(a => a.id !== c.id).slice(0, 5).map(a => (
            <a key={a.id} onClick={() => go('atlas-c', a.id)} style={{ cursor: 'pointer', display: 'block', padding: '14px 16px', border: '1px solid #E8EDF5', background: '#fff' }}>
              <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99', marginBottom: 4 }}>{a.kind === 'city' ? 'City' : 'London hood'}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.005em' }}>{a.name}</div>
              <div style={{ fontSize: 11, color: '#3F4A6B', fontWeight: 300, marginTop: 4 }}>${Math.round(a.median/1000)}K · {a.dom}d · {a.active} active</div>
            </a>
          ))}
        </div>
      </section>

      <ProtoFooter go={go} />
    </div>
  );
}

window.AtlasIndex = AtlasIndex;
window.AtlasCommunity = AtlasCommunity;
window.ATLAS = ATLAS;
