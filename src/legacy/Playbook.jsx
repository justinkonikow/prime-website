// ============================================================
// Buyer playbook. Valery audit Q4, item 3.
// FORM-first, never AI-voiced. The questionnaire generates a brief
// that a NAMED PRIME broker reviews and signs before it ships to
// the buyer's inbox. Valery sends an AI agent on a phone call.
// We send a human who has read your answers.
// ============================================================

function PlaybookPage({ go }) {
  const [step, setStep] = React.useState(0);
  const [answers, setAnswers] = React.useState({
    intent: '',
    area: [],
    budget: '',
    timeline: '',
    musts: [],
    style: [],
    email: '',
    name: '',
    delivery: 'email_review', // email_review | call_first
  });
  const upd = (k, v) => setAnswers(a => ({ ...a, [k]: v }));
  const toggle = (k, v) => setAnswers(a => ({ ...a, [k]: a[k].includes(v) ? a[k].filter(x => x !== v) : [...a[k], v] }));

  // Steps. Five short ones, never more than five questions per screen.
  const steps = [
    { k: 'intent',   t: 'First time, move-up, downsize, or investor?', kind: 'radio', opts: ['First home', 'Move-up family', 'Downsize', 'Investor', 'Cottage / second home'] },
    { k: 'area',     t: 'Where are you looking?', kind: 'check',       opts: ['London · Old South', 'London · Old North', 'London · Wortley', 'London · Byron', 'London · Masonville', 'Grand Bend', 'Lucan', 'Exeter', 'Ilderton', 'Ailsa Craig', 'Anywhere in SWO'] },
    { k: 'budget',   t: 'Working budget.', kind: 'radio',              opts: ['Under $500K', '$500K – $750K', '$750K – $1M', '$1M – $1.5M', '$1.5M – $2.5M', 'Above $2.5M'] },
    { k: 'timeline', t: 'When do you want to be in?', kind: 'radio',   opts: ['Inside 60 days', 'This summer', 'This fall', 'No firm date, watching the market'] },
    { k: 'musts',    t: 'What is actually a must, not a wish?', kind: 'check', opts: ['Four+ bedrooms', 'Walkable neighbourhood', 'Detached, no condo', 'Mature lot, large yard', 'Heritage / pre-1950', 'New build, low maintenance', 'Top-rated school zone', 'Income suite legal', 'Garage, 2+ cars', 'Lake or river access'] },
    { k: 'contact',  t: 'Where should the broker send it?', kind: 'contact' },
  ];

  const at = steps[step];
  const broker = ALL_AGENTS[0];

  const ready = (() => {
    if (!at) return false;
    if (at.kind === 'radio')   return !!answers[at.k];
    if (at.kind === 'check')   return answers[at.k] && answers[at.k].length > 0;
    if (at.kind === 'contact') return /\S+@\S+\.\S+/.test(answers.email) && answers.name.trim().length > 1;
    return false;
  })();

  const next = () => { if (ready) setStep(s => Math.min(s + 1, steps.length)); };
  const back = () => setStep(s => Math.max(0, s - 1));

  const done = step >= steps.length;

  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      <div style={{ background: '#10173F', color: 'rgba(255,255,255,0.7)', padding: '8px 48px', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between' }}>
        <span>The Buyer Playbook · PRIME</span>
        <span style={{ color: '#39B2F8' }}>{done ? 'Sent to a broker' : `Step ${step + 1} of ${steps.length} · 2 minutes`}</span>
      </div>
      <ProtoNav route="playbook" go={go} />

      {/* Header strip */}
      <section style={{ padding: '56px 48px 24px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>The PRIME Buyer Playbook · Free · No AI</div>
        <h1 style={{ fontSize: 'clamp(2.4rem, 5vw, 4.2rem)', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.0, color: '#1B2562', margin: '0 0 16px', maxWidth: '20ch', textWrap: 'balance' }}>{done ? `${broker.name.split(' ')[0]} is reading your answers right now.` : 'Six short questions. A broker writes you a playbook.'}</h1>
        <div style={{ width: 80, height: 3, background: '#39B2F8', marginBottom: 22 }}></div>
        <p style={{ fontSize: 16.5, fontWeight: 300, color: '#3F4A6B', maxWidth: '60ch', lineHeight: 1.6, margin: 0 }}>{done ? 'No AI voice on the phone. No outbound robocall. The playbook lands in your inbox once a named broker has read your answers and signed it. Usually inside one business day.' : 'A named PRIME broker reviews every answer, drafts a short buyer playbook for your specific situation, and signs it before it goes out. No AI agent calls you. No script. No phone tag.'}</p>
      </section>

      {!done && (
        <>
          {/* Progress dots */}
          <section style={{ padding: '0 48px', maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '14px 0 24px', borderBottom: '1px solid #E8EDF5' }}>
              {steps.map((s, i) => (
                <div key={s.k} onClick={() => i < step && setStep(i)} style={{ flex: 1, height: 4, background: i < step ? '#39B2F8' : (i === step ? '#1B2562' : '#E8EDF5'), cursor: i < step ? 'pointer' : 'default', transition: 'background 200ms' }}></div>
              ))}
            </div>
          </section>

          {/* Question */}
          <section style={{ padding: '40px 48px 32px', maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Question {step + 1} of {steps.length}{at.kind === 'check' ? ' · pick any' : ''}</div>
            <h2 style={{ fontSize: 'clamp(1.8rem, 3.4vw, 2.6rem)', fontWeight: 700, letterSpacing: '-0.018em', color: '#1B2562', margin: '0 0 28px', lineHeight: 1.1, maxWidth: '22ch' }}>{at.t}</h2>

            {at.kind === 'radio' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, maxWidth: 900 }}>
                {at.opts.map(o => {
                  const on = answers[at.k] === o;
                  return (
                    <button key={o} onClick={() => upd(at.k, o)} style={{ padding: '18px 20px', textAlign: 'left', background: on ? '#1B2562' : '#fff', color: on ? '#fff' : '#1B2562', border: on ? '1px solid #1B2562' : '1px solid #E8EDF5', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '-0.005em', borderRadius: 2, transition: 'all 200ms', display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ width: 18, height: 18, borderRadius: '50%', border: on ? '5px solid #39B2F8' : '1.5px solid #B4C0D4', background: on ? '#fff' : 'transparent', flex: '0 0 18px' }}></span>
                      {o}
                    </button>
                  );
                })}
              </div>
            )}

            {at.kind === 'check' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, maxWidth: 900 }}>
                {at.opts.map(o => {
                  const on = answers[at.k].includes(o);
                  return (
                    <button key={o} onClick={() => toggle(at.k, o)} style={{ padding: '14px 16px', textAlign: 'left', background: on ? 'rgba(57,178,248,0.08)' : '#fff', color: '#1B2562', border: on ? '1px solid #39B2F8' : '1px solid #E8EDF5', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '-0.005em', borderRadius: 2, display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ width: 16, height: 16, border: on ? '1.5px solid #39B2F8' : '1.5px solid #B4C0D4', background: on ? '#39B2F8' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 16px' }}>{on && <span style={{ color: '#1B2562', fontSize: 11, fontWeight: 700 }}>✓</span>}</span>
                      {o}
                    </button>
                  );
                })}
              </div>
            )}

            {at.kind === 'contact' && (
              <div style={{ maxWidth: 720, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#6B7A99', marginBottom: 6 }}>Your name</div>
                  <input value={answers.name} onChange={e => upd('name', e.target.value)} placeholder="Jane Smith" style={{ width: '100%', padding: '14px 16px', fontSize: 15, fontFamily: 'inherit', border: '1px solid #E8EDF5', outline: 'none', color: '#1B2562' }} />
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#6B7A99', marginBottom: 6 }}>Email</div>
                  <input value={answers.email} onChange={e => upd('email', e.target.value)} placeholder="jane@example.com" type="email" style={{ width: '100%', padding: '14px 16px', fontSize: 15, fontFamily: 'inherit', border: '1px solid #E8EDF5', outline: 'none', color: '#1B2562' }} />
                </div>
                <div style={{ marginTop: 6 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#6B7A99', marginBottom: 10 }}>How would you like to hear back?</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {[
                      { v: 'email_review', l: 'Send the playbook first. I will reach out if I want to talk.', sub: 'Default. No phone call unless you ask.' },
                      { v: 'call_first',   l: 'Have the broker call me first, before sending it.', sub: 'A real human voice, not an AI agent. {broker} will reach out.' },
                    ].map(opt => {
                      const on = answers.delivery === opt.v;
                      return (
                        <button key={opt.v} onClick={() => upd('delivery', opt.v)} style={{ padding: '16px 18px', textAlign: 'left', background: on ? '#1B2562' : '#fff', color: on ? '#fff' : '#1B2562', border: on ? '1px solid #1B2562' : '1px solid #E8EDF5', cursor: 'pointer', fontFamily: 'inherit', borderRadius: 2, display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <span style={{ fontSize: 14, fontWeight: 600 }}>{opt.l}</span>
                          <span style={{ fontSize: 11.5, fontWeight: 400, color: on ? 'rgba(255,255,255,0.7)' : '#6B7A99' }}>{opt.sub.replace('{broker}', broker.name.split(' ')[0])}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid #E8EDF5', display: 'flex', alignItems: 'center', gap: 14 }}>
              <button onClick={back} disabled={step === 0} style={{ padding: '14px 22px', background: 'transparent', color: step === 0 ? '#B4C0D4' : '#3F4A6B', border: 'none', fontSize: 13, fontWeight: 500, cursor: step === 0 ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>← Back</button>
              <button onClick={next} disabled={!ready} style={{ padding: '14px 32px', background: ready ? '#1B2562' : '#B4C0D4', color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: ready ? 'pointer' : 'not-allowed', fontFamily: 'inherit', letterSpacing: '0.04em', textTransform: 'uppercase', borderRadius: 2 }}>{step === steps.length - 1 ? 'Send to a broker →' : 'Next →'}</button>
              <div style={{ flex: 1 }}></div>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', color: '#6B7A99', textTransform: 'uppercase' }}>Two minutes total · zero AI</span>
            </div>
          </section>
        </>
      )}

      {done && (
        <section style={{ padding: '24px 48px 96px', maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 48, marginTop: 16 }}>
            {/* Broker card */}
            <div>
              <div style={{ border: '1px solid #E8EDF5', background: '#fff' }}>
                <img src={agentPhoto(broker.id)} alt={broker.name} style={{ width: '100%', aspectRatio: '4/5', objectFit: 'cover', display: 'block' }} />
                <div style={{ padding: '20px 22px 22px' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>Your broker</div>
                  <h3 style={{ fontSize: 22, fontWeight: 700, color: '#1B2562', margin: '0 0 6px', letterSpacing: '-0.01em' }}>{broker.name}</h3>
                  <div style={{ fontSize: 13, color: '#6B7A99', fontWeight: 400, lineHeight: 1.5, marginBottom: 14 }}>Lead broker on {answers.area[0] || 'your search area'}. Will read your answers, draft the playbook, sign it, and send it inside one business day.</div>
                  <div style={{ fontSize: 12, color: '#1780C8', fontWeight: 600, letterSpacing: '0.04em', display: 'flex', gap: 14, flexWrap: 'wrap' }}><a href="mailto:justin@primebrokerage.ca" style={{ color: '#1780C8', textDecoration: 'none' }}>justin@primebrokerage.ca</a><span style={{ color: '#B4C0D4' }}>·</span><a href="tel:+15194739992" style={{ color: '#1780C8', textDecoration: 'none' }}>519 473 9992</a></div>
                </div>
              </div>
            </div>

            {/* Summary */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>What we received</div>
              <h2 style={{ fontSize: 28, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.012em', margin: '0 0 22px' }}>Here is what {broker.name.split(' ')[0]} is working from.</h2>
              <dl style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '14px 24px', fontSize: 14, padding: '20px 0', borderTop: '1px solid #E8EDF5', borderBottom: '1px solid #E8EDF5' }}>
                {[
                  ['Buyer profile', answers.intent],
                  ['Looking in', answers.area.join(', ')],
                  ['Budget', answers.budget],
                  ['Timeline', answers.timeline],
                  ['Must, not wish', answers.musts.join(', ') || 'No filters set, open to anything'],
                  ['Reply to', `${answers.name} · ${answers.email}`],
                  ['First contact', answers.delivery === 'call_first' ? `${broker.name.split(' ')[0]} will call you first` : 'Playbook in your inbox, no call unless you ask'],
                ].map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6B7A99', paddingTop: 2 }}>{k}</dt>
                    <dd style={{ fontSize: 14, color: '#1B2562', fontWeight: 500, lineHeight: 1.5 }}>{v}</dd>
                  </React.Fragment>
                ))}
              </dl>

              <div style={{ marginTop: 28, padding: '22px 24px', background: '#F5F7FB', borderLeft: '3px solid #39B2F8' }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#1780C8', marginBottom: 8 }}>Process · the next 24 hours</div>
                <ol style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, margin: 0 }}>
                  <li style={{ fontSize: 13.5, color: '#1B2562', lineHeight: 1.55 }}>{broker.name.split(' ')[0]} reads your answers inside two business hours.</li>
                  <li style={{ fontSize: 13.5, color: '#1B2562', lineHeight: 1.55 }}>Pulls 8-12 listings inside your filters from the live MLS feed.</li>
                  <li style={{ fontSize: 13.5, color: '#1B2562', lineHeight: 1.55 }}>Writes a 1 page playbook: blocks to watch, blocks to skip, what the comp set says about your number.</li>
                  <li style={{ fontSize: 13.5, color: '#1B2562', lineHeight: 1.55 }}>Signs it. Sends it. Does not auto-send anything.</li>
                </ol>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
                <button onClick={() => go('listings')} style={{ padding: '14px 22px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.04em', borderRadius: 2 }}>Browse listings while you wait →</button>
                <button onClick={() => { setStep(0); setAnswers({ intent: '', area: [], budget: '', timeline: '', musts: [], style: [], email: '', name: '', delivery: 'email_review' }); }} style={{ padding: '14px 22px', background: 'transparent', color: '#3F4A6B', border: '1px solid #E8EDF5', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', borderRadius: 2 }}>Edit answers</button>
              </div>
            </div>
          </div>
        </section>
      )}

      {!done && (
        /* Anti-AI assurance band, only visible during the flow */
        <section style={{ background: '#1B2562', color: '#fff', padding: '48px 48px', marginTop: 24 }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 36 }}>
            {[
              { l: 'Never', t: 'An AI voice on the phone.', b: 'No outbound robocalls, no synthetic agents. The first voice you hear is a named broker.' },
              { l: 'Always', t: 'A human signs the playbook.', b: 'Every playbook is reviewed and signed by a named PRIME broker before it leaves our office.' },
              { l: 'Sourced', t: 'Every number cites where it came from.', b: 'MLS comp counts, MPAC taxes, SWO Brief rates. Nothing fabricated, nothing predicted without provenance.' },
            ].map(c => (
              <div key={c.l}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>{c.l}</div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em', margin: '0 0 10px', lineHeight: 1.25 }}>{c.t}</h3>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', fontWeight: 300, lineHeight: 1.6, margin: 0 }}>{c.b}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <ProtoFooter go={go} />
    </div>
  );
}

window.PlaybookPage = PlaybookPage;
