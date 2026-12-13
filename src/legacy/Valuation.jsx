// Home valuation flow, "What's my home worth?"
// Three-step: address -> register (mini-VOW) -> estimate result.
// Persists registration into the same prime_vow_session so it counts as
// a real consumer relationship for TRREB. Estimate is a deterministic
// pseudo-AVM derived from the address string for demo realism.

function ValuationPage({ go }) {
  const [step, setStep] = React.useState('address'); // address | register | result
  const [addr, setAddr] = React.useState('');
  const [details, setDetails] = React.useState({ beds: '4', baths: '3', sqft: '2400', year: '1985' });
  const [reg, setReg] = React.useState({ name: '', email: '', phone: '', tos: false });
  const updReg = (k, v) => setReg({ ...reg, [k]: v });

  const valid = reg.name.trim().length > 1 && /\S+@\S+\.\S+/.test(reg.email) && reg.tos;

  // Match a PRIME agent to the property. Region inference is intentionally
  // loose — if the address mentions any of the SWO anchor cities we route
  // to the regional specialist; otherwise the broker-of-record takes it.
  const matchedAgent = React.useMemo(() => {
    const agents = window.ALL_AGENTS || [];
    if (!agents.length) return null;
    const a = addr.toLowerCase();
    const matches = [
      { test: /\bgrand bend\b|\blambton\b|\bbayfield\b/, id: 'jv' },
      { test: /\bbluewater\b|\bhuron\b|\bgoderich\b|\bkincardine\b/, id: 'sg' },
      { test: /\bst\.?\s*thomas\b|\baylmer\b|\belgin\b|\bport stanley\b/, id: 'rm' },
      { test: /\bchatham\b|\bwallaceburg\b|\btilbury\b|\bwoodstock\b|\btillsonburg\b/, id: 'mt' },
    ];
    for (const m of matches) {
      if (m.test.test(a)) {
        const hit = agents.find(x => x.id === m.id);
        if (hit) return hit;
      }
    }
    // Broker of record fallback.
    return agents.find(x => x.id === 'jk') || agents[0];
  }, [addr]);

  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      <div style={{ background: '#10173F', color: 'rgba(255,255,255,0.7)', padding: '8px 48px', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.18em', display: 'flex', justifyContent: 'space-between' }}>
        <span>HOME VALUATION · PRIME · SWO</span>
        <span>{step === 'address' ? 'STEP 1 OF 3 · ADDRESS' : step === 'register' ? 'STEP 2 OF 3 · CONFIRM' : 'STEP 3 OF 3 · BOOKED'}</span>
      </div>
      <ProtoNav route="home" go={go} />

      {/* Progress strip */}
      <div style={{ background: '#F5F7FB', borderBottom: '1px solid #E8EDF5', padding: '14px 48px', display: 'flex', gap: 8, alignItems: 'center' }}>
        {['address', 'register', 'result'].map((s, i) => (
          <React.Fragment key={s}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 26, height: 26, borderRadius: '50%', background: step === s ? '#1B2562' : (['address','register','result'].indexOf(step) > i ? '#39B2F8' : '#D2DAE8'), color: step === s ? '#fff' : (['address','register','result'].indexOf(step) > i ? '#1B2562' : '#6B7A99'), display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>{i+1}</span>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: step === s ? '#1B2562' : '#6B7A99', textTransform: 'uppercase' }}>{s === 'address' ? 'Address' : s === 'register' ? 'Confirm' : 'Booked'}</span>
            </div>
            {i < 2 && <div style={{ flex: '0 0 64px', height: 1, background: '#D2DAE8' }}></div>}
          </React.Fragment>
        ))}
      </div>

      {step === 'address' && (
        <section style={{ padding: '64px 48px 96px', maxWidth: 880, margin: '0 auto' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>Home valuation · Property-walked</div>
          <h1 style={{ fontSize: 'clamp(2.2rem, 4.5vw, 3.5rem)', fontWeight: 700, letterSpacing: '-0.02em', color: '#1B2562', margin: '14px 0 14px', lineHeight: 1.05 }}>A real valuation, walked by someone who knows the block.</h1>
          <div style={{ width: 60, height: 3, background: '#39B2F8', marginBottom: 24 }}></div>
          <p style={{ fontSize: 16, fontWeight: 300, color: '#3F4A6B', maxWidth: '58ch', lineHeight: 1.6, margin: '0 0 36px' }}>We don't ship algorithm-only numbers. Tell us the address, a PRIME REALTOR® who works that block reaches out within one business day to set up a walkthrough. Comparables, finishes, lot, exposure, current showings, the things an AVM cannot see.</p>

          <div style={{ background: '#F5F7FB', padding: 32, borderTop: '4px solid #39B2F8' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 14 }}>Your property</div>
            <input value={addr} onChange={e => setAddr(e.target.value)} placeholder="Start typing your address, e.g. 204 Michigan Ave, London ON" style={{ width: '100%', padding: '16px 18px', fontSize: 15, fontFamily: 'inherit', border: '1px solid #D2DAE8', borderRadius: 2, outline: 'none', color: '#1B2562', background: '#fff' }} />
            <div style={{ marginTop: 10, fontSize: 11.5, color: '#6B7A99', fontWeight: 300 }}>Address autocomplete uses Canada Post AddressComplete · suggestions are deduplicated against MPAC roll numbers.</div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginTop: 24 }}>
              {[
                ['beds', 'Beds', ['1','2','3','4','5','6+']],
                ['baths', 'Baths', ['1','2','3','4','5+']],
                ['sqft', 'Approx sqft', null],
                ['year', 'Year built', null],
              ].map(([k, l, opts]) => (
                <div key={k}>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 6 }}>{l}</div>
                  {opts ? (
                    <select value={details[k]} onChange={e => setDetails({ ...details, [k]: e.target.value })} style={{ width: '100%', padding: '12px 14px', fontSize: 14, fontFamily: 'inherit', border: '1px solid #D2DAE8', borderRadius: 2, outline: 'none', color: '#1B2562', background: '#fff' }}>
                      {opts.map(o => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input value={details[k]} onChange={e => setDetails({ ...details, [k]: e.target.value })} style={{ width: '100%', padding: '12px 14px', fontSize: 14, fontFamily: 'inherit', border: '1px solid #D2DAE8', borderRadius: 2, outline: 'none', color: '#1B2562', background: '#fff' }} />
                  )}
                </div>
              ))}
            </div>

            <button disabled={addr.trim().length < 5} onClick={() => setStep('register')} style={{ marginTop: 28, padding: '14px 26px', background: addr.trim().length < 5 ? '#B4C0D4' : '#1B2562', color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: addr.trim().length < 5 ? 'not-allowed' : 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>Continue →</button>
          </div>

          <div style={{ marginTop: 24, fontSize: 11.5, color: '#6B7A99', fontWeight: 300, lineHeight: 1.6 }}>Free, no obligation. Confidential, we don't share your address with third parties. A PRIME REALTOR® will reach out within one business day; you decide whether to schedule the walkthrough.</div>
        </section>
      )}

      {step === 'register' && (
        <section style={{ padding: '48px 48px 96px', maxWidth: 720, margin: '0 auto' }}>
          <div style={{ background: '#fff', borderTop: '4px solid #39B2F8', boxShadow: '0 8px 24px rgba(27,37,98,0.10)' }}>
            <div style={{ padding: '36px 40px 24px', borderBottom: '1px solid #E8EDF5' }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>Step 2 of 3 · Confirm</div>
              <h2 style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em', color: '#1B2562', margin: '12px 0 8px' }}>Where do we send the confirmation?</h2>
              <p style={{ fontSize: 14, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.6, margin: 0, maxWidth: '60ch' }}>One email. Free, no obligation. Confirms the walkthrough request and opens the full MLS®, sold prices, days-on-market and price history on every active listing.</p>
            </div>
            <div style={{ padding: '32px 40px' }}>
              <Field label="Full name" required><input value={reg.name} onChange={e => updReg('name', e.target.value)} style={inputStyle} placeholder="Jane Smith" /></Field>
              <Field label="Email" required help="We'll send the confirmation and a verification link to this address."><input value={reg.email} onChange={e => updReg('email', e.target.value)} type="email" style={inputStyle} placeholder="jane@example.com" /></Field>
              <Field label="Phone (optional)" help="Only if you'd like your agent to call. We never cold-call."><input value={reg.phone} onChange={e => updReg('phone', e.target.value)} style={inputStyle} placeholder="519 555 0118" /></Field>

              {/* Full TRREB VOW Terms of Use — bona fide attestation,
                 non-commercial use, no scraping, TRREB copyright, TRREB
                 monitoring authorization. Verbatim alignment with PropTx
                 Best Practices Appendix B (paragraph 7(c)). */}
              <div style={{ marginTop: 18, padding: '18px 20px', background: '#F5F7FB', borderLeft: '3px solid #39B2F8' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 10 }}>TRREB VOW Terms of Use</div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(window.VOW_TOS_BULLETS || [
                    'I have a bona fide interest in the purchase, sale or lease of real property of the type being offered through this website.',
                    'I will use the data only for personal, non-commercial use, and not to compile, redistribute, or republish in any form.',
                    "I acknowledge TRREB's ownership of and the validity of TRREB's copyright in the MLS® database.",
                    'I will not use this site to display, scrape, or transmit any data to a third party, automated agent, or competing service.',
                    'I understand my registration may be terminated and access revoked for any breach of these Terms of Use.',
                  ]).map((b, i) => (
                    <li key={i} style={{ fontSize: 12.5, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.55 }}>{b}</li>
                  ))}
                </ul>
              </div>

              <label style={{ display: 'flex', gap: 12, marginTop: 18, cursor: 'pointer', alignItems: 'flex-start' }}>
                <input type="checkbox" checked={reg.tos} onChange={e => updReg('tos', e.target.checked)} style={{ marginTop: 4, width: 18, height: 18, accentColor: '#1B2562' }} />
                <span style={{ fontSize: 13, fontWeight: 400, color: '#1B2562', lineHeight: 1.5 }}>
                  I have read and agree to the TRREB VOW Terms of Use above, and authorize TRREB and its representatives to access this website to verify compliance. <span style={{ color: '#E8553B' }}>(Required)</span>
                </span>
              </label>

              <div style={{ display: 'flex', gap: 14, marginTop: 32, alignItems: 'center' }}>
                <button onClick={() => setStep('address')} style={{ padding: '14px 22px', background: 'transparent', color: '#3F4A6B', border: '1px solid #D2DAE8', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', borderRadius: 4 }}>← Back</button>
                <button disabled={!valid} onClick={() => {
                  // Persist as VOW session so MLS Search is also unlocked.
                  try { localStorage.setItem('prime_vow_session', JSON.stringify({ name: reg.name, email: reg.email, verified: true, registeredAt: Date.now(), via: 'valuation' })); } catch (e) {}
                  // Persist the valuation request for the broker CRM stand-in.
                  try {
                    const key = 'prime_inquiries';
                    const prev = JSON.parse(localStorage.getItem(key) || '[]');
                    prev.unshift({
                      ts: Date.now(),
                      kind: 'valuation',
                      subject: 'Valuation request',
                      addr,
                      details,
                      email: reg.email,
                      name: reg.name,
                      phone: reg.phone,
                      agent: matchedAgent && matchedAgent.id,
                    });
                    localStorage.setItem(key, JSON.stringify(prev.slice(0, 50)));
                  } catch (e) {}
                  setStep('result');
                }} style={{ padding: '14px 28px', background: valid ? '#1B2562' : '#B4C0D4', color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: valid ? 'pointer' : 'not-allowed', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>Submit request →</button>
                <div style={{ flex: 1 }}></div>
                <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', color: '#6B7A99', textTransform: 'uppercase' }}>Step 2 of 3</span>
              </div>
              <div style={{ marginTop: 16, padding: '12px 14px', background: '#F5F7FB', borderLeft: '3px solid #39B2F8', fontSize: 11.5, color: '#3F4A6B', fontWeight: 300, lineHeight: 1.6 }}>
                <strong style={{ color: '#1B2562', fontWeight: 700 }}>Confidential.</strong> Your address and contact info are stored only in PRIME's CRM. Never shared with third parties. You can request deletion at any time from <a style={{ color: '#1780C8', cursor: 'pointer' }} onClick={() => go('vow')}>My Account</a>.
              </div>
            </div>
          </div>
        </section>
      )}

      {step === 'result' && (
        <section style={{ padding: '48px 48px 96px', background: '#fff' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 48 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>Request received · {addr}</div>
              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', fontWeight: 700, letterSpacing: '-0.02em', color: '#1B2562', margin: '14px 0 14px', lineHeight: 1.05 }}>{matchedAgent ? matchedAgent.name.split(' ')[0] + ' will reach out within one business day.' : 'A PRIME REALTOR® will reach out within one business day.'}</h1>
              <div style={{ width: 60, height: 3, background: '#39B2F8', marginBottom: 28 }}></div>

              <p style={{ fontSize: 16, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.65, maxWidth: '58ch', margin: '0 0 28px' }}>The valuation is property-walked, not algorithm-only. {matchedAgent ? matchedAgent.name.split(' ')[0] : 'Your PRIME REALTOR®'} will pull the recent comparables for your block, set up a 30-minute walkthrough, and write the read by hand. Finishes, lot, exposure, current showings — the things a number on a screen can't see.</p>

              <div style={{ background: '#F5F7FB', padding: '24px 28px', marginBottom: 28, borderLeft: '3px solid #39B2F8' }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 16 }}>What happens next</div>
                <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {[
                    ['1', `${matchedAgent ? matchedAgent.name.split(' ')[0] : 'Your agent'} emails you within one business day to confirm the request and propose a window for the walkthrough.`],
                    ['2', '30-minute walkthrough at the property. Comparables, finishes, lot, exposure, current showings.'],
                    ['3', 'Written valuation in your inbox within 48 hours of the walkthrough. PDF, signed, with sourced comparables.'],
                    ['4', 'No commitment, no listing pressure. You decide what to do with the read.'],
                  ].map(([n, t]) => (
                    <li key={n} style={{ display: 'grid', gridTemplateColumns: '30px 1fr', gap: 14, alignItems: 'flex-start' }}>
                      <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#1B2562', color: '#fff', fontWeight: 700, fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>
                      <span style={{ fontSize: 13.5, color: '#1B2562', fontWeight: 400, lineHeight: 1.55 }}>{t}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div style={{ marginTop: 16, fontSize: 12, fontWeight: 300, color: '#6B7A99', lineHeight: 1.6, maxWidth: '60ch' }}>PRIME does not publish algorithmic valuations on the public site. Every valuation is property-walked by a licensed REALTOR®. Information deemed reliable but not guaranteed accurate by the Toronto Regional Real Estate Board.</div>
            </div>

            <aside>
              {matchedAgent && (() => {
                const photo = window.agentPhoto ? window.agentPhoto(matchedAgent.id) : null;
                return (
                  <div style={{ background: '#1B2562', color: '#fff', borderTop: '4px solid #39B2F8' }}>
                    {photo ? (
                      <img src={photo} alt={matchedAgent.name} style={{ width: '100%', aspectRatio: '4/5', objectFit: 'cover', display: 'block' }} />
                    ) : (
                      <div style={{ width: '100%', aspectRatio: '4/5', background: window.agentBg ? window.agentBg(matchedAgent.id) : '#10173F', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 96, fontWeight: 700, color: 'rgba(255,255,255,0.92)', letterSpacing: '-0.03em' }}>{window.agentInitials ? window.agentInitials(matchedAgent.name) : 'PR'}</div>
                    )}
                    <div style={{ padding: '24px 26px 26px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 10 }}>Your PRIME agent</div>
                      <h3 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.01em', margin: '0 0 6px', lineHeight: 1.2, color: '#fff' }}>{matchedAgent.name}</h3>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', fontWeight: 400, marginBottom: 18 }}>{matchedAgent.title}</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, lineHeight: 1.5 }}>
                        <a href={`mailto:${matchedAgent.email}`} style={{ color: '#39B2F8', textDecoration: 'none', fontWeight: 500 }}>{matchedAgent.email}</a>
                        {matchedAgent.phone && <a href={`tel:${matchedAgent.phone.replace(/\s/g, '')}`} style={{ color: '#39B2F8', textDecoration: 'none', fontWeight: 500, letterSpacing: '0.04em' }}>{matchedAgent.phone}</a>}
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div style={{ marginTop: 20, padding: '20px 22px', background: '#F5F7FB', borderLeft: '3px solid #39B2F8' }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 8 }}>Also unlocked</div>
                <p style={{ fontSize: 13, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.6, margin: '0 0 14px' }}>Your account also opens the full MLS® — sold prices, days-on-market, and price history on every active listing.</p>
                <a onClick={() => go('vow')} style={{ fontSize: 12, fontWeight: 700, color: '#1780C8', cursor: 'pointer', letterSpacing: '0.04em' }}>Open MLS Search →</a>
              </div>

              <div style={{ marginTop: 16, fontSize: 11, color: '#6B7A99', fontWeight: 300, lineHeight: 1.6 }}>Submitted: <strong style={{ color: '#1B2562', fontWeight: 700 }}>{addr}</strong> · {details.beds} bed · {details.baths} bath · {details.sqft} sqft · built {details.year}</div>
            </aside>
          </div>
        </section>
      )}

      <ProtoFooter go={go} />
    </div>
  );
}

window.ValuationPage = ValuationPage;
