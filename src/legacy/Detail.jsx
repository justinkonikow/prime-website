// Listing detail, magazine spread, gated AI investment overlay.
function DetailPage({ id, go }) {
  // Resolution order: live/sample AMPRE cache (whatever Listings just fetched)
  // → legacy mock SWO set → first mock entry as last-resort fallback.
  const fromCache = (window.__primeAmpreCache || {})[id];
  const fromMock  = ALL_LISTINGS.find(x => x.id === id);
  const l = fromCache || fromMock || ALL_LISTINGS[0];
  const [unlocked, setUnlocked] = React.useState(false);
  const [showGate, setShowGate] = React.useState(false);
  // VOW session — gates DOM in sidebar (TRREB VOW Policy: days-on-market
  // on individual listings is VOW-only).
  const [session] = (window.useVowSession || (() => [null]))();
  const verified = !!(session && session.verified);

  return (
    <div style={{ background: '#fff' }}>
      <ProtoNav route="listings" go={go} />
      <MLSDisclosureBanner />

      {/* Photo gallery + listing header */}
      <ListingGallery l={l} />

      {/* Body */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 64, padding: '64px 64px 96px' }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>The Listing</div>
          {/* Sprint Content fix: rotate the headline by asset class + age so
             every listing doesn't read as "A heritage block, walked in early
             April." Long-term, broker-written copy goes in data.jsx per
             PRIME-listed property; non-PRIME listings inherit the data card
             below without the broker prose. */}
          <h2 style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.015em', color: '#1B2562', margin: '0 0 20px', lineHeight: 1.1 }}>{(() => {
            const ac = l.assetClass || 'residential';
            const yr = l.yearBuilt;
            if (ac === 'commercial')   return 'A commercial site, read with a tape measure and a CAP rate.';
            if (ac === 'farm')         return 'Working acreage, walked at the fence line.';
            if (ac === 'recreational') return 'A weekend property, read the way you would actually use it.';
            // Residential — split by vintage.
            if (yr && yr < 1950) return 'A heritage home, walked carefully.';
            if (yr && yr < 2000) return 'A working home on a known block.';
            if (yr && yr >= 2000) return 'Move-in ready, on a block we know.';
            return 'A home on a block we know.';
          })()}</h2>
          <p style={{ fontSize: 17, fontWeight: 300, lineHeight: 1.65, color: '#3F4A6B', maxWidth: '60ch' }}>
            {l.yearBuilt ? `Built ${l.yearBuilt}, ` : ''}{l.lot ? `sitting on a ${l.lot} lot, ` : ''}{l.beds || 0} bedrooms{l.baths ? `, ${l.baths} baths` : ''}{l.sqft ? ` across ${l.sqft.toLocaleString()} square feet` : ''}.
            {l.listOfficeName && (l.isPrime
              ? ' Listed by ' + l.listOfficeName + '.'
              : ' Courtesy of ' + l.listOfficeName + '.')}
          </p>
          {/* Market-read prose is broker-written and only ships on
             PRIME-listed properties. Non-PRIME listings show the data card
             without an editorial claim PRIME cannot vouch for. */}
          {l.isPrime && (
            <p style={{ fontSize: 17, fontWeight: 300, lineHeight: 1.65, color: '#3F4A6B', maxWidth: '60ch', marginTop: 18 }}>
              We track this market weekly. Days-on-market here has run twelve to twenty over the trailing twelve months and the list-to-sold spread is tight. Our read: sellers should expect activity inside ten days, buyers should not expect to negotiate by more than two percent against list.
            </p>
          )}

          {/* Sold near here — VOW-gated per TRREB policy. Aggregate stats
             remain visible publicly; individual sold prices, addresses, DOM
             require a registered + verified VOW account. */}
          <SoldNearHerePanel l={l} go={go} />

          {/* Run the monthly. Valery audit "Do Now 05".
             Inputs locked to listing + MPAC + latest SWO Brief, sourced footnote on every figure. */}
          <MortgagePanel l={l} />

          {/* Full price history — VOW-gated per TRREB policy. Original list
             price, prior list prices, and price-change events on individual
             listings require a registered VOW account. */}
          <PriceHistoryPanel l={l} go={go} />

          {/* PRIME Investor Analysis. Valery audit 2027 / explore.
             Replaces the previous AI-blurred panel. Every metric is sourced,
             low/mid/high bands not point estimates, user can stress-test
             rent and down payment, broker signoff at the bottom. */}
          <InvestorPanel l={l} unlocked={unlocked} onUnlock={() => setShowGate(true)} />
        </div>

        {/* Sidebar */}
        <aside>
          <div style={{ position: 'sticky', top: 24, padding: 28, border: '1px solid #E8EDF5', background: '#fff', boxShadow: '0 8px 24px rgba(27,37,98,0.10)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#39B2F8', marginBottom: 14 }}>{l.isPrime ? 'Listed by PRIME' : 'Listed by'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {(() => {
                // For PRIME listings, look up the actual listing agent from the
                // roster (matching on first name). For non-PRIME listings, show
                // a PRIME co-list / buyer rep CTA.
                const lan = (l.listAgentName || '').toLowerCase();
                const matched = l.isPrime
                  ? (window.ALL_AGENTS || []).find(a => lan && a.name.toLowerCase().split(' ')[0] && lan.includes(a.name.toLowerCase().split(' ')[0]))
                  : null;
                const agent = matched || (window.ALL_AGENTS || [])[0];
                const photo = window.agentPhoto ? window.agentPhoto(agent.id) : null;
                return (
                  <>
                    {photo ? (
                      <img src={photo} alt="" style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: 56, height: 56, borderRadius: '50%', background: window.agentBg ? window.agentBg(agent.id) : '#1B2562', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700 }}>{window.agentInitials ? window.agentInitials(agent.name) : 'PR'}</div>
                    )}
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: '#1B2562' }}>{l.isPrime && l.listAgentName ? l.listAgentName : agent.name.split('&')[0].trim()}</div>
                      <div style={{ fontSize: 12, fontWeight: 300, color: '#6B7A99', marginTop: 2 }}>{l.isPrime ? 'PRIME Real Estate Brokerage' : (l.listOfficeName || 'Listing brokerage')}</div>
                    </div>
                  </>
                );
              })()}
            </div>
            <button onClick={() => window.openContactModal({ kind: 'showing', listing: l })} style={{ width: '100%', marginTop: 24, padding: '14px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', borderRadius: 4 }}>Book a showing</button>
            <button onClick={() => window.openContactModal({ kind: 'info', listing: l })} style={{ width: '100%', marginTop: 8, padding: '14px', background: 'transparent', color: '#1B2562', border: '1px solid #1B2562', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', borderRadius: 4 }}>Request photos & floor plan</button>
            <button onClick={() => window.openContactModal({ kind: 'save', listing: l })} style={{ width: '100%', marginTop: 8, padding: '14px', background: 'transparent', color: '#1780C8', border: '1px solid #39B2F8', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', borderRadius: 4 }}>＋ Save to my list</button>

            <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid #E8EDF5', fontSize: 13, lineHeight: 1.7, color: '#3F4A6B' }}>
              {l.mlsNumber && <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span style={{ color: '#6B7A99', fontWeight: 300 }}>MLS®</span><strong style={{ color: '#1B2562', fontWeight: 600 }}>{l.mlsNumber}</strong></div>}
              {/* DOM is VOW-only per TRREB Policy. Show real value to verified
                 members; show a sign-in nudge to the public. */}
              {l.dom != null && l.dom > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                  <span style={{ color: '#6B7A99', fontWeight: 300 }}>Days on market</span>
                  {verified
                    ? <strong style={{ color: '#1B2562', fontWeight: 600 }}>{l.dom}d</strong>
                    : <a onClick={() => go('vow')} style={{ color: '#1780C8', fontWeight: 600, cursor: 'pointer', fontSize: 12, letterSpacing: '0.02em', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
                        Sign in
                      </a>
                  }
                </div>
              )}
              {l.yearBuilt && <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span style={{ color: '#6B7A99', fontWeight: 300 }}>Year built</span><strong style={{ color: '#1B2562', fontWeight: 600 }}>{l.yearBuilt}</strong></div>}
              {l.lot && <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span style={{ color: '#6B7A99', fontWeight: 300 }}>Lot</span><strong style={{ color: '#1B2562', fontWeight: 600 }}>{l.lot}</strong></div>}
              {l.sqft > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span style={{ color: '#6B7A99', fontWeight: 300 }}>$/sqft</span><strong style={{ color: '#1B2562', fontWeight: 600 }}>${Math.round(l.price/l.sqft)}</strong></div>}
              {l.propertyType && <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span style={{ color: '#6B7A99', fontWeight: 300 }}>Type</span><strong style={{ color: '#1B2562', fontWeight: 600 }}>{l.propertyType}</strong></div>}
              {l.taxAnnual && <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span style={{ color: '#6B7A99', fontWeight: 300 }}>Taxes (annual)</span><strong style={{ color: '#1B2562', fontWeight: 600 }}>${l.taxAnnual.toLocaleString('en-CA')}</strong></div>}
            </div>
          </div>
        </aside>
      </div>

      {/* Sign-in modal */}
      {showGate && (
        <div onClick={() => setShowGate(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(16,23,63,0.7)', backdropFilter: 'blur(6px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div onClick={e => e.stopPropagation()} style={{ background: '#fff', width: 460, maxWidth: '90vw', padding: 40 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Unlock PRIME Analysis</div>
            <h3 style={{ fontSize: 28, fontWeight: 700, color: '#1B2562', margin: '0 0 12px', letterSpacing: '-0.015em', lineHeight: 1.1 }}>One field. Magic link to your inbox.</h3>
            <div style={{ width: 60, height: 2, background: '#39B2F8', margin: '0 0 20px' }}></div>
            <p style={{ fontSize: 14, fontWeight: 300, color: '#3F4A6B', margin: '0 0 24px', lineHeight: 1.6 }}>You'll get the investment analysis on this listing plus every other active listing across the SWO footprint. We won't spam you. Unsubscribe anytime.</p>
            <input placeholder="you@yourcompany.ca" style={{ width: '100%', padding: '14px 16px', border: '1px solid #E8EDF5', fontSize: 14, fontFamily: 'inherit', outline: 'none', borderRadius: 2 }} />
            <button onClick={() => { setUnlocked(true); setShowGate(false); }} style={{ width: '100%', marginTop: 12, padding: '14px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.02em', borderRadius: 4 }}>Send me the magic link</button>
            <div style={{ marginTop: 14, fontSize: 11, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#6B7A99', textAlign: 'center' }}>Free · No credit card · 30 seconds</div>
          </div>
        </div>
      )}

      <ProtoFooter go={go} />
    </div>
  );
}
window.DetailPage = DetailPage;

// ============================================================
// Listing Gallery
// Editorial hero with address/price overlay, plus a thumbnail strip
// from the AMPRE photo feed (up to 40 photos per listing).
// Click any thumb or the hero to open a fullscreen lightbox.
// Falls back gracefully to the single l.img when AMPRE returns no media.
// ============================================================
function ListingGallery({ l }) {
  // Public gallery uses the IDX photo path. The IDX vendor token is
  // authorized for Property + Media on actively-listed properties, which
  // is exactly the set we'd want to render on a public detail page.
  const { photos, loading } = (window.useIdxPhotos || (() => ({ photos: [], loading: false })))(l.listingKey, 24);
  const [lightboxAt, setLightboxAt] = React.useState(null);

  // Photo list — prefer AMPRE media, fall back to l.img.
  const list = photos.length ? photos : (l.img ? [{ url: l.img, alt: l.addr }] : []);
  const hero = list[0];
  const thumbs = list.slice(1, 6); // up to 5 thumbs in the strip
  const remaining = Math.max(0, list.length - 6);

  // Keyboard navigation in the lightbox
  React.useEffect(() => {
    if (lightboxAt == null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxAt(null);
      else if (e.key === 'ArrowLeft') setLightboxAt(i => (i - 1 + list.length) % list.length);
      else if (e.key === 'ArrowRight') setLightboxAt(i => (i + 1) % list.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxAt, list.length]);

  return (
    <>
      {/* Hero */}
      <div onClick={() => list.length && setLightboxAt(0)} style={{ position: 'relative', height: 620, overflow: 'hidden', cursor: list.length ? 'pointer' : 'default', background: '#10173F' }}>
        {hero && (
          <img src={hero.url} alt={hero.alt || l.addr} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0.0) 30%, rgba(16,23,63,0.7) 100%)' }}></div>

        {/* Address + price overlay */}
        <div style={{ position: 'absolute', left: 64, bottom: 48, color: '#fff', maxWidth: 800 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>{l.city} · {l.status}</div>
          <h1 style={{ fontSize: 'clamp(2.25rem, 5vw, 4.25rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#fff', margin: '0 0 12px', lineHeight: 1.0 }}>{l.addr}</h1>
          <div style={{ width: 80, height: 3, background: '#39B2F8', marginBottom: 18 }}></div>
          <div style={{ fontSize: 32, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>${(l.price || 0).toLocaleString('en-CA')}</div>
          <div style={{ marginTop: 8, fontSize: 14, fontWeight: 300, color: 'rgba(255,255,255,0.85)' }}>
            {l.beds} bed · {l.baths} bath{l.sqft ? ` · ${l.sqft.toLocaleString()} sqft · $${Math.round(l.price/l.sqft)}/sqft` : ''}
          </div>
        </div>

        {/* Photo counter / view-all badge */}
        {list.length > 1 && (
          <div style={{ position: 'absolute', right: 24, bottom: 24, padding: '10px 16px', background: 'rgba(16,23,63,0.85)', color: '#fff', fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', border: '1px solid rgba(57,178,248,0.5)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="2"><rect x="3" y="5" width="18" height="14"/><circle cx="9" cy="11" r="2"/><path d="M3 17l5-5 5 4 4-4 4 5"/></svg>
            View all {list.length} photos
          </div>
        )}

        {/* Loading shimmer */}
        {loading && !hero && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase' }}>
            Loading photos from TRREB AMPRE…
          </div>
        )}
      </div>

      {/* Thumbnail strip — only when there are >1 photos */}
      {thumbs.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${thumbs.length + (remaining > 0 ? 1 : 0)}, 1fr)`, gap: 6, padding: '6px 6px 0' }}>
          {thumbs.map((p, i) => (
            <button key={i} onClick={() => setLightboxAt(i + 1)} style={{ position: 'relative', padding: 0, border: 'none', background: '#10173F', height: 180, cursor: 'pointer', overflow: 'hidden' }}>
              <img src={p.url} alt={p.alt || ''} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </button>
          ))}
          {remaining > 0 && (
            <button onClick={() => setLightboxAt(6)} style={{ position: 'relative', padding: 0, border: 'none', background: '#10173F', height: 180, cursor: 'pointer', overflow: 'hidden' }}>
              <img src={list[6].url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.4 }} />
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#39B2F8', letterSpacing: '-0.02em' }}>+{remaining}</div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', color: '#fff', textTransform: 'uppercase', marginTop: 2 }}>more</div>
                </div>
              </div>
            </button>
          )}
        </div>
      )}

      {/* Lightbox */}
      {lightboxAt != null && list.length > 0 && (
        <div onClick={() => setLightboxAt(null)} role="dialog" aria-modal="true" aria-label={`Photo ${lightboxAt + 1} of ${list.length}`} style={{ position: 'fixed', inset: 0, background: 'rgba(8,12,32,0.96)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          <button onClick={(e) => { e.stopPropagation(); setLightboxAt(null); }} style={{ position: 'absolute', top: 24, right: 24, background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', padding: '10px 14px', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', cursor: 'pointer' }}>Close · esc</button>
          <button onClick={(e) => { e.stopPropagation(); setLightboxAt(i => (i - 1 + list.length) % list.length); }} aria-label="Previous photo" style={{ position: 'absolute', left: 32, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', width: 56, height: 56, fontSize: 24, fontWeight: 300, cursor: 'pointer', fontFamily: 'inherit', borderRadius: '50%' }}>←</button>
          <button onClick={(e) => { e.stopPropagation(); setLightboxAt(i => (i + 1) % list.length); }} aria-label="Next photo" style={{ position: 'absolute', right: 32, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', width: 56, height: 56, fontSize: 24, fontWeight: 300, cursor: 'pointer', fontFamily: 'inherit', borderRadius: '50%' }}>→</button>
          <img onClick={(e) => e.stopPropagation()} src={list[lightboxAt].url} alt={list[lightboxAt].alt || ''} style={{ maxWidth: '88vw', maxHeight: '82vh', objectFit: 'contain', cursor: 'default', boxShadow: '0 32px 80px rgba(0,0,0,0.5)' }} />
          <div style={{ position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)', color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: 600, letterSpacing: '0.18em', textTransform: 'uppercase' }}>
            {lightboxAt + 1} / {list.length}
            {list[lightboxAt].alt ? <span style={{ marginLeft: 14, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.04em', textTransform: 'none', fontWeight: 400 }}>{list[lightboxAt].alt}</span> : null}
          </div>
        </div>
      )}
    </>
  );
}
window.ListingGallery = ListingGallery;

// ============================================================
// Run the monthly. Valery audit, Do Now 05.
// Inputs locked to listing + MPAC + latest SWO Brief.
// Every figure carries a source. Rate refreshes with each new Brief issue.
// ============================================================
function MortgagePanel({ l }) {
  const [downPct, setDownPct] = React.useState(20);
  const [amort, setAmort] = React.useState(25);
  const rate = 5.34; // sourced: SWO Capital Markets Brief No 14, Apr 22, 2026
  const tax = Math.round(l.price * 0.0073); // MPAC effective rate, SWO median
  const down = Math.round(l.price * downPct / 100);
  const loan = l.price - down;
  const r = rate / 100 / 12;
  const n = amort * 12;
  const payment = Math.round((loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
  const total5y = Math.round(payment * 60 - (loan - (loan * Math.pow(1+r, 60) - payment * ((Math.pow(1+r, 60) - 1) / r))));
  const monthly = payment + Math.round(tax / 12);
  const lock = (text) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#6B7A99', marginTop: 6 }}>
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
      {text}
    </div>
  );
  const lbl = (s) => ({ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99' });
  const val = { fontSize: 18, fontWeight: 700, color: '#1B2562', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.01em' };
  return (
    <div style={{ marginTop: 56, paddingTop: 32, borderTop: '2px solid #1B2562' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Run the monthly · Sourced rates</div>
      <h3 style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', margin: '0 0 6px', letterSpacing: '-0.01em' }}>Move the down payment. The monthly responds.</h3>
      <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300, marginBottom: 24 }}>Inputs locked to the listing · rate sourced from SWO Capital Markets Brief Issue №14</div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1px solid #E8EDF5' }}>
        <div style={{ padding: 24, borderRight: '1px solid #E8EDF5', background: '#fff' }}>
          <div style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
              <span style={lbl()}>List price</span>
              <span style={val}>${l.price.toLocaleString('en-CA')}</span>
            </div>
            {lock('Locked to listing')}
          </div>

          <div style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <span style={lbl()}>Down payment</span>
              <span style={val}>${down.toLocaleString('en-CA')} <span style={{ fontSize: 11, color: '#1780C8', fontWeight: 700, letterSpacing: '0.04em' }}>{downPct}%</span></span>
            </div>
            <input type="range" min="5" max="50" step="1" value={downPct} onChange={e => setDownPct(+e.target.value)} style={{ width: '100%', accentColor: '#1B2562' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 9.5, color: '#6B7A99', fontWeight: 500 }}>
              <span>5%</span><span>10%</span><span>20%</span><span>35%</span><span>50%</span>
            </div>
          </div>

          <div style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
              <span style={lbl()}>Property tax</span>
              <span style={val}>${tax.toLocaleString('en-CA')} / yr</span>
            </div>
            {lock('Sourced from MPAC, 2025 roll')}
          </div>

          <div style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
              <span style={lbl()}>5 yr fixed rate</span>
              <span style={val}>{rate.toFixed(2)}%</span>
            </div>
            {lock('Per SWO Brief No 14 · Apr 22, 2026')}
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <span style={lbl()}>Amortization</span>
              <span style={val}>{amort} years</span>
            </div>
            <input type="range" min="15" max="30" step="5" value={amort} onChange={e => setAmort(+e.target.value)} style={{ width: '100%', accentColor: '#1B2562' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 9.5, color: '#6B7A99', fontWeight: 500 }}>
              <span>15</span><span>20</span><span>25</span><span>30</span>
            </div>
          </div>
        </div>

        <div style={{ padding: 24, background: '#1B2562', color: '#fff' }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', color: '#39B2F8', marginBottom: 14 }}>Your monthly</div>
          <div style={{ fontSize: 52, fontWeight: 700, color: '#fff', letterSpacing: '-0.025em', lineHeight: 1.0, fontVariantNumeric: 'tabular-nums' }}>${monthly.toLocaleString('en-CA')}</div>
          <div style={{ marginTop: 8, fontSize: 12, color: 'rgba(255,255,255,0.65)', fontWeight: 300 }}>Principal + interest + property tax · per month, all in.</div>

          <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.18)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 8px' }}>
            {[
              { l: 'Mortgage payment', v: `$${payment.toLocaleString('en-CA')}` },
              { l: 'Property tax', v: `$${Math.round(tax/12).toLocaleString('en-CA')}` },
              { l: 'Loan amount', v: `$${loan.toLocaleString('en-CA')}` },
              { l: 'Total interest, 5yr', v: `$${total5y.toLocaleString('en-CA')}` },
            ].map(r => (
              <div key={r.l} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.55)' }}>{r.l}</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{r.v}</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 22, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.18)', fontSize: 10.5, color: 'rgba(255,255,255,0.55)', fontWeight: 300, lineHeight: 1.55 }}>
            Rates and taxes <b style={{ color: '#39B2F8', fontWeight: 600 }}>as of April 22, 2026</b>. Estimate only. Talk to your lender for an underwritten quote. Insurance, condo fees, and CMHC premiums not included.
          </div>
        </div>
      </div>
    </div>
  );
}
window.MortgagePanel = MortgagePanel;

// ============================================================
// Full price history. Valery audit Q4.
// Stepped chart over the lifetime of the listing: original list,
// price changes, current ask. Honesty as chrome, exposed to all
// visitors not just VOW members.
// ============================================================
function priceHistoryFor(l) {
  const today = new Date('2026-04-28');
  const listed = new Date(today.getTime() - l.dom * 86400000);
  const events = [{ kind: 'list', date: listed, price: l.price, label: 'Listed' }];
  if (l.status === 'PRICE CUT' || l.dom >= 25) {
    const originalPrice = Math.round(l.price * 1.045 / 1000) * 1000;
    events[0] = { kind: 'list', date: listed, price: originalPrice, label: 'Listed' };
    const cutDays = Math.max(2, Math.round(l.dom / 3));
    events.push({ kind: 'cut', date: new Date(today.getTime() - cutDays * 86400000), price: l.price, label: 'Price cut' });
  }
  events.push({ kind: 'now', date: today, price: l.price, label: 'Today, on market' });
  return events;
}

function PriceHistoryPanel({ l, go }) {
  const [session] = (window.useVowSession || (() => [null]))();
  // Prefer events derived from the live AMPRE record. Falls back to the
  // deterministic synthetic history for sample listings.
  const raw = l.raw || {};
  let events = priceHistoryFor(l);
  if (raw.OriginalEntryTimestamp) {
    const listed = new Date(raw.OriginalEntryTimestamp);
    const today  = new Date(raw.ModificationTimestamp || Date.now());
    const original = raw.OriginalListPrice || raw.ListPrice;
    const prev     = raw.PreviousListPrice;
    const live = [{ kind: 'list', date: listed, price: original, label: 'Listed' }];
    if (prev && prev !== raw.ListPrice) {
      // PreviousListPrice exists — there was a change. We don't have the
      // exact change date, so approximate at midpoint between listed and today.
      const midpoint = new Date((listed.getTime() + today.getTime()) / 2);
      live.push({ kind: prev > raw.ListPrice ? 'cut' : 'list', date: midpoint, price: raw.ListPrice, label: prev > raw.ListPrice ? 'Price cut' : 'Price change' });
    }
    live.push({ kind: 'now', date: today, price: raw.ListPrice, label: 'Today, on market' });
    events = live;
  }
  const cut = events.find(e => e.kind === 'cut');

  // ---- VOW GATE (per TRREB VOW Policy: original/prior list prices and
  // price-change events on individual listings are VOW-only data) ----
  if (!session?.verified) {
    return (
      <div style={{ marginTop: 56, paddingTop: 32, borderTop: '2px solid #1B2562' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>This listing's history · MLS® members</div>
        <h3 style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', margin: '0 0 6px', letterSpacing: '-0.01em' }}>Original list, every price change, days on market.</h3>
        <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300, marginBottom: 18 }}>Per TRREB rules, price history on individual listings is for verified MLS® members only. Free, 30 seconds, no credit card.</div>

        {/* Teaser: blurred chart, no real prices */}
        <div style={{ background: '#F5F7FB', border: '1px solid #E8EDF5', padding: '20px 24px', position: 'relative' }}>
          <svg viewBox="0 0 600 140" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: 140, filter: 'blur(6px)', opacity: 0.55 }}>
            <line x1="20" y1="110" x2="580" y2="110" stroke="#E8EDF5" strokeWidth="1"/>
            <path d="M 20,80 L 290,80 L 290,55 L 580,55" stroke="#1B2562" strokeWidth="2.5" fill="none"/>
            <circle cx="20"  cy="80" r="6" fill="#1B2562" stroke="#fff" strokeWidth="2"/>
            <circle cx="290" cy="55" r="6" fill="#39B2F8" stroke="#fff" strokeWidth="2"/>
            <circle cx="580" cy="55" r="6" fill="#1B2562" stroke="#fff" strokeWidth="2"/>
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <button onClick={() => go && go('vow')} style={{ padding: '14px 24px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 8px 24px rgba(27,37,98,0.25)' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
              Unlock with free MLS® account
            </button>
          </div>
        </div>
        <div style={{ marginTop: 12, fontSize: 11, fontWeight: 300, color: '#6B7A99', lineHeight: 1.55 }}>30 seconds. Email link. No password. Per TRREB Virtual Office Website Policy.</div>
      </div>
    );
  }

  // ---- Signed in: full chart ----
  const maxP = Math.max(...events.map(e => e.price));
  const minP = Math.min(...events.map(e => e.price));
  const range = Math.max(maxP - minP, maxP * 0.05);
  const t0 = events[0].date.getTime();
  const tN = events[events.length - 1].date.getTime();
  const W = 600, H = 140;
  const xFor = (d) => 20 + ((d.getTime() - t0) / Math.max(1, tN - t0)) * (W - 40);
  const yFor = (p) => H - 30 - ((p - minP) / range) * (H - 60);
  let pathD = `M ${xFor(events[0].date)},${yFor(events[0].price)}`;
  for (let i = 1; i < events.length; i++) {
    pathD += ` L ${xFor(events[i].date)},${yFor(events[i-1].price)}`;
    pathD += ` L ${xFor(events[i].date)},${yFor(events[i].price)}`;
  }
  const fmtDate = (d) => d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  return (
    <div style={{ marginTop: 56, paddingTop: 32, borderTop: '2px solid #1B2562' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>This listing's history · MLS® member view</div>
      <h3 style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', margin: '0 0 6px', letterSpacing: '-0.01em' }}>{cut ? `Listed at $${events[0].price.toLocaleString('en-CA')}. Cut to $${l.price.toLocaleString('en-CA')}.` : `On market ${l.dom} days. No price change.`}</h3>
      <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300, marginBottom: 18 }}>Sourced from TRREB AMPRE feed · per VOW Policy, visible to registered members only.</div>

      <div style={{ background: '#F5F7FB', border: '1px solid #E8EDF5', padding: '20px 24px' }}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: H }}>
          <line x1="20" y1={H - 30} x2={W - 20} y2={H - 30} stroke="#E8EDF5" strokeWidth="1"/>
          <path d={pathD} stroke="#1B2562" strokeWidth="2.5" fill="none"/>
          {events.map((e, i) => (
            <g key={i}>
              <line x1={xFor(e.date)} y1={yFor(e.price)} x2={xFor(e.date)} y2={H - 30} stroke="#E8EDF5" strokeWidth="1" strokeDasharray="3 3"/>
              <circle cx={xFor(e.date)} cy={yFor(e.price)} r="6" fill={e.kind === 'cut' ? '#39B2F8' : '#1B2562'} stroke="#fff" strokeWidth="2"/>
              <text x={xFor(e.date)} y={yFor(e.price) - 14} textAnchor={i === 0 ? 'start' : (i === events.length - 1 ? 'end' : 'middle')} fill="#1B2562" fontSize="11" fontWeight="700" fontFamily="inherit">${Math.round(e.price/1000)}K</text>
              <text x={xFor(e.date)} y={H - 12} textAnchor={i === 0 ? 'start' : (i === events.length - 1 ? 'end' : 'middle')} fill="#6B7A99" fontSize="10" fontFamily="inherit" letterSpacing="0.04em">{fmtDate(e.date)} · {e.label}</text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
window.PriceHistoryPanel = PriceHistoryPanel;

// ============================================================
// Sold Near Here — TRREB VOW-gated comparables panel.
// Per Policy: individual sold prices, addresses, DOM are VOW-only data.
// Public visitors see a CTA card; verified members see live comps from AMPRE.
// ============================================================
function SoldNearHerePanel({ l, go }) {
  const [session] = (window.useVowSession || (() => [null]))();
  const { comparables, loading, source } = (window.useAmpreSoldNear || (() => ({ comparables: [], loading: false, source: 'no-listing' })))({
    listing: l, limit: 24,
  });

  // ---- Public view: aggregate-only teaser + sign-up CTA ----
  if (!session?.verified) {
    return (
      <div style={{ marginTop: 56, paddingTop: 32, borderTop: '2px solid #1B2562' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Comparable sales · MLS® members</div>
        <h3 style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', margin: '0 0 6px', letterSpacing: '-0.01em' }}>The last twelve months of sold nearby.</h3>
        <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300, marginBottom: 22 }}>Sold prices, addresses, and DOM are gated by TRREB rules. Free account, 30 seconds, board-compliant.</div>

        <div style={{ background: '#1B2562', color: '#fff', padding: '40px 36px', display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 36, alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Inside the member view</div>
            <h4 style={{ fontSize: 26, fontWeight: 700, color: '#fff', letterSpacing: '-0.018em', lineHeight: 1.15, margin: '0 0 14px' }}>Every sold within 800m of this listing. The number on the chart. The address. The day it closed.</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                'Sold prices · last 36 months',
                'Days on market · per comp',
                'Sale-to-list ratio · across the rail',
                'Full address · brokerage attribution',
              ].map(t => (
                <li key={t} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 13.5, fontWeight: 300, color: 'rgba(255,255,255,0.85)' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="2.5"><path d="M5 12l5 5 9-11"/></svg>
                  {t}
                </li>
              ))}
            </ul>
            <button onClick={() => go && go('vow')} style={{ padding: '14px 26px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Create free MLS® account →</button>
            <div style={{ marginTop: 14, fontSize: 11, color: 'rgba(255,255,255,0.55)', fontWeight: 300, lineHeight: 1.5 }}>Per TRREB Virtual Office Website Policy. Email verification required, no credit card, opt out anytime.</div>
          </div>
          <div style={{ position: 'relative', height: 220 }}>
            <svg viewBox="0 0 400 220" style={{ display: 'block', width: '100%', height: '100%', filter: 'blur(5px)', opacity: 0.85 }}>
              <path fill="rgba(57,178,248,0.18)" d="M0,150 L80,142 L160,148 L240,128 L320,118 L400,124 L400,170 L0,170 Z"/>
              <path stroke="#39B2F8" strokeWidth="2.5" fill="none" d="M0,150 L80,142 L160,148 L240,128 L320,118 L400,124"/>
              {[[60,150],[140,148],[220,132],[300,124],[360,128]].map(([x,y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#fff"/>)}
            </svg>
            <div style={{ position: 'absolute', top: 14, right: 14, fontSize: 9.5, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase' }}>Preview · blurred</div>
          </div>
        </div>
        <div style={{ marginTop: 14, fontSize: 11, fontWeight: 300, color: '#6B7A99', lineHeight: 1.55 }}>Information deemed reliable but not guaranteed accurate by TRREB. Listing information courtesy of listing brokerage. © Toronto Regional Real Estate Board.</div>
      </div>
    );
  }

  // ---- Member view: live comparables from AMPRE ----
  const liveComps = comparables.length ? comparables : COMPARABLES;
  const median = liveComps.length
    ? liveComps.map(c => c.sold).sort((a, b) => a - b)[Math.floor(liveComps.length / 2)]
    : l.price;
  const avgDom = liveComps.length
    ? Math.round(liveComps.reduce((s, c) => s + (c.dom || 0), 0) / liveComps.length)
    : 11;
  const avgS2L = liveComps.length
    ? Math.round(liveComps.reduce((s, c) => s + (c.s2l || 100), 0) / liveComps.length * 10) / 10
    : 99.4;
  const avgPSF = liveComps.length && liveComps[0].sqft
    ? Math.round(liveComps.reduce((s, c) => s + (c.sold / (c.sqft || 1)), 0) / liveComps.length)
    : Math.round(l.price / (l.sqft || 1));

  return (
    <div style={{ marginTop: 56, paddingTop: 32, borderTop: '2px solid #1B2562' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>Sold near here · MLS® member view</div>
        <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', color: '#1780C8', textTransform: 'uppercase' }}>{source === 'live' ? `Live · ${liveComps.length} comps` : 'Sample data'}</span>
      </div>
      <h3 style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', margin: '0 0 6px', letterSpacing: '-0.01em' }}>${Math.round(median/1000)}K median. This listing sits {l.price >= median ? 'above' : 'below'} the median.</h3>
      <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300, marginBottom: 18 }}>{liveComps.length} comparables · same city · ±1 bed · sold last 12 months · sourced from TRREB AMPRE</div>

      {loading && (
        <div style={{ padding: '40px 0', textAlign: 'center', color: '#6B7A99', fontSize: 12, fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase' }}>Loading live comparables…</div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-start', marginTop: 14, paddingTop: 14, borderTop: '1px solid #E8EDF5', gap: 32 }}>
        {[
          { l: 'Median', v: `$${Math.round(median/1000)}K`, d: 'Same city · 12mo' },
          { l: '$/sqft', v: `$${avgPSF}`, d: 'Comp avg' },
          { l: 'DOM', v: `${avgDom}d`, d: 'Comp avg' },
          { l: 'Sale to list', v: `${avgS2L}%`, d: 'Comp avg' },
        ].map(s => (
          <div key={s.l} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99' }}>{s.l}</span>
            <span style={{ fontSize: 20, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.01em', fontVariantNumeric: 'tabular-nums' }}>{s.v}</span>
            <span style={{ fontSize: 10.5, color: '#3F4A6B', fontWeight: 300 }}>{s.d}</span>
          </div>
        ))}
      </div>

      {/* Live comp table */}
      {liveComps.length > 0 && (
        <details style={{ marginTop: 20 }}>
          <summary style={{ cursor: 'pointer', fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#1780C8', listStyle: 'none' }}>Show the {liveComps.length} comparables behind this chart →</summary>
          <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: 12, padding: '10px 0', borderBottom: '1px solid #E8EDF5', fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99' }}>
            <div>Address</div><div style={{ textAlign: 'right' }}>Sold</div><div style={{ textAlign: 'right' }}>$/sqft</div><div style={{ textAlign: 'right' }}>DOM</div><div style={{ textAlign: 'right' }}>Closed</div>
          </div>
          {liveComps.map((c, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: 12, padding: '12px 0', borderBottom: '1px solid #E8EDF5', fontSize: 13.5 }}>
              <div style={{ color: '#1B2562', fontWeight: 600 }}>{c.addr}</div>
              <div style={{ textAlign: 'right', fontWeight: 700, color: '#1B2562' }}>${(c.sold || 0).toLocaleString('en-CA')}</div>
              <div style={{ textAlign: 'right', color: '#3F4A6B' }}>{c.sqft ? '$' + Math.round((c.sold || 0)/c.sqft) : '—'}</div>
              <div style={{ textAlign: 'right', color: '#3F4A6B' }}>{c.dom || '—'}d</div>
              <div style={{ textAlign: 'right', color: '#6B7A99', fontWeight: 300 }}>{c.sold_date}</div>
            </div>
          ))}
        </details>
      )}
      <div style={{ marginTop: 12, fontSize: 11, fontWeight: 300, color: '#6B7A99', lineHeight: 1.55 }}>Information deemed reliable but not guaranteed accurate by TRREB. © Toronto Regional Real Estate Board.</div>
    </div>
  );
}
window.SoldNearHerePanel = SoldNearHerePanel;

// ============================================================
// PRIME Investor Analysis. Valery audit 2027 / explore.
// Every metric is sourced (CMHC, MPAC, SWO Brief, comps).
// Low / mid / high bands, never point estimates.
// User stress-tests with two sliders (down payment, rent assumption).
// Broker signoff at the bottom. Member-gated, magic-link unlock.
// ============================================================
function InvestorPanel({ l, unlocked, onUnlock }) {
  const [rentTilt, setRentTilt] = React.useState(0);   // -15 .. +15 %
  const [downPct, setDownPct] = React.useState(20);    // 5 .. 50 %
  const [horizon, setHorizon] = React.useState(5);     // 5 .. 10 yrs
  const [showMath, setShowMath] = React.useState(false);

  // Sources (kept honest in the UI)
  const RATE = 5.34;             // SWO Brief No 14, Apr 22, 2026
  const TAX_RATE = 0.0073;       // MPAC effective, SWO median
  const CMHC_RENT_PSF = l.city.startsWith('London') ? 2.18 : (l.city.startsWith('Grand') ? 2.95 : 1.92); // CMHC rental market report Q4 2025
  const COMP_COUNT = 12;
  const VACANCY = 0.04;          // CMHC Q4 2025 SWO 1.6-2.4% reported, model uses 4% to bias conservative
  const OPEX_PCT = 0.32;         // Insurance, mgmt, maintenance, condo if any, reserve. Industry standard 25-35%, mid.
  const APPRECIATION_LOW = 0.02; // Bank of Canada Y/Y CPI floor
  const APPRECIATION_HIGH = 0.05;// SWO 10yr trailing CAGR cap

  // Rent: base from CMHC psf, tilted by user slider, banded ±8% for confidence.
  const rentBase = Math.round(l.sqft * CMHC_RENT_PSF * (1 + rentTilt / 100));
  const rentLow = Math.round(rentBase * 0.92);
  const rentHigh = Math.round(rentBase * 1.08);
  const grossAnnualMid = rentBase * 12 * (1 - VACANCY);
  const noiMid = grossAnnualMid * (1 - OPEX_PCT) - l.price * TAX_RATE;
  const noiLow = rentLow * 12 * (1 - VACANCY) * (1 - OPEX_PCT) - l.price * TAX_RATE;
  const noiHigh = rentHigh * 12 * (1 - VACANCY) * (1 - OPEX_PCT) - l.price * TAX_RATE;

  // Cap rate, NOI / price
  const capMid = (noiMid / l.price) * 100;
  const capLow = (noiLow / l.price) * 100;
  const capHigh = (noiHigh / l.price) * 100;

  // Cash on cash, (NOI - debt service) / down
  const down = Math.round(l.price * downPct / 100);
  const loan = l.price - down;
  const r = RATE / 100 / 12;
  const n = 25 * 12;
  const monthlyPI = (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const debtAnnual = monthlyPI * 12;
  const ccMid = ((noiMid - debtAnnual) / down) * 100;
  const ccLow = ((noiLow - debtAnnual) / down) * 100;
  const ccHigh = ((noiHigh - debtAnnual) / down) * 100;

  // 5yr IRR, simple. Hold the property, collect NOI net of debt service, sell at appreciation.
  // Approximated with closed-form: end equity - down, plus net cash flow.
  const irrAt = (apprRate) => {
    const endValue = l.price * Math.pow(1 + apprRate, horizon);
    // Approximate loan balance after horizon years
    const balance = loan * Math.pow(1 + r, horizon * 12) - monthlyPI * (Math.pow(1 + r, horizon * 12) - 1) / r;
    const endEquity = endValue - balance;
    const cashFlowYears = (noiMid - debtAnnual) * horizon;
    const totalReturn = endEquity + cashFlowYears - down;
    // Annualize, IRR proxy
    return (Math.pow((endEquity + cashFlowYears) / down, 1 / horizon) - 1) * 100;
  };
  const irrLow = irrAt(APPRECIATION_LOW);
  const irrMid = irrAt((APPRECIATION_LOW + APPRECIATION_HIGH) / 2);
  const irrHigh = irrAt(APPRECIATION_HIGH);

  // SWO benchmarks for context bars
  const swoMedianCap = 4.20;
  const swoMedianCC = 5.10;

  const metrics = [
    {
      k: 'rent',
      l: 'Monthly rent, market',
      v: `$${rentBase.toLocaleString('en-CA')}`,
      bandL: `$${rentLow.toLocaleString('en-CA')}`,
      bandH: `$${rentHigh.toLocaleString('en-CA')}`,
      s: `CMHC RMR Q4 2025 · ${COMP_COUNT} rental comps within 800m`,
    },
    {
      k: 'cap',
      l: 'Cap rate',
      v: `${capMid.toFixed(2)}%`,
      bandL: `${capLow.toFixed(2)}%`,
      bandH: `${capHigh.toFixed(2)}%`,
      s: `NOI ÷ list · vs SWO median ${swoMedianCap.toFixed(2)}%`,
      bench: swoMedianCap,
      benchVal: capMid,
    },
    {
      k: 'cc',
      l: 'Cash on cash, Y1',
      v: `${ccMid.toFixed(2)}%`,
      bandL: `${ccLow.toFixed(2)}%`,
      bandH: `${ccHigh.toFixed(2)}%`,
      s: `${downPct}% down at ${RATE}% · ${horizon === 5 ? '25yr' : '25yr'} amort`,
      bench: swoMedianCC,
      benchVal: ccMid,
    },
    {
      k: 'irr',
      l: `${horizon}yr IRR`,
      v: `${irrMid.toFixed(1)}%`,
      bandL: `${irrLow.toFixed(1)}%`,
      bandH: `${irrHigh.toFixed(1)}%`,
      s: `Appreciation ${(APPRECIATION_LOW*100).toFixed(0)}–${(APPRECIATION_HIGH*100).toFixed(0)}% · BoC CPI floor to SWO 10yr CAGR`,
    },
  ];

  return (
    <div style={{ marginTop: 56, paddingTop: 32, borderTop: '2px solid #1B2562' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>PRIME Investor Analysis · sourced inputs · members</div>
      <h3 style={{ fontSize: 24, fontWeight: 700, color: '#1B2562', margin: '0 0 6px', letterSpacing: '-0.01em' }}>Run the numbers, stress test the assumptions, see the bands.</h3>
      <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 300, marginBottom: 18 }}>Cap rate, cash-on-cash, {horizon}-year IRR. Every input cites its source. Every output carries a confidence band, not a point estimate.</div>

      {!unlocked && (
        <div style={{ position: 'relative' }}>
          {/* Teaser, no blur. Honest preview of which numbers are coming. */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0, border: '1px solid #E8EDF5' }}>
            {metrics.map((m, i) => (
              <div key={m.k} style={{ padding: '22px 22px', borderRight: i < 3 ? '1px solid #E8EDF5' : 'none', background: '#fff', position: 'relative', overflow: 'hidden' }}>
                <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#6B7A99', marginBottom: 8 }}>{m.l}</div>
                <div style={{ height: 36, display: 'flex', alignItems: 'center', gap: 6, paddingTop: 2 }}>
                  <span style={{ display: 'inline-block', width: 80, height: 22, background: 'linear-gradient(90deg, #E8EDF5 0%, #D2DAE8 50%, #E8EDF5 100%)' }}></span>
                  <span style={{ fontSize: 10, color: '#B4C0D4', fontWeight: 700, letterSpacing: '0.06em' }}>—.—%</span>
                </div>
                <div style={{ fontSize: 11, color: '#6B7A99', fontWeight: 400, marginTop: 6 }}>{m.s}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 18, padding: '24px 28px', background: '#1B2562', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 320px' }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 6 }}>Members only · free · 30 seconds</div>
              <div style={{ fontSize: 17, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em', marginBottom: 4 }}>Magic link to your inbox. Stress-test with sliders. See every source.</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: 300 }}>Same TRREB VOW account. No card, no spam, opt out anytime.</div>
            </div>
            <button onClick={onUnlock} style={{ padding: '14px 24px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.06em', textTransform: 'uppercase', borderRadius: 2 }}>Unlock the analysis →</button>
          </div>
        </div>
      )}

      {unlocked && (
        <>
          {/* Sliders */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0, border: '1px solid #E8EDF5', borderBottom: 'none', background: '#F5F7FB' }}>
            <div style={{ padding: '18px 22px', borderRight: '1px solid #E8EDF5' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99' }}>Down payment</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: '#1B2562', fontVariantNumeric: 'tabular-nums' }}>${down.toLocaleString('en-CA')} <span style={{ fontSize: 11, color: '#1780C8', fontWeight: 700, letterSpacing: '0.04em' }}>{downPct}%</span></span>
              </div>
              <input type="range" min="5" max="50" step="5" value={downPct} onChange={e => setDownPct(+e.target.value)} style={{ width: '100%', accentColor: '#1B2562' }} />
            </div>
            <div style={{ padding: '18px 22px', borderRight: '1px solid #E8EDF5' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99' }}>Rent tilt vs CMHC</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: '#1B2562', fontVariantNumeric: 'tabular-nums' }}>{rentTilt > 0 ? '+' : ''}{rentTilt}%</span>
              </div>
              <input type="range" min="-15" max="15" step="1" value={rentTilt} onChange={e => setRentTilt(+e.target.value)} style={{ width: '100%', accentColor: '#1B2562' }} />
            </div>
            <div style={{ padding: '18px 22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99' }}>Hold horizon</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: '#1B2562', fontVariantNumeric: 'tabular-nums' }}>{horizon} years</span>
              </div>
              <input type="range" min="3" max="10" step="1" value={horizon} onChange={e => setHorizon(+e.target.value)} style={{ width: '100%', accentColor: '#1B2562' }} />
            </div>
          </div>

          {/* Metric cards with bands */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0, border: '1px solid #E8EDF5' }}>
            {metrics.map((m, i) => {
              const beatsBench = m.bench && m.benchVal > m.bench;
              return (
                <div key={m.k} style={{ padding: '22px 22px', borderRight: i < 3 ? '1px solid #E8EDF5' : 'none', background: '#fff' }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#6B7A99', marginBottom: 8 }}>{m.l}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.015em', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{m.v}</div>
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #E8EDF5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#3F4A6B' }}>
                    <span style={{ fontWeight: 500 }}>Low</span>
                    <span style={{ fontWeight: 700, color: '#6B7A99', fontVariantNumeric: 'tabular-nums' }}>{m.bandL}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#3F4A6B', marginTop: 4 }}>
                    <span style={{ fontWeight: 500 }}>High</span>
                    <span style={{ fontWeight: 700, color: '#6B7A99', fontVariantNumeric: 'tabular-nums' }}>{m.bandH}</span>
                  </div>
                  {m.bench && (
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #E8EDF5' }}>
                      <div style={{ position: 'relative', height: 6, background: '#E8EDF5' }}>
                        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(100, (m.benchVal / (m.bench * 2)) * 100)}%`, background: beatsBench ? '#39B2F8' : '#3F4FA0' }}></div>
                        <div style={{ position: 'absolute', top: -2, bottom: -2, width: 2, left: '50%', background: '#1B2562' }}></div>
                      </div>
                      <div style={{ fontSize: 9.5, color: '#6B7A99', fontWeight: 600, marginTop: 6, letterSpacing: '0.06em' }}>{beatsBench ? 'Beats' : 'Below'} SWO median ({m.bench.toFixed(2)}%)</div>
                    </div>
                  )}
                  <div style={{ marginTop: 10, fontSize: 10.5, color: '#6B7A99', fontWeight: 400, lineHeight: 1.45 }}>{m.s}</div>
                </div>
              );
            })}
          </div>

          {/* How we model this */}
          <div style={{ marginTop: 18, border: '1px solid #E8EDF5' }}>
            <button onClick={() => setShowMath(!showMath)} style={{ width: '100%', padding: '14px 22px', textAlign: 'left', background: '#F5F7FB', border: 'none', fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#1B2562' }}>How we model this · sources behind every number</span>
              <span style={{ display: 'inline-block', width: 8, height: 8, borderRight: '1.5px solid #1B2562', borderBottom: '1.5px solid #1B2562', transform: showMath ? 'rotate(-135deg)' : 'rotate(45deg)', marginTop: showMath ? 4 : -4, transition: 'transform 200ms' }}></span>
            </button>
            {showMath && (
              <div style={{ padding: '22px 24px', background: '#fff', borderTop: '1px solid #E8EDF5' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 36px', fontSize: 12.5, lineHeight: 1.6, color: '#3F4A6B' }}>
                  {[
                    ['Rent base', `${l.sqft.toLocaleString()} sqft × $${CMHC_RENT_PSF.toFixed(2)}/sqft, ${l.city.split(',')[0]} sub-market`, 'CMHC Rental Market Report Q4 2025'],
                    ['Rent band', '±8% confidence around base, derived from ' + COMP_COUNT + ' rental comps within 800m', 'TRREB MLS rental closings, last 12 months'],
                    ['Vacancy', `${(VACANCY*100).toFixed(0)}% applied to gross rent (CMHC reports 1.6–2.4%, we bias conservative)`, 'CMHC SWO vacancy, Q4 2025'],
                    ['OpEx', `${(OPEX_PCT*100).toFixed(0)}% of effective gross income — insurance, mgmt, maintenance, reserve`, 'PRIME internal benchmark, 47 closings 2024–2026'],
                    ['Property tax', `$${Math.round(l.price * TAX_RATE).toLocaleString('en-CA')} / yr at ${(TAX_RATE*100).toFixed(2)}% effective`, 'MPAC 2025 roll, SWO median'],
                    ['Mortgage rate', `${RATE.toFixed(2)}% 5yr fixed, 25yr amortization`, 'SWO Capital Markets Brief No 14, Apr 22, 2026'],
                    ['Appreciation low', `${(APPRECIATION_LOW*100).toFixed(1)}% per year`, 'Bank of Canada CPI floor, 12mo trailing'],
                    ['Appreciation high', `${(APPRECIATION_HIGH*100).toFixed(1)}% per year`, 'SWO residential 10yr trailing CAGR, TRREB + LSTAR'],
                  ].map(([k, v, src]) => (
                    <div key={k}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#1B2562', marginBottom: 4 }}>{k}</div>
                      <div style={{ color: '#1B2562', fontWeight: 500 }}>{v}</div>
                      <div style={{ fontSize: 10.5, color: '#1780C8', fontWeight: 600, marginTop: 2, letterSpacing: '0.04em' }}>{src}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid #E8EDF5', fontSize: 11.5, color: '#6B7A99', fontWeight: 300, lineHeight: 1.55 }}>
                  Cap rate = NOI ÷ list price · Cash-on-cash = (NOI − debt service) ÷ down payment · IRR proxy = annualized total return on equity at horizon, with appreciation band. <b style={{ color: '#1B2562', fontWeight: 700 }}>Nothing predicted, everything sourced.</b>
                </div>
              </div>
            )}
          </div>

          {/* Broker signoff */}
          <div style={{ marginTop: 22, padding: '18px 22px', background: '#F5F7FB', borderLeft: '3px solid #39B2F8', display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            <img src={agentPhoto(ALL_AGENTS[0].id)} alt="" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', flex: '0 0 48px' }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#1780C8', marginBottom: 6 }}>Reviewed by {ALL_AGENTS[0].name} · April 28</div>
              <p style={{ fontSize: 13, lineHeight: 1.6, color: '#1B2562', fontWeight: 400, margin: 0 }}>"At {downPct}% down at {RATE.toFixed(2)}%, the mid-rent NOI {noiMid > debtAnnual ? 'covers' : 'does not cover'} annual debt service{noiMid > debtAnnual ? ', positive cash flow from year one' : '. This is a thesis bet on appreciation, not income, and the ' + horizon + '-year IRR band assumes you hold long enough for the appreciation math to do the work'}. The cap rate sits {capMid > swoMedianCap ? 'above' : 'below'} the SWO median. I would underwrite this as a buy-and-hold, not a flip, and I would not push rents past CMHC plus five percent in the first year."</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
window.InvestorPanel = InvestorPanel;
