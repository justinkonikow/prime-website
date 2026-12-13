// Consumer-first homepage. Designed for buyers + sellers landing cold.
// HomeMagazine is the brand-led editorial direction; this is the utility-led
// pragmatic direction, dominant search, value rails, market pulse, trust.

// SWO coverage organized by region and county. Each region lists the towns
// + hamlets PRIME actually services, plus the AMPRE City-field prefixes
// used to bucket live inventory into the region. This is the source of
// truth for the "Local experts, broad reach" section on the homepage and
// should evolve as the brokerage takes on listings in new municipalities.
//
// Town lists are written in the order a local would speak them (anchor
// town first, then satellites), not alphabetical, because the section is
// read as conversation, not lookup.
const SWO_REGIONS = [
  {
    id: 'london-middlesex',
    name: 'London + Middlesex',
    anchor: 'Home base',
    towns: ['London (North · South · East · West)', 'Ilderton', 'Lucan', 'Komoka', 'Strathroy', 'Mt Brydges', 'Ailsa Craig', 'Parkhill', 'Dorchester', 'Thorndale'],
    prefixes: ['London', 'Middlesex', 'Lucan', 'Strathroy', 'North Middlesex', 'Adelaide', 'Thames Centre', 'Southwest Middlesex'],
  },
  {
    id: 'lambton-lake',
    name: 'Lambton Shores + the Lake',
    anchor: 'Grand Bend to Sarnia',
    towns: ['Grand Bend', 'Forest', 'Thedford', 'Arkona', 'Sarnia', 'Plympton-Wyoming', 'Point Edward', 'Bright\u2019s Grove'],
    prefixes: ['Lambton Shores', 'Sarnia', 'Plympton'],
  },
  {
    id: 'huron-bruce',
    name: 'Huron + Bruce Coast',
    anchor: 'Bayfield to Kincardine',
    towns: ['Bayfield', 'Goderich', 'Kincardine', 'Exeter', 'Hensall', 'Zurich', 'Clinton', 'Seaforth', 'Brussels', 'Auburn'],
    prefixes: ['Bluewater', 'Goderich', 'South Huron', 'Huron East', 'Central Huron', 'North Huron', 'Ashfield', 'Howick', 'Morris', 'Kincardine'],
  },
  {
    id: 'elgin',
    name: 'Elgin County',
    anchor: 'St. Thomas to the lakeshore',
    towns: ['St. Thomas', 'Port Stanley', 'Aylmer', 'Belmont', 'Sparta', 'Dutton', 'Rodney', 'West Lorne'],
    prefixes: ['St. Thomas', 'Central Elgin', 'Aylmer', 'Bayham', 'Malahide', 'Dutton', 'West Elgin', 'Southwold'],
  },
  {
    id: 'chatham-kent',
    name: 'Chatham-Kent',
    anchor: 'Western reach',
    towns: ['Chatham', 'Wallaceburg', 'Tilbury', 'Blenheim', 'Ridgetown'],
    prefixes: ['Chatham-Kent'],
  },
  ...Object.entries(COUNTY_SCOPES).map(([name, prefixes]) => ({
    id: name.toLowerCase().replaceAll(' ', '-'), name, anchor: 'Explore the county',
    towns: prefixes, prefixes, community: name.toLowerCase().replaceAll(' ', '-'),
  })),
];

