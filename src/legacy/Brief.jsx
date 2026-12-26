// ============================================================
// The SWO Capital Markets Brief · subscription product.
// Valery audit Q4: "Capital Markets Brief migrates to a
// subscription product with a paid tier for institutional readers."
// Free tier (the public Brief, 2 weeks late) + Institutional tier
// (early access, full archive, source CSVs, monthly call with
// the broker of record). Editorial typography: Cormorant Garamond
// is brand-reserved for this surface only.
// ============================================================

const BRIEF_ISSUES = [
  { no: 14, date: 'Apr 22, 2026', title: 'The April Read · Heritage holds, new build softens.', cover: 'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?w=1200&q=85', tag: 'Quarterly thesis', summary: 'Heritage residential in London Old South and Wortley posted a 4.1% premium to the postal code average for the fifth consecutive quarter. New build north of Oxford softened 2.8% over the same window. The spread is now wider than at any point since mid-2022, and we read it as a structural preference for finished blocks over greenfield.' },
  { no: 13, date: 'Apr 8, 2026',  title: 'Rates and the seasonal cycle.',                       cover: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=85', tag: 'Rates', summary: 'The 5yr fixed held at 5.34% through the spring market. We expect the BoC to cut 25bp in June, which would bring underwriting rates to 5.05% by the July listing wave.' },
  { no: 12, date: 'Mar 25, 2026', title: 'Grand Bend cottage stock, twelve charts.',            cover: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=85', tag: 'Sub-market', summary: 'Second-row Grand Bend cottage stock is trading 22% behind waterfront, a wider gap than the 5yr average of 14%. We see opportunity in the second row, especially north of the harbour.' },
  { no: 11, date: 'Mar 11, 2026', title: 'The Lucan commuter premium.',                          cover: 'https://images.unsplash.com/photo-1449844908441-8829872d2607?w=1200&q=85', tag: 'Sub-market', summary: 'Lucan single family stock now trades at a $42K premium to the same square footage in Ailsa Craig, up from $24K twelve months ago. The school district is doing more of the work than the commute.' },
  { no: 10, date: 'Feb 25, 2026', title: 'Western faculty buyer cohort, sized.',                 cover: 'https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=1200&q=85', tag: 'Demand', summary: 'A sizing of the Western University faculty buyer cohort, by department and tenure status, against the Old North and Masonville absorption rate.' },
  { no: 9,  date: 'Feb 11, 2026', title: 'When DOM means something. When it doesn\'t.',          cover: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200&q=85', tag: 'Method', summary: 'Days on market is a confounded variable. We separate the listing-quality contribution from the underlying market velocity and find DOM only signals demand in three of the six SWO sub-markets.' },
];

function BriefPage({ go }) {
  const [tier, setTier] = React.useState('institutional'); // institutional | free
  const [email, setEmail] = React.useState('');
  const [subscribed, setSubscribed] = React.useState(false);
  const broker = ALL_AGENTS[0];

  const submit = (e) => { e.preventDefault(); if (/\S+@\S+\.\S+/.test(email)) setSubscribed(true); };

  return (
    <div style={{ background: '#10173F', minHeight: '100vh', color: '#fff' }}>
      <div style={{ background: '#000', color: 'rgba(255,255,255,0.7)', padding: '10px 48px', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between' }}>
        <span>The SWO Capital Markets Brief · A PRIME publication</span>
        <span style={{ color: '#39B2F8' }}>Issue No 14 · Out now</span>
      </div>
      <div style={{ background: '#10173F' }}>
        <ProtoNav route="brief" go={go} />
      </div>

      {/* COVER */}
      <section style={{ padding: '72px 48px 64px', maxWidth: 1400, margin: '0 auto', display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 64, alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.32em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 22 }}>The SWO Brief · Issue No 14 · April 2026</div>
          <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 'clamp(3rem, 6vw, 5.6rem)', fontWeight: 500, fontStyle: 'italic', lineHeight: 0.95, letterSpacing: '-0.018em', color: '#fff', margin: 0, maxWidth: '14ch' }}>Heritage holds. New build softens.</h1>
          <div style={{ width: 80, height: 3, background: '#39B2F8', margin: '28px 0' }}></div>
          <p style={{ fontSize: 18, fontWeight: 300, color: 'rgba(255,255,255,0.82)', maxWidth: '52ch', lineHeight: 1.55, margin: '0 0 28px' }}>The quarterly read on southwestern Ontario residential, written by the broker of record. Issued on the second Tuesday of every month, plus a quarterly thesis. Twice a month. Never AI written. Always signed.</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <img src={agentPhoto(broker.id)} alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid #39B2F8' }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', letterSpacing: '-0.005em' }}>{broker.name}</div>
              <div style={{ fontSize: 11, fontWeight: 500, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.08em' }}>Broker of Record, PRIME Real Estate · Editor</div>
            </div>
          </div>
        </div>
        <div style={{ position: 'relative', aspectRatio: '3/4', overflow: 'hidden', boxShadow: '0 32px 64px rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <img src={BRIEF_ISSUES[0].cover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: 'brightness(0.7)' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0.4) 0%, rgba(0,0,0,0.85) 100%)' }}></div>
          <div style={{ position: 'absolute', left: 28, top: 28, right: 28, fontFamily: 'var(--font-sans)' }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.3em', color: '#39B2F8', textTransform: 'uppercase' }}>The SWO Brief</div>
            <div style={{ width: 30, height: 1, background: '#39B2F8', margin: '8px 0' }}></div>
            <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.65)', textTransform: 'uppercase' }}>Issue No 14 · April 2026</div>
          </div>
          <div style={{ position: 'absolute', left: 28, bottom: 28, right: 28 }}>
            <div style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 38, fontStyle: 'italic', fontWeight: 500, color: '#fff', lineHeight: 1.0, letterSpacing: '-0.012em' }}>Heritage holds.</div>
            <div style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 38, fontStyle: 'italic', fontWeight: 500, color: 'rgba(255,255,255,0.6)', lineHeight: 1.0, letterSpacing: '-0.012em' }}>New build softens.</div>
            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.2)', fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.16em', textTransform: 'uppercase' }}>14 charts · 28 pages · Signed</div>
          </div>
        </div>
      </section>

      {/* TIERS */}
      <section style={{ background: '#fff', color: '#1B2562', padding: '80px 48px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.28em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Subscribe</div>
            <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(2.2rem, 4.4vw, 3.6rem)', fontWeight: 500, fontStyle: 'italic', color: '#1B2562', letterSpacing: '-0.015em', lineHeight: 1.05, margin: '0 auto', maxWidth: '20ch' }}>Two tiers. Same broker writing.</h2>
            <div style={{ width: 60, height: 3, background: '#39B2F8', margin: '20px auto 0' }}></div>
            <p style={{ fontSize: 15, fontWeight: 300, color: '#3F4A6B', maxWidth: '60ch', margin: '20px auto 0', lineHeight: 1.6 }}>The Brief is free. Always will be. The Institutional tier exists for funds, family offices, and brokerages who need the data behind the charts, the early read, and the monthly call.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, maxWidth: 1100, margin: '0 auto' }}>
            {/* FREE */}
            <div onClick={() => setTier('free')} style={{ padding: '32px 32px 36px', border: tier === 'free' ? '2px solid #1B2562' : '1px solid #E8EDF5', background: '#fff', cursor: 'pointer', position: 'relative' }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#6B7A99', textTransform: 'uppercase', marginBottom: 6 }}>The Brief · Free</div>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 56, fontWeight: 500, color: '#1B2562', letterSpacing: '-0.022em', lineHeight: 1, marginBottom: 4 }}>$0</div>
              <div style={{ fontSize: 12, color: '#6B7A99', fontWeight: 400, marginBottom: 24 }}>Forever. No card asked.</div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 }}>
                {[
                  ['Every issue', '14 days after the institutional release'],
                  ['Editorial only', 'The signed thesis, no source CSVs'],
                  ['12 issues / yr', 'Plus 4 quarterly theses'],
                  ['Unsubscribe', 'One click, any email'],
                ].map(([h, s]) => (
                  <li key={h} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13 }}>
                    <span style={{ marginTop: 6, width: 6, height: 6, background: '#39B2F8', flex: '0 0 6px' }}></span>
                    <div><b style={{ color: '#1B2562', fontWeight: 700 }}>{h}</b><br/><span style={{ color: '#6B7A99', fontWeight: 400 }}>{s}</span></div>
                  </li>
                ))}
              </ul>
              <div style={{ paddingTop: 18, borderTop: '1px solid #E8EDF5', fontSize: 11.5, color: '#6B7A99', fontWeight: 400, lineHeight: 1.55 }}>Most readers will never need more than this. The Brief itself is the moat, the data behind it is a service.</div>
            </div>

            {/* INSTITUTIONAL */}
            <div onClick={() => setTier('institutional')} style={{ padding: '32px 32px 36px', border: tier === 'institutional' ? '2px solid #39B2F8' : '1px solid #E8EDF5', background: tier === 'institutional' ? '#10173F' : '#fff', color: tier === 'institutional' ? '#fff' : '#1B2562', cursor: 'pointer', position: 'relative' }}>
              <div style={{ position: 'absolute', top: 16, right: 16, padding: '4px 10px', background: '#39B2F8', color: '#1B2562', fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase' }}>For funds + offices</div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 6 }}>Institutional</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 4 }}>
                <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 56, fontWeight: 500, color: tier === 'institutional' ? '#fff' : '#1B2562', letterSpacing: '-0.022em', lineHeight: 1 }}>$2,400</span>
                <span style={{ fontSize: 13, color: tier === 'institutional' ? 'rgba(255,255,255,0.65)' : '#6B7A99', fontWeight: 500 }}>/ year</span>
              </div>
              <div style={{ fontSize: 12, color: tier === 'institutional' ? 'rgba(255,255,255,0.65)' : '#6B7A99', fontWeight: 400, marginBottom: 24 }}>One seat. Per firm pricing for 5+ seats.</div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 }}>
                {[
                  ['Early access', 'Every issue 14 days before the public release'],
                  ['Source CSVs', 'Every chart with the underlying data, weekly'],
                  ['Full archive', 'Every issue since No 1 (Jan 2023), tagged'],
                  ['Monthly call', '45 minutes with the broker of record, recorded'],
                  ['Custom pulls', 'Two ad hoc SWO sub-market reads per year, broker written'],
                  ['Audit rights', 'Annual review of our sources and methodology'],
                ].map(([h, s]) => (
                  <li key={h} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13 }}>
                    <span style={{ marginTop: 6, width: 6, height: 6, background: '#39B2F8', flex: '0 0 6px' }}></span>
                    <div><b style={{ color: tier === 'institutional' ? '#fff' : '#1B2562', fontWeight: 700 }}>{h}</b><br/><span style={{ color: tier === 'institutional' ? 'rgba(255,255,255,0.7)' : '#6B7A99', fontWeight: 400 }}>{s}</span></div>
                  </li>
                ))}
              </ul>
              <div style={{ paddingTop: 18, borderTop: tier === 'institutional' ? '1px solid rgba(255,255,255,0.18)' : '1px solid #E8EDF5', fontSize: 11.5, color: tier === 'institutional' ? 'rgba(255,255,255,0.7)' : '#6B7A99', fontWeight: 400, lineHeight: 1.55 }}>23 subscribers as of April 2026. Three Toronto family offices, four pension fund underwriters, eleven SWO brokerages, five solo investors above $5M residential AUM.</div>
            </div>
          </div>

          {/* SUBSCRIBE FORM */}
          <div style={{ maxWidth: 720, margin: '48px auto 0', padding: '32px 36px', background: '#F5F7FB', borderTop: '3px solid #39B2F8' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 12 }}>Subscribe · {tier === 'free' ? 'The Brief · free' : 'Institutional · $2,400 / year'}</div>
            {!subscribed && (
              <form onSubmit={submit} style={{ display: 'flex', gap: 0 }}>
                <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder={tier === 'institutional' ? 'name@yourfirm.ca' : 'name@example.com'} style={{ flex: 1, padding: '16px 18px', border: '1px solid #1B2562', borderRight: 'none', fontSize: 14, fontFamily: 'inherit', outline: 'none', color: '#1B2562', background: '#fff' }} />
                <button type="submit" style={{ padding: '0 28px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{tier === 'free' ? 'Send issue No 14' : 'Request institutional access'}</button>
              </form>
            )}
            {subscribed && (
              <div style={{ padding: '18px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <span style={{ fontSize: 14, color: '#1B2562', fontWeight: 600 }}>{tier === 'free' ? `Issue No 14 sent to ${email}. Check spam if it does not arrive in 5 minutes.` : `Application received. ${broker.name.split(' ')[0]} will reach out within one business day for an intro call.`}</span>
              </div>
            )}
            <div style={{ marginTop: 14, fontSize: 11, color: '#6B7A99', fontWeight: 400, lineHeight: 1.55 }}>
              {tier === 'free' ? 'You will receive a magic link to confirm. We do not store passwords. Unsubscribe in one click from any email.' : 'Institutional applications include a 30 minute discovery call before billing. We do not auto-charge. Annual invoice via Stripe or wire. Net 30 standard.'}
            </div>
          </div>
        </div>
      </section>

      {/* ARCHIVE */}
      <section style={{ padding: '80px 48px', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 36, paddingBottom: 14, borderBottom: '2px solid rgba(255,255,255,0.18)', flexWrap: 'wrap', gap: 24 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>The archive · 14 issues since Jan 2023</div>
            <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(2rem, 4vw, 3rem)', fontStyle: 'italic', fontWeight: 500, color: '#fff', letterSpacing: '-0.012em', margin: 0 }}>Every issue. Always signed.</h2>
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', fontWeight: 300, textAlign: 'right', maxWidth: '32ch' }}>Free tier sees issues 14 days late. Institutional tier sees them in full, day-of, with source CSVs attached.</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 22 }}>
          {BRIEF_ISSUES.map((issue, i) => {
            const locked = i > 0; // Latest is open. Older issues "locked" for free tier in this UI.
            return (
              <article key={issue.no} style={{ background: '#1B2562', border: '1px solid rgba(57,178,248,0.18)', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'relative', aspectRatio: '4/3', overflow: 'hidden' }}>
                  <img src={issue.cover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: 'brightness(0.6)' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,23,63,0.3) 0%, rgba(16,23,63,0.9) 100%)' }}></div>
                  <div style={{ position: 'absolute', top: 14, left: 14, fontSize: 9.5, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase' }}>Issue No {issue.no}</div>
                  <div style={{ position: 'absolute', top: 14, right: 14, fontSize: 9, fontWeight: 600, letterSpacing: '0.14em', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', background: 'rgba(0,0,0,0.4)', padding: '3px 8px' }}>{issue.tag}</div>
                  <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
                    <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 26, fontStyle: 'italic', fontWeight: 500, color: '#fff', lineHeight: 1.05, letterSpacing: '-0.008em', maxWidth: '14ch' }}>{issue.title.split('·')[0].trim()}</div>
                    {issue.title.split('·')[1] && (
                      <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontStyle: 'italic', fontWeight: 500, color: 'rgba(255,255,255,0.55)', lineHeight: 1.05, letterSpacing: '-0.008em' }}>{issue.title.split('·')[1].trim()}</div>
                    )}
                  </div>
                </div>
                <div style={{ padding: '18px 20px 20px' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '0.14em', color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase', marginBottom: 10 }}>{issue.date}</div>
                  <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.78)', lineHeight: 1.55, fontWeight: 300, margin: 0 }}>{issue.summary}</p>
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.12)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: '#39B2F8', letterSpacing: '0.06em' }}>{locked ? 'Institutional only · Open' : 'Open · read full issue'} →</span>
                    {locked && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="1.8"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* WHY */}
      <section style={{ background: '#000', padding: '64px 48px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 48 }}>
          {[
            { n: '01', t: 'Always signed.', b: 'Every issue carries a name. The broker of record writes it. No ghost writers, no AI cadence, no anonymous attribution. If we made a call last quarter and it turned out wrong, we say so in the next issue.' },
            { n: '02', t: 'Every chart sourced.', b: 'TRREB, LSTAR, Sarnia-Lambton, CMHC, MPAC, BoC. Footnoted on the page. Institutional subscribers see the CSVs the charts were built from. No black-box predictions.' },
            { n: '03', t: 'Twice a month. Not daily.', b: 'We respect that the reader has a day job. Mid-month and end-of-month, plus four quarterly theses. 16 issues a year. Never a five-paragraph email.' },
          ].map(c => (
            <div key={c.n}>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#39B2F8', letterSpacing: '-0.018em', lineHeight: 1, marginBottom: 14 }}>{c.n}</div>
              <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontStyle: 'italic', fontWeight: 500, color: '#fff', letterSpacing: '-0.008em', margin: '0 0 10px' }}>{c.t}</h3>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', fontWeight: 300, lineHeight: 1.6, margin: 0 }}>{c.b}</p>
            </div>
          ))}
        </div>
      </section>

      <ProtoFooter go={go} />
    </div>
  );
}

window.BriefPage = BriefPage;
