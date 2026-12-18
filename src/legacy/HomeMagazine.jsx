// Direction C — MAGAZINE.
// The reference: Cereal magazine, Apartamento, Kinfolk. Lifestyle-led, full-bleed photography,
// asymmetric grid, big editorial type. The "broker who walks the land" half of the voice.
// Most aspirational, most photo-dependent, the boldest break from realtor-template tropes.

function HomeMagazine({ go }) {
  // Live TRREB IDX feed for the editorial inventory grid. Public path —
  // no consumer session required, VOW-only fields (DOM, sold history) are
  // stripped at the mapper. Falls back to mocks.
  const feed = (typeof window !== 'undefined' && window.useIdxFeatured) ? window.useIdxFeatured(8) : { listings: [] };
  const live = feed.listings.length ? feed.listings : (window.HOME_LISTINGS || []);
  const featured = live[0];
  const grid = live.slice(1, 5);
  return (
    <div style={magStyles.page}>
      {/* Top utility bar */}
      <div style={magStyles.topBar}>
        <span>SOUTHWESTERN ONTARIO · ESTABLISHED LONDON</span>
        <span>SPRING ISSUE · 2026</span>
        <span>519 473 9992</span>
      </div>
      {go ? <ProtoNav route="home" go={go} /> : <HomeNav variant="light" />}

      {/* HERO — full-bleed photo, type overlay */}
      <section style={magStyles.hero}>
        <img src="https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=2400&q=85" alt="" style={magStyles.heroImg} />
        <div style={magStyles.heroGrad} />
        <div style={magStyles.heroContent}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 24 }}>Volume One · Issue Fourteen</div>
          <h1 style={magStyles.h1}>
            We don't sell houses.<br/>
            We tell the story of where you live.
          </h1>
          <Rule width={120} thick mb={32} />
          <p style={magStyles.lede}>
            A southwestern Ontario brokerage with a print-magazine sensibility and a market-strategist read. Listings as essays. Communities as features. Agents as the people who actually walk the land. The PRIME way of doing real estate.
          </p>
          <div style={{ display: 'flex', gap: 12, marginTop: 36 }}>
            <button style={magStyles.ctaPrimary}>Browse the inventory</button>
            <button style={magStyles.ctaGhost}>Read the SWO Brief</button>
          </div>
        </div>
        <div style={magStyles.heroFootCaption}>
          <span style={{ color: '#39B2F8', fontWeight: 700 }}>FEATURED</span>
          <span style={{ color: 'rgba(255,255,255,0.85)' }}>{featured ? `${featured.addr || featured.address} · ${featured.city || ''}` : '204 Michigan Ave · London, ON'}</span>
          <span style={{ color: 'rgba(255,255,255,0.55)' }}>{featured ? `${fmtPrice(featured.price)} · ${featured.beds} bed · ${featured.baths} bath` : '$1,245,000 · 4 bed · 3 bath'}</span>
        </div>
      </section>

      {/* MASTHEAD — three audiences */}
      <section style={magStyles.masthead}>
        <div style={magStyles.mastheadIntro}>
          <Eyebrow>The Volume</Eyebrow>
          <h2 style={magStyles.h2}>Inside this issue.</h2>
          <Rule width={60} thick mb={0} />
        </div>
        <div style={magStyles.mastheadGrid}>
          {[
            { num: 'I', kicker: 'Property', title: 'The featured inventory', body: 'Six homes across the SWO footprint, from a Wortley heritage to a Grand Bend cottage with the lake at the foot of the lawn.' },
            { num: 'II', kicker: 'Markets', title: 'The SWO brief', body: 'Issue №14. Rates held, inventory up eleven percent, and the streets in Old South where days-on-market collapsed last week.' },
            { num: 'III', kicker: 'Geography', title: 'The footprint', body: 'London, Grand Bend, Lucan, Exeter, Ailsa Craig, Ilderton. Six markets, one operator, and the read on each one.' },
          ].map((m, i) => (
            <div key={i} style={magStyles.mastheadItem}>
              <div style={magStyles.mastheadNum}>{m.num}</div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.2em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>{m.kicker}</div>
              <h3 style={magStyles.mastheadTitle}>{m.title}</h3>
              <p style={magStyles.mastheadBody}>{m.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED LISTING — magazine spread */}
      <section style={magStyles.feature}>
        <div style={magStyles.featureGrid}>
          <div style={magStyles.featureImgWrap}>
            <img src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1600&q=85" alt="" style={magStyles.featureImg} />
          </div>
          <div style={magStyles.featureText}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 24 }}>Property of the issue · Grand Bend</div>
            <h2 style={magStyles.featureH}>22 Lakeview Drive</h2>
            <Rule width={60} thick mb={28} />
            <p style={magStyles.featureBody}>
              Five bedrooms, four baths, three thousand six hundred and forty square feet, and a hundred and twelve feet of lake frontage that nobody else gets to look at. The kind of cottage that has held the same family for thirty years and sells once a generation.
            </p>
            <p style={magStyles.featureBody}>
              We walked it in early April. The story is on the dock at sunset, not the granite countertops.
            </p>
            <div style={magStyles.featureMeta}>
              <div><label>Price</label><span>$1,895,000</span></div>
              <div><label>Bed · Bath</label><span>5 · 4</span></div>
              <div><label>Lot</label><span>112ft frontage</span></div>
              <div><label>$/sqft</label><span>$521</span></div>
            </div>
            <button style={magStyles.featureCta}>Read the listing essay</button>
          </div>
        </div>
      </section>

      {/* INVENTORY GRID — asymmetric */}
      <section style={magStyles.inventory}>
        <div style={magStyles.sectionHead}>
          <div>
            <Eyebrow>The Inventory</Eyebrow>
            <h2 style={magStyles.h2}>Listings, told as essays.</h2>
            <Rule width={60} thick mb={0} />
          </div>
          <a style={magStyles.sectionLink}>Browse all 1,247 →</a>
        </div>
        <div style={magStyles.invGrid}>
          {grid.map((l, i) => (
            <article key={l.id} style={{
              ...magStyles.invCard,
              gridColumn: i === 0 ? 'span 2' : 'span 1',
            }}>
              <img src={l.img || (window.HOME_LISTINGS||[])[0]?.img} alt={l.addr || l.address} style={{
                ...magStyles.invImg, height: i === 0 ? 480 : 320,
              }} />
              <div style={magStyles.invBody}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase' }}>{(l.city || '').split(',')[0]} · {l.status}{l.isPrime ? ' · ◆ PRIME' : ''}</div>
                <h3 style={{ fontSize: i === 0 ? 28 : 22, fontWeight: 700, color: '#1B2562', margin: '8px 0 8px', letterSpacing: '-0.01em', lineHeight: 1.15 }}>{l.addr || l.address}</h3>
                <div style={{ fontSize: 14, fontWeight: 300, color: '#6B7A99' }}>{l.beds} bed · {l.baths} bath{l.sqft ? ` · ${l.sqft.toLocaleString()} sqft` : ''}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#1B2562', marginTop: 14, letterSpacing: '-0.01em' }}>{fmtPrice(l.price)}</div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* THE BRIEF — editorial pull-quote treatment */}
      <section style={magStyles.briefSection}>
        <div style={magStyles.briefInner}>
          <div style={magStyles.briefIssue}>SWO Capital Markets Brief · Issue №14 · Apr 28, 2026</div>
          <blockquote style={magStyles.briefQuote}>
            "Rates held. Inventory in London is up eleven percent against October. Buyers who waited through spring are the ones writing offers now. Here is what we are watching in the back half."
          </blockquote>
          <div style={magStyles.briefAttribution}>
            <Rule width={40} mb={14} />
            <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', letterSpacing: '0.04em' }}>JUSTIN KONIKOW</div>
            <div style={{ fontSize: 12, fontWeight: 300, color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>Broker of record · PRIME</div>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 40, justifyContent: 'center' }}>
            <button style={magStyles.briefCta}>Read this issue</button>
            <button style={magStyles.briefCtaGhost}>Subscribe to the brief</button>
          </div>
        </div>
      </section>

      {/* AGENTS — portrait gallery */}
      <section style={magStyles.agentsSection}>
        <div style={magStyles.sectionHead}>
          <div>
            <Eyebrow>The Contributors</Eyebrow>
            <h2 style={magStyles.h2}>The people who walk the land.</h2>
            <Rule width={60} thick mb={0} />
          </div>
          <a style={magStyles.sectionLink}>The full team →</a>
        </div>
        <div style={magStyles.agentGrid}>
          {HOME_AGENTS.map((a, i) => (
            <div key={a.id} style={magStyles.agentCard}>
              <div style={{ position: 'relative', overflow: 'hidden' }}>
                <img src={a.img} alt={a.name} style={magStyles.agentImg} />
                <div style={magStyles.agentNumber}>0{i+1}</div>
              </div>
              <div style={{ padding: '20px 0' }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.01em' }}>{a.name}</div>
                <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', color: '#39B2F8', textTransform: 'uppercase', marginTop: 6 }}>{a.region}</div>
                <div style={{ fontSize: 14, fontWeight: 300, color: '#3F4A6B', marginTop: 6 }}>{a.specialty}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* COMMUNITIES — dark band, full-bleed */}
      <section style={magStyles.commSection}>
        <div style={magStyles.commHead}>
          <Eyebrow>The Footprint</Eyebrow>
          <h2 style={magStyles.h2Dark}>Six places we know cold.</h2>
          <Rule width={60} thick mb={0} />
        </div>
        <div style={magStyles.commGrid}>
          {HOME_COMMUNITIES.map(c => (
            <div key={c.name} style={magStyles.commCard}>
              <img src={c.img} alt="" style={magStyles.commImg} />
              <div style={magStyles.commGrad} />
              <div style={magStyles.commLabel}>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>{c.name}</div>
                <div style={{ fontSize: 12, fontWeight: 300, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>{c.sold} sold · {c.dom}d avg · {fmtPrice(c.avg)}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <HomeFooter />
    </div>
  );
}

const magStyles = {
  page: { background: '#fff', fontFamily: 'Avenir, sans-serif', color: '#1B2562' },
  topBar: {
    background: '#10173F', color: 'rgba(255,255,255,0.6)',
    padding: '8px 48px', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.18em',
    display: 'flex', justifyContent: 'space-between',
  },

  hero: { position: 'relative', height: 760, overflow: 'hidden' },
  heroImg: { width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: 'brightness(0.7)' },
  heroGrad: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0.55) 0%, rgba(16,23,63,0.25) 40%, rgba(16,23,63,0.85) 100%)' },
  heroContent: { position: 'absolute', left: 64, right: 64, bottom: 96, color: '#fff', maxWidth: 920 },
  h1: {
    fontSize: 'clamp(2.75rem, 6vw, 5.25rem)', fontWeight: 700, lineHeight: 1.0,
    letterSpacing: '-0.025em', margin: '0 0 28px', color: '#fff',
  },
  lede: { fontSize: 18.5, fontWeight: 300, lineHeight: 1.55, color: 'rgba(255,255,255,0.85)', maxWidth: '60ch', margin: 0 },
  heroFootCaption: {
    position: 'absolute', left: 64, bottom: 32, display: 'flex', gap: 16,
    fontSize: 11, fontWeight: 600, letterSpacing: '0.18em', textTransform: 'uppercase',
  },
  ctaPrimary: { padding: '14px 26px', background: '#39B2F8', color: '#1B2562', border: 'none', borderRadius: 4, fontSize: 14, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.02em', fontFamily: 'inherit' },
  ctaGhost: { padding: '14px 26px', background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 4, fontSize: 14, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.02em', fontFamily: 'inherit' },

  masthead: { padding: '96px 64px', background: '#fff' },
  mastheadIntro: { marginBottom: 48 },
  mastheadGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 64 },
  mastheadItem: { borderTop: '1px solid #1B2562', paddingTop: 28 },
  mastheadNum: { fontSize: 28, fontWeight: 700, color: '#1B2562', letterSpacing: '0.04em', marginBottom: 16 },
  mastheadTitle: { fontSize: 24, fontWeight: 700, color: '#1B2562', margin: '0 0 12px', letterSpacing: '-0.01em', lineHeight: 1.2 },
  mastheadBody: { fontSize: 15, fontWeight: 300, lineHeight: 1.6, color: '#3F4A6B', margin: 0 },

  feature: { padding: '0 64px 96px', background: '#fff' },
  featureGrid: { display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 64, alignItems: 'center' },
  featureImgWrap: { position: 'relative' },
  featureImg: { width: '100%', height: 640, objectFit: 'cover', display: 'block' },
  featureText: { padding: '20px 0' },
  featureH: { fontSize: 'clamp(2.25rem, 4.5vw, 3.75rem)', fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em', color: '#1B2562', margin: '0 0 16px' },
  featureBody: { fontSize: 16, fontWeight: 300, lineHeight: 1.65, color: '#3F4A6B', margin: '0 0 16px', maxWidth: '52ch' },
  featureMeta: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0, margin: '32px 0', borderTop: '1px solid #E8EDF5', borderBottom: '1px solid #E8EDF5', padding: '20px 0' },
  featureCta: { padding: '14px 26px', background: '#1B2562', color: '#fff', border: 'none', borderRadius: 4, fontSize: 14, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.02em', fontFamily: 'inherit' },

  inventory: { padding: '0 64px 96px', background: '#fff' },
  sectionHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40, gap: 24, flexWrap: 'wrap' },
  sectionLink: { fontSize: 13, fontWeight: 600, color: '#1780C8', cursor: 'pointer' },
  h2: { fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em', color: '#1B2562', margin: '0 0 14px' },
  h2Dark: { fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em', color: '#fff', margin: '0 0 14px' },
  invGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32 },
  invCard: { cursor: 'pointer' },
  invImg: { width: '100%', objectFit: 'cover', display: 'block' },
  invBody: { padding: '24px 0 12px' },

  briefSection: { background: '#1B2562', color: '#fff', padding: '120px 64px' },
  briefInner: { maxWidth: 880, margin: '0 auto', textAlign: 'center' },
  briefIssue: { fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 32 },
  briefQuote: {
    fontFamily: "'Cormorant Garamond', Georgia, serif",
    fontSize: 'clamp(1.75rem, 3.6vw, 3rem)', lineHeight: 1.25,
    fontWeight: 400, fontStyle: 'italic', color: '#fff',
    margin: '0 0 40px', letterSpacing: '-0.005em',
  },
  briefAttribution: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
  briefCta: { padding: '14px 26px', background: '#39B2F8', color: '#1B2562', border: 'none', borderRadius: 4, fontSize: 14, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.02em', fontFamily: 'inherit' },
  briefCtaGhost: { padding: '14px 26px', background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 4, fontSize: 14, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.02em', fontFamily: 'inherit' },

  agentsSection: { padding: '96px 64px', background: '#F5F7FB' },
  agentGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 32 },
  agentCard: { cursor: 'pointer' },
  agentImg: { width: '100%', height: 420, objectFit: 'cover', display: 'block', filter: 'grayscale(15%)' },
  agentNumber: {
    position: 'absolute', top: 16, left: 16, fontSize: 11, fontWeight: 700,
    letterSpacing: '0.18em', color: '#fff', background: 'rgba(27,37,98,0.7)',
    padding: '5px 10px',
  },

  commSection: { background: '#10173F', color: '#fff', padding: '120px 64px' },
  commHead: { marginBottom: 56 },
  commGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 },
  commCard: { position: 'relative', height: 320, overflow: 'hidden', cursor: 'pointer' },
  commImg: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  commGrad: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0) 40%, rgba(16,23,63,0.85) 100%)' },
  commLabel: { position: 'absolute', left: 24, bottom: 24, right: 24 },
};
const _magCSS = `
  [data-mag-meta] > div { padding: 0 16px; border-left: 1px solid #E8EDF5; }
  [data-mag-meta] > div:first-child { border-left: none; padding-left: 0; }
  [data-mag-meta] label { display:block; font-size:10px; font-weight:600; letter-spacing:0.14em; text-transform:uppercase; color:#6B7A99; }
  [data-mag-meta] span { display:block; font-size:15px; font-weight:700; color:#1B2562; margin-top:4px; letter-spacing:-0.005em; }
`;
if (!document.getElementById('mag-extra')) {
  const s = document.createElement('style'); s.id = 'mag-extra'; s.textContent = _magCSS;
  document.head.appendChild(s);
}
window.HomeMagazine = HomeMagazine;