function HomeConsumer({ go }) {
  const [searchQ, setSearchQ] = React.useState('');
  // Sprint 1 audit fix: the query is no longer dropped on the floor.
  // Whatever the user typed (plus any chip-specified filters) flows through
  // to ListingsPage as initialParams. `q` lands in the persistent search
  // input on Listings; `city` / `asset` / `maxPrice` pre-apply the filter
  // chips. The Try chips below pass their own structured params, ignoring
  // the typed text so the chip's promise is what the buyer gets.
  const submitSearch = (overrides) => go('listings', null, overrides || { q: searchQ.trim() });

  // Live TRREB IDX feed (public, no consumer session required).
  // Pulls PRIME-listed first, then backfills with most recent SWO
  // inventory. The IDX hook returns IDX-safe records — `dom`,
  // `previousPrice`, and `originalPrice` are nulled out per PropTx
  // Best Practices §20-v (no field-level modification of VOW data on
  // the IDX side, so we don't surface those fields at all).
  const feed = usePublicHomeFeed();
  const allListings = feed.listings;
  const featured = allListings
    .slice(0, 6);
  // Anchor-city stats drive the market-pulse strip. IDX hooks return
  // activeCount + median only — soldYTD and avgDom are VOW-only data
  // and intentionally absent from the public surface.
  const totalActive=feed.count;
  const londonStats={medianPrice:0,source:'pending'};
  // soldYTD is VOW-only — kept absent from the public pulse strip.
  // PRIME-listed count for the public pulse strip. Derived from the live
  // feed's PRIME-detection so it tracks the brokerage's actual book.
  const primeCount = (feed.listings || []).filter(l => l.isPrime).length;

  return (
    <div style={hcStyles.page}>
      {/* Top utility bar */}
      <div style={hcStyles.topBar}>
        <span>SOUTHWESTERN ONTARIO · PRIME REAL ESTATE, BROKERAGE</span>
        <span style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <span style={{ color: '#39B2F8' }}>{feed.loading ? 'CONNECTING…' : feed.error ? 'SEARCH TEMPORARILY UNAVAILABLE' : `${(totalActive||0).toLocaleString()} PROVIDER MATCHES`}</span>
          <span>519 473 9992</span>
        </span>
      </div>
      <ProtoNav route="home" go={go} />

      {/* HERO, image w/ dominant search bar */}
      <section style={hcStyles.hero}>
        <img src="https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=2400&q=85" alt="" style={hcStyles.heroImg} />
        <div style={hcStyles.heroGrad} />
        <div style={hcStyles.heroContent}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 20 }}>PRIME Real Estate Brokerage · London + SWO</div>
          <h1 style={hcStyles.h1}>Find your next home in southwestern Ontario.</h1>
          <p style={hcStyles.lede}>Explore available properties across Southwestern Ontario, including Norfolk, Oxford and Perth counties. Search by address or area, or ask PRIME about a property you cannot find here.</p>

          {/* One-input search. The page does the cognition, not the user.
             Tabs + four selectors collapsed per Valery audit "Do Now 01". */}
          <div style={hcStyles.searchCardV2}>
            <div style={hcStyles.searchV2Row}>
              <div style={hcStyles.searchV2InputWrap}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}><circle cx="11" cy="11" r="7" stroke="#39B2F8" strokeWidth="1.8"/><path d="M20 20l-3.5-3.5" stroke="#39B2F8" strokeWidth="1.8" strokeLinecap="round"/></svg>
                <input aria-label="Search properties" value={searchQ} onChange={e => setSearchQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && submitSearch()} placeholder='Address, city or postal code' style={hcStyles.searchV2Input} />
              </div>
              <button onClick={() => submitSearch()} style={hcStyles.searchV2Btn}>Search →</button>
            </div>
            <div style={hcStyles.searchV2Chips}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#6B7A99', textTransform: 'uppercase', marginRight: 4 }}>Try</span>
              {[
                { label: 'London homes', warm: true, params: { city: 'London', asset:'residential' } },
                { label: 'Grand Bend area', params: { city: 'Grand Bend' } },
                { label: 'Lucan homes', params: { city: 'Lucan',asset:'residential' } },
              ].map(c => (
                <button key={c.label} onClick={() => submitSearch(c.params)} style={{ ...hcStyles.searchV2Chip, ...(c.warm ? hcStyles.searchV2ChipWarm : {}) }}>{c.label}</button>
              ))}
            </div>
            <div style={hcStyles.searchV2Meta}>
              <span>{totalActive ? totalActive.toLocaleString() : '—'} provider matches · fetched live</span>
              <span><b style={{ color: '#1780C8', fontWeight: 700 }}>Real MLS® data</b> · save searches in <a href="/account" onClick={e=>{e.preventDefault();go('vow');}} style={{ color: '#39B2F8', cursor: 'pointer', textDecoration: 'underline' }}>the property portal</a></span>
            </div>
          </div>
        </div>
      </section>

      {/* MAP SEARCH — "search by map" experience à la HouseSigma. Lives
         just under the hero so consumers can browse spatially without
         scrolling past the value tiles. */}
      <HomeMapSearch go={go} listings={allListings} loading={feed.loading} count={feed.count} error={feed.error} retry={feed.retry} />

      {/* MARKET PULSE STRIP — IDX-safe surface only. Sold counts and DOM
         averages were removed per PropTx Best Practices guidance: those
         metrics are VOW-only and live behind the MLS® Search sign-in. */}
      <section style={hcStyles.pulse}>
        <div style={hcStyles.pulseInner}>
          <div style={hcStyles.pulseEyebrow}>PROPERTY SEARCH · TRREB · {new Date().toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}</div>
          <div style={hcStyles.pulseGrid}>
            {[
              { l: 'Property search', v: 'MLS®', d: 'Public active listings', up: null },
              { l: 'Provider matches', v: totalActive ? totalActive.toLocaleString() : '—', d: 'Active status in covered areas', up: null },
              { l: 'PRIME', v: 'Local', d: 'Agents across the region', up: null },
              { l: 'Areas to explore', v: String(SWO_REGIONS.length), d: 'Across Southwestern Ontario', up: null },
              { l: 'Your next move', v: 'Let’s talk', d: '519 473 9992', up: null },
            ].map(s => (
              <div key={s.l} style={hcStyles.pulseStat}>
                <div style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '0.14em', color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase', marginBottom: 8 }}>{s.l}</div>
                <div style={{ fontSize: 30, fontWeight: 700, color: '#fff', letterSpacing: '-0.015em' }}>{s.v}</div>
                <div style={{ fontSize: 12, fontWeight: 500, color: s.up === null ? 'rgba(255,255,255,0.6)' : '#39B2F8', marginTop: 4 }}>{s.d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOUR VALUE TILES, Buy / Sell / Join / Brief */}
      <section style={hcStyles.tiles}>
        <div style={hcStyles.tileGrid}>
          {[
            { kicker: '01 · BUY', t: 'Search the MLS®.', body: 'Search active listings by location, price and property type. Connect with an agent for guidance.', cta: 'Browse listings', route: 'listings', bg: '#fff', accent: '#1B2562' },
            { kicker: '02 · SELL', t: "What's my home worth?", body: 'Request a valuation and discuss your property with PRIME. Share the address to start the conversation.', cta: 'Request a valuation', route: 'valuation', bg: '#1B2562', accent: '#39B2F8', dark: true },
            { kicker: '03 · MLS', t: 'Get property updates.', body: "Choose your criteria and set up property updates in PRIME’s existing portal.", cta: 'Set up listing alerts', route: 'vow', bg: '#fff', accent: '#1B2562' },
            { kicker: '04 · READ', t: 'Market Insights.', body: 'Read PRIME’s published articles or ask a local agent for a market update.', cta: 'Read the brief', route: 'brief', bg: '#10173F', accent: '#39B2F8', dark: true },
          ].map(t => (
            <div key={t.kicker} style={{ ...hcStyles.tile, background: t.bg, color: t.dark ? '#fff' : '#1B2562' }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: t.accent, textTransform: 'uppercase' }}>{t.kicker}</div>
              <div style={{ width: 36, height: 2, background: t.accent, margin: '14px 0 24px' }}></div>
              <h3 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.015em', margin: '0 0 14px', lineHeight: 1.15, color: t.dark ? '#fff' : '#1B2562' }}>{t.t}</h3>
              <p style={{ fontSize: 14.5, fontWeight: 300, lineHeight: 1.6, color: t.dark ? 'rgba(255,255,255,0.78)' : '#3F4A6B', margin: '0 0 28px' }}>{t.body}</p>
              <button onClick={() => go(t.route)} style={{ alignSelf: 'flex-start', padding: '12px 22px', background: t.dark ? '#39B2F8' : '#1B2562', color: t.dark ? '#1B2562' : '#fff', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>{t.cta} →</button>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED LISTINGS RAIL */}
      <section style={hcStyles.rail}>
        <div style={hcStyles.railHead}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase' }}>Just Listed · Featured</div>
            <h2 style={hcStyles.h2}>Six homes worth a walk-through.</h2>
            <div style={{ width: 60, height: 3, background: '#39B2F8', marginTop: 14 }}></div>
          </div>
          <a href="/listings" onClick={e=>{e.preventDefault();go('listings');}} style={hcStyles.railLink}>All {totalActive ? totalActive.toLocaleString() : ''} listings →</a>
        </div>
        <div style={hcStyles.railGrid}>
          {feed.loading && featured.length === 0 && [1,2,3,4,5,6].map(i => (
            <div key={i} style={{ ...hcStyles.listingCard, opacity: 0.5 }}>
              <div style={{ width: '100%', aspectRatio: '4/3', background: '#E8EDF5' }}></div>
              <div style={{ padding: '18px 0 4px' }}>
                <div style={{ height: 22, background: '#E8EDF5', width: '40%', marginBottom: 8 }}></div>
                <div style={{ height: 14, background: '#E8EDF5', width: '70%' }}></div>
              </div>
            </div>
          ))}
          {feed.error&&<p role="alert">Listings are temporarily unavailable. Please try the property search or call PRIME.</p>}{featured.map(l => (
            <article key={l.id} role="link" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')go('detail',l.id);}} onClick={() => go('detail', l.id)} style={hcStyles.listingCard}>
              <div style={{ position: 'relative', overflow: 'hidden' }}>
                <ListingPhoto src={l.img} alt={l.addr || l.address} style={hcStyles.listingImg} />
                <span style={hcStyles.listingBadge}>{l.status}</span>
                {l.isPrime && (
                  <span style={{ position: 'absolute', top: 12, right: 12, fontSize: 9.5, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', background: '#1B2562', color: '#fff', padding: '4px 9px', borderLeft: '2px solid #39B2F8' }}>◆ PRIME</span>
                )}
              </div>
              <div style={{ padding: '18px 0 4px' }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.01em' }}>{fmtPrice(l.price)}</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#1B2562', marginTop: 4 }}>{l.addr || l.address}</div>
                <div style={{ fontSize: 12, fontWeight: 300, color: '#6B7A99', marginTop: 2 }}>{l.city}</div>
                <div style={{ fontSize: 12, color: '#3F4A6B', fontWeight: 300, marginTop: 10, display: 'flex', gap: 10 }}>
                  <span>{l.beds ?? "—"} bd</span><span>·</span><span>{l.baths ?? "—"} ba</span>{l.sqft ? <><span>·</span><span>{l.sqft.toLocaleString()} sf</span></> : null}
                </div>
                {l.listOfficeName && !l.isPrime && (
                  // 6.3(c): listing Brokerage must be in the same font and size as
                  // the other Listing details and not visually separated. Matched
                  // to the meta row above (fontSize 12, weight 300, #6B7A99).
                  <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300, marginTop: 6 }}>Listing courtesy of {l.listOfficeName}</div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* REGIONAL COVERAGE
         Replaces the old "Six places we know cold" tile grid. The breadth
         IS the proof: every town we actually cover, grouped by region,
         each with the local team in the corner. */}
      <section style={hcStyles.coverage}>
        <div style={hcStyles.coverageHead}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase' }}>Coverage</div>
            <h2 style={hcStyles.h2Dark}>Local experts. Broad reach.</h2>
            <div style={{ width: 60, height: 3, background: '#39B2F8', marginTop: 14 }}></div>
          </div>
          <p style={hcStyles.coverageLede}>Rooted in London and serving Southwestern Ontario, including Norfolk, Oxford and Perth counties. Explore residential, commercial, farm and land, and recreational properties. Available listings depend on the connected feed; ask PRIME about properties you cannot find here.</p>
        </div>

        {/* Asset class strip */}
        <div style={hcStyles.assetStrip}>
          {[
            { name: 'Residential', sub: 'Heritage, infill, new build, condo' },
            { name: 'Commercial',  sub: 'Multi-use, retail, office, industrial' },
            { name: 'Farm & Land', sub: 'Cash crop, livestock, raw land, severance' },
            { name: 'Recreational', sub: 'Cottage, waterfront, seasonal, hobby' },
          ].map(a => (
            <div key={a.name} style={hcStyles.assetCell}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', letterSpacing: '-0.005em' }}>{a.name}</div>
              <div style={{ fontSize: 12.5, fontWeight: 300, color: 'rgba(255,255,255,0.62)', marginTop: 6 }}>{a.sub}</div>
            </div>
          ))}
        </div>

        {/* Region directory — each region listed with its towns and the
           local team in the corner. The list of towns is the proof of reach,
           the agent monograms are the proof of "we're actually there." */}
        <div style={hcStyles.regionList}>
          {SWO_REGIONS.map((r, i) => {
            return (
              <div role="link" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')go(r.community ? 'atlas-c' : 'atlas', r.community);}} key={r.id} onClick={() => go(r.community ? 'atlas-c' : 'atlas', r.community)} style={hcStyles.regionRow}>
                <div style={hcStyles.regionRowIndex}>{String(i + 1).padStart(2, '0')}</div>
                <div style={hcStyles.regionRowMain}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, flexWrap: 'wrap', marginBottom: 12 }}>
                    <h3 style={hcStyles.regionRowName}>{r.name}</h3>
                    <span style={hcStyles.regionRowAnchor}>{r.anchor}</span>
                  </div>
                  <div style={hcStyles.townList}>
                    {r.towns.map((t, j) => (
                      <React.Fragment key={t}>
                        {j > 0 && <span style={hcStyles.townSep}>·</span>}
                        <span style={hcStyles.townChip}>{t}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
                <div style={hcStyles.regionRowMeta}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>Explore this area</div>
                </div>
                <div style={hcStyles.regionRowArrow}>→</div>
              </div>
            );
          })}
        </div>

        {/* Coverage footer */}
        <div style={hcStyles.coverageFoot}>
          <span style={{ fontSize: 13, fontWeight: 300, color: 'rgba(255,255,255,0.7)' }}>Looking in another community? Ask us about local availability.</span>
          <button onClick={() => go('agents')} style={hcStyles.coverageBtn}>Talk to a PRIME agent →</button>
        </div>
      </section>

      {/* TRUST BAND */}
      <section style={hcStyles.trust}>
        <div style={hcStyles.trustGrid}>
          {[
            ['PRIME', 'real estate brokerage', 'southwestern Ontario'],
            [String(SWO_REGIONS.length), 'areas to explore', 'Across Southwestern Ontario'],
            ['Local', 'expert guidance', 'for your next move'],
            [totalActive ? totalActive.toLocaleString() : '—', 'provider matches', 'fetched live'],
          ].map(([n, l1, l2]) => (
            <div key={l1}>
              <div style={{ fontSize: 56, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.025em', lineHeight: 1 }}>{n}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#1B2562', marginTop: 10, letterSpacing: '0.02em' }}>{l1}</div>
              <div style={{ fontSize: 12, fontWeight: 300, color: '#6B7A99', marginTop: 2 }}>{l2}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA STRIP */}
      <section style={hcStyles.ctaStrip}>
        <div style={hcStyles.ctaInner}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase' }}>Talk to a human</div>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', fontWeight: 700, letterSpacing: '-0.02em', color: '#fff', margin: '14px 0 12px', lineHeight: 1.05 }}>Ready when you are.</h2>
            <p style={{ fontSize: 16, fontWeight: 300, color: 'rgba(255,255,255,0.78)', maxWidth: '52ch', lineHeight: 1.6, margin: 0 }}>Buying, selling, or exploring your options? Tell us your area and what you need. A PRIME agent will follow up on your inquiry.</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 240 }}>
            <button onClick={() => go('valuation')} style={{ padding: '16px 26px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>Get my home estimate →</button>
            <button onClick={() => go('agents')} style={{ padding: '16px 26px', background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', fontSize: 14, fontWeight: 600, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>Match me to an agent</button>
            <a href="tel:5194739992" style={{ marginTop: 4, fontSize: 12, fontWeight: 500, color: '#39B2F8', letterSpacing: '0.06em', textAlign: 'center', textDecoration: 'none' }}>or call 519 473 9992</a>
          </div>
        </div>
      </section>

      <ProtoFooter go={go} />
    </div>
  );
}

const hcStyles = {
  page: { background: '#fff', fontFamily: 'Avenir, sans-serif', color: '#1B2562' },
  topBar: { background: '#10173F', color: 'rgba(255,255,255,0.7)', padding: '8px 48px', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.18em', display: 'flex', justifyContent: 'space-between' },

  hero: { position: 'relative', minHeight: 720, overflow: 'hidden' },
  heroImg: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: 'brightness(0.65)' },
  heroGrad: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0.5) 0%, rgba(16,23,63,0.3) 40%, rgba(16,23,63,0.85) 100%)' },
  heroContent: { position: 'relative', padding: '96px 48px 80px', maxWidth: 1100, color: '#fff' },
  h1: { fontSize: 'clamp(2.5rem, 5.5vw, 4.75rem)', fontWeight: 700, lineHeight: 1.0, letterSpacing: '-0.025em', margin: '0 0 22px', color: '#fff', maxWidth: '14ch' },
  lede: { fontSize: 17.5, fontWeight: 300, lineHeight: 1.55, color: 'rgba(255,255,255,0.85)', maxWidth: '60ch', margin: '0 0 40px' },

  searchCard: { background: '#fff', boxShadow: '0 20px 48px rgba(16,23,63,0.32)', maxWidth: 920 },
  searchTabs: { display: 'flex', borderBottom: '1px solid #E8EDF5' },
  searchTab: { padding: '14px 24px', background: 'transparent', border: 'none', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, letterSpacing: '0.06em', color: '#6B7A99', cursor: 'pointer', textTransform: 'uppercase' },
  searchTabActive: { color: '#1B2562', borderBottom: '3px solid #39B2F8', marginBottom: -1 },
  searchRow: { display: 'flex', gap: 0, padding: '14px 14px 0', flexWrap: 'wrap' },
  searchInputWrap: { flex: '1 1 320px', display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', borderRight: '1px solid #E8EDF5' },
  searchInput: { flex: 1, padding: '14px 0', fontSize: 15, fontFamily: 'inherit', border: 'none', outline: 'none', color: '#1B2562', background: 'transparent' },
  searchSelect: { padding: '14px 16px', fontSize: 13, fontFamily: 'inherit', border: 'none', borderRight: '1px solid #E8EDF5', outline: 'none', background: '#fff', color: '#1B2562', fontWeight: 500, cursor: 'pointer', minWidth: 130 },
  searchBtn: { padding: '14px 28px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.02em' },
  searchPills: { display: 'flex', gap: 8, padding: '14px 18px 18px', alignItems: 'center', flexWrap: 'wrap' },
  searchPill: { padding: '6px 12px', background: '#F5F7FB', border: '1px solid #E8EDF5', fontFamily: 'inherit', fontSize: 12, fontWeight: 500, color: '#3F4A6B', cursor: 'pointer', borderRadius: 999 },

  // ---- V2: one-input search (Valery audit, Do Now 01) ----
  searchCardV2: { background: '#fff', boxShadow: '0 20px 48px rgba(16,23,63,0.32)', maxWidth: 920, borderTop: '3px solid #39B2F8' },
  searchV2Row: { display: 'flex', alignItems: 'stretch' },
  searchV2InputWrap: { flex: 1, display: 'flex', alignItems: 'center', gap: 14, padding: '0 22px' },
  searchV2Input: { flex: 1, padding: '22px 0', fontSize: 16, fontFamily: 'inherit', border: 'none', outline: 'none', color: '#1B2562', background: 'transparent', fontWeight: 400 },
  searchV2Btn: { background: '#1B2562', color: '#fff', border: 'none', padding: '0 32px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.08em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 8 },
  searchV2Chips: { display: 'flex', gap: 8, padding: '16px 22px', alignItems: 'center', flexWrap: 'wrap', borderTop: '1px solid #E8EDF5' },
  searchV2Chip: { padding: '8px 14px', background: '#fff', border: '1px solid #39B2F8', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 600, color: '#1780C8', cursor: 'pointer', borderRadius: 2, letterSpacing: '0.02em' },
  searchV2ChipWarm: { background: 'rgba(57,178,248,0.08)' },
  searchV2Meta: { padding: '10px 22px', background: '#F5F7FB', fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99', display: 'flex', justifyContent: 'space-between' },

  pulse: { background: '#1B2562', padding: '36px 48px' },
  pulseInner: { display: 'flex', alignItems: 'center', gap: 48 },
  pulseEyebrow: { fontSize: 10.5, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', maxWidth: 120, flexShrink: 0 },
  pulseGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 32, flex: 1 },
  pulseStat: { borderLeft: '1px solid rgba(255,255,255,0.15)', paddingLeft: 24 },

  tiles: { padding: '96px 48px', background: '#F5F7FB' },
  tileGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, maxWidth: 1400, margin: '0 auto' },
  tile: { padding: '32px 28px 32px', display: 'flex', flexDirection: 'column', minHeight: 320, border: '1px solid #E8EDF5' },

  rail: { padding: '96px 48px', background: '#fff' },
  railHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40, gap: 24, flexWrap: 'wrap' },
  railLink: { fontSize: 13, fontWeight: 600, color: '#1780C8', cursor: 'pointer' },
  railGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32 },
  listingCard: { cursor: 'pointer' },
  listingImg: { width: '100%', height: 280, objectFit: 'cover', display: 'block' },
  listingBadge: { position: 'absolute', top: 12, left: 12, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', background: '#39B2F8', color: '#1B2562', padding: '4px 10px' },

  communities: { background: '#10173F', color: '#fff', padding: '96px 48px' },
  communitiesHead: { marginBottom: 40 },
  commGrid: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 16 },
  commCard: { position: 'relative', height: 240, overflow: 'hidden', cursor: 'pointer' },
  commImg: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  commGrad: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0) 30%, rgba(16,23,63,0.85) 100%)' },
  commLabel: { position: 'absolute', left: 16, bottom: 16, right: 16 },

  // ---- Regional coverage (Local experts, broad reach) ----
  coverage: { background: '#10173F', color: '#fff', padding: '96px 48px 88px' },
  coverageHead: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'end', maxWidth: 1400, margin: '0 auto 48px' },
  coverageLede: { fontSize: 16, fontWeight: 300, lineHeight: 1.65, color: 'rgba(255,255,255,0.78)', maxWidth: '54ch', margin: 0 },
  assetStrip: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0, maxWidth: 1400, margin: '0 auto 56px', borderTop: '1px solid rgba(57,178,248,0.25)', borderBottom: '1px solid rgba(57,178,248,0.25)' },
  assetCell: { padding: '22px 28px', borderRight: '1px solid rgba(255,255,255,0.08)' },
  regionList: { maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column' },
  regionRow: { display: 'grid', gridTemplateColumns: '48px 1fr 160px 36px', gap: 32, alignItems: 'start', padding: '32px 0', borderTop: '1px solid rgba(255,255,255,0.10)', cursor: 'pointer', transition: 'background 200ms cubic-bezier(0.32, 0.08, 0.24, 1)' },
  regionRowIndex: { fontSize: 13, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', paddingTop: 6 },
  regionRowMain: { minWidth: 0 },
  regionRowName: { fontSize: 28, fontWeight: 700, color: '#fff', letterSpacing: '-0.015em', margin: 0, lineHeight: 1.1 },
  regionRowAnchor: { fontSize: 11, fontWeight: 600, letterSpacing: '0.16em', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase' },
  townList: { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '6px 0' },
  townChip: { fontSize: 14, fontWeight: 400, color: 'rgba(255,255,255,0.82)', letterSpacing: '-0.005em' },
  townSep: { fontSize: 14, fontWeight: 300, color: 'rgba(57,178,248,0.45)', margin: '0 10px' },
  regionRowMeta: { textAlign: 'right' },
  specialistStack: { display: 'flex', justifyContent: 'flex-end', marginTop: 10 },
  specialistDot: { width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11.5, fontWeight: 700, color: '#fff', letterSpacing: '0.02em', border: '2px solid #10173F', flexShrink: 0 },
  regionRowArrow: { fontSize: 24, fontWeight: 300, color: '#39B2F8', paddingTop: 8, textAlign: 'right' },
  coverageFoot: { maxWidth: 1400, margin: '40px auto 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap', borderTop: '1px solid rgba(57,178,248,0.25)', paddingTop: 28 },
  coverageBtn: { padding: '14px 26px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' },

  // ---- Curiosity band — "the board is one slice" ----
  curiosity: { background: '#1B2562', color: '#fff', padding: '88px 48px' },
  curiosityInner: { maxWidth: 1400, margin: '0 auto' },
  curiosityEyebrow: { fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' },
  curiosityHead: { fontSize: 'clamp(2rem, 3.6vw, 3rem)', fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em', color: '#fff', margin: '14px 0 48px', maxWidth: '20ch' },
  curiosityGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0, borderTop: '1px solid rgba(57,178,248,0.3)' },
  curiosityCell: { padding: '32px 28px 36px', borderRight: '1px solid rgba(255,255,255,0.08)', borderBottom: '1px solid rgba(57,178,248,0.3)' },
  curiosityCellNum: { fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8' },
  curiosityCellTitle: { fontSize: 22, fontWeight: 700, color: '#fff', letterSpacing: '-0.015em', margin: '16px 0 12px' },
  curiosityCellBody: { fontSize: 14, fontWeight: 300, lineHeight: 1.6, color: 'rgba(255,255,255,0.78)' },
  curiosityFoot: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 32, marginTop: 40, flexWrap: 'wrap' },
  curiosityBtn: { padding: '16px 28px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' },

  agentsTeaser: { padding: '96px 48px', background: '#fff' },
  agentsTeaserGrid: { display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 64, alignItems: 'center', maxWidth: 1400, margin: '0 auto' },
  monogramGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 },

  trust: { padding: '64px 48px', background: '#F5F7FB', borderTop: '2px solid #39B2F8' },
  trustGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 32, maxWidth: 1100, margin: '0 auto' },

  h2: { fontSize: 'clamp(2rem, 3.6vw, 3rem)', fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em', color: '#1B2562', margin: '14px 0 0' },
  h2Dark: { fontSize: 'clamp(2rem, 3.6vw, 3rem)', fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em', color: '#fff', margin: '14px 0 0' },

  ctaStrip: { background: '#1B2562', padding: '80px 48px' },
  ctaInner: { display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 64, alignItems: 'center', maxWidth: 1300, margin: '0 auto' },
};

window.HomeConsumer = HomeConsumer;
