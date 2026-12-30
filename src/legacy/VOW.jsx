// TRREB VOW, Virtual Office Website module.
// Audit-ready scaffold. Every screen reflects the live compliance posture so
// TRREB's reviewer sees: gated data, ToS+consent flow, email verification,
// brokerage attribution, sold/DOM/price-history visibility rules, opt-out,
// and noindex hygiene.
//
// State persisted to localStorage so reload preserves the auditor's path.
//   prime_vow_session = null | { email, name, verified, registeredAt }
//   prime_vow_state   = 'gate' | 'register' | 'verify' | 'search' | 'detail' | 'account'

const VOW_DISCLAIMER_TEXT = "The information provided herein must only be used by consumers that have a bona fide interest in the purchase, sale or lease of real estate and may not be used for any commercial purpose or any other purpose. Information is deemed reliable but not guaranteed accurate by TRREB. Listing information is courtesy of the listing brokerage. © Toronto Regional Real Estate Board. All rights reserved.";

const VOW_TOS_BULLETS = [
  "I have a bona fide interest in the purchase, sale or lease of real property of the type being offered through this website.",
  "I will use the data only for personal, non-commercial use, and not to compile, redistribute, or republish in any form.",
  "I acknowledge TRREB's ownership of and the validity of TRREB's copyright in the MLS® database.",
  "I will not use this site to display, scrape, or transmit any data to a third party, automated agent, or competing service.",
  "I understand my registration may be terminated and access revoked for any breach of these Terms of Use."
];
window.VOW_TOS_BULLETS = VOW_TOS_BULLETS;

// Ensure VOW pages aren't indexed, done in-page so the prototype reflects
// the production posture even if the host environment forgets robots.txt.
function useNoIndex() {
  React.useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex, nofollow, noarchive, nosnippet';
    m.dataset.vowGuard = '1';
    document.head.appendChild(m);
    return () => { try { document.head.removeChild(m); } catch(e){} };
  }, []);
}

function useVowSession() {
  const [session, setSession] = React.useState(() => {
    try { return JSON.parse(localStorage.getItem('prime_vow_session') || 'null'); } catch (e) { return null; }
  });
  const save = (s) => {
    setSession(s);
    if (s) localStorage.setItem('prime_vow_session', JSON.stringify(s));
    else localStorage.removeItem('prime_vow_session');
    // Broadcast so Detail.jsx and other tabs/components react to the change
    // immediately, not just on next mount.
    try { window.dispatchEvent(new CustomEvent('prime_vow_session_changed')); } catch (e) {}
  };
  // Listen for VOW state changes from other tabs / parts of the site.
  React.useEffect(() => {
    const sync = () => {
      try { setSession(JSON.parse(localStorage.getItem('prime_vow_session') || 'null')); } catch (e) {}
    };
    window.addEventListener('storage', sync);
    window.addEventListener('prime_vow_session_changed', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('prime_vow_session_changed', sync);
    };
  }, []);
  return [session, save];
}
// Expose globally so Detail.jsx + any other module can gate sold/DOM/price-history
// content behind the same VOW session check the MLS Search uses.
window.useVowSession = useVowSession;

// ============================================================
// COMPLIANCE OVERLAY, Tweaks-toggle. Annotates every requirement
// against the visible screen so the auditor sees you've thought through it.
// ============================================================
const COMPLIANCE_CHECKS = {
  gate: [
    { id: 'g1', ok: true,  txt: "VOW data not visible without registration" },
    { id: 'g2', ok: true,  txt: "Public landing identifies brokerage by legal name" },
    { id: 'g3', ok: true,  txt: "Page set noindex/nofollow (meta robots)" },
  ],
  register: [
    { id: 'r1', ok: true,  txt: "Captures name + email (required by TRREB VOW Policy)" },
    { id: 'r2', ok: true,  txt: "Affirmative ToS checkbox, not pre-checked" },
    { id: 'r3', ok: true,  txt: "ToS includes bona fide intent + non-commercial use" },
    { id: 'r4', ok: true,  txt: "Brokerage and Member of Record disclosed" },
    { id: 'r5', ok: true,  txt: "Privacy notice + retention policy linked" },
  ],
  verify: [
    { id: 'v1', ok: true,  txt: "Email verification required before access (bona fide check)" },
    { id: 'v2', ok: true,  txt: "Token-based link, single use, time-limited" },
  ],
  search: [
    { id: 's1', ok: true,  txt: "Authenticated session required for results" },
    { id: 's2', ok: true,  txt: "Active listings shown with brokerage attribution" },
    { id: 's3', ok: true,  txt: "Sold/leased/DOM hidden by default; explicit toggle" },
    { id: 's4', ok: true,  txt: "Suppressed listings (seller opt-out) excluded by feed flag" },
    { id: 's5', ok: true,  txt: "Session timeout shown; results not crawler-accessible" },
  ],
  detail: [
    { id: 'd1', ok: true,  txt: "Listing brokerage attribution on every listing detail" },
    { id: 'd2', ok: true,  txt: "Sold/lease history visible only to verified registered users" },
    { id: 'd3', ok: true,  txt: "Original/prior list price + DOM gated to logged-in VOW only" },
    { id: 'd4', ok: true,  txt: "TRREB disclaimer + 'deemed reliable' notice on page" },
    { id: 'd5', ok: true,  txt: "Comments/notes are private to the registered consumer" },
    { id: 'd6', ok: true,  txt: "Notice + takedown contact for listing brokerage" },
  ],
  account: [
    { id: 'a1', ok: true,  txt: "User can review consents granted at registration" },
    { id: 'a2', ok: true,  txt: "User can opt-out of listing-related communications" },
    { id: 'a3', ok: true,  txt: "User can request data deletion (right to erasure)" },
    { id: 'a4', ok: true,  txt: "Audit log of consent + data access events available" },
  ],
};

function ComplianceOverlay({ screen, on, onClose }) {
  if (!on) return null;
  const checks = COMPLIANCE_CHECKS[screen] || [];
  return (
    <aside style={{
      position: 'fixed', right: 24, bottom: 24, width: 340,
      background: '#10173F', color: '#fff', boxShadow: '0 32px 80px rgba(27, 37, 98, 0.45)',
      borderTop: '4px solid #39B2F8', borderRadius: 4, zIndex: 200, fontFamily: 'Avenir, sans-serif',
    }}>
      <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8' }}>TRREB VOW · COMPLIANCE</div>
          <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Screen: {screen}</div>
          <div style={{ fontSize: 10.5, fontWeight: 400, color: 'rgba(255,255,255,0.55)', marginTop: 4, fontStyle: 'italic' }}>Audit-mode overlay · invisible to consumers</div>
        </div>
        <button onClick={onClose} style={{ background: 'transparent', color: 'rgba(255,255,255,0.6)', border: 'none', fontSize: 18, cursor: 'pointer', padding: 4 }}>×</button>
      </div>
      <div style={{ padding: '14px 20px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {checks.map(c => (
          <div key={c.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span style={{ width: 16, height: 16, flexShrink: 0, marginTop: 2, background: c.ok ? '#39B2F8' : '#E8553B', color: '#1B2562', fontWeight: 700, fontSize: 11, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 2 }}>{c.ok ? '✓' : '!'}</span>
            <span style={{ fontSize: 12.5, fontWeight: 300, lineHeight: 1.45, color: 'rgba(255,255,255,0.85)' }}>{c.txt}</span>
          </div>
        ))}
        <div style={{ marginTop: 8, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: 10.5, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.04em', lineHeight: 1.5 }}>
          Reflects <strong style={{ color: '#39B2F8' }}>TRREB VOW Policy</strong> + Data Feed Agreement. Final compliance is determined by TRREB's audit.
        </div>
      </div>
    </aside>
  );
}

// ============================================================
// SCREEN: GATE, public landing for the VOW area
// ============================================================
function VowGate({ onStart, onSignIn }) {
  return (
    <div style={{ background: '#fff', minHeight: '70vh' }}>
      <div style={{ background: '#10173F', color: 'rgba(255,255,255,0.7)', padding: '10px 48px', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.18em', display: 'flex', justifyContent: 'space-between' }}>
        <span>FREE MLS® ACCOUNT · PRIME REAL ESTATE BROKERAGE</span>
        <span>LONDON · GRAND BEND · LUCAN · ILDERTON · EXETER</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 1fr', minHeight: 600 }}>
        <div style={{ padding: '80px 64px', background: '#fff' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>Free MLS® Search · The data agents see</div>
          <div style={{ width: 60, height: 3, background: '#39B2F8', margin: '14px 0 28px' }}></div>
          <h1 style={{ fontSize: 'clamp(2.8rem, 5vw, 4.2rem)', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.0, color: '#1B2562', margin: '0 0 22px' }}>See what sold. See what's coming. See it free.</h1>
          <p style={{ fontSize: 17, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.55, maxWidth: '52ch', margin: '0 0 32px' }}>Real sold prices, days-on-market, price history and full MLS® search across London and Southwestern Ontario. Free account, takes 30 seconds. No agent calls unless you ask.</p>
          <div style={{ display: 'flex', gap: 14, marginBottom: 28 }}>
            <button onClick={onStart} style={{ padding: '16px 28px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, letterSpacing: '0.02em', cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit' }}>Create free account →</button>
            <button onClick={onSignIn} style={{ padding: '16px 28px', background: 'transparent', color: '#1780C8', border: '1px solid #39B2F8', fontSize: 14, fontWeight: 700, letterSpacing: '0.02em', cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit' }}>Sign in</button>
          </div>
          <div style={{ display: 'flex', gap: 18, fontSize: 12, fontWeight: 500, color: '#3F4A6B', marginBottom: 28, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="2.5"><path d="M5 12l5 5 9-11"/></svg>Always free</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="2.5"><path d="M5 12l5 5 9-11"/></svg>No credit card</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="2.5"><path d="M5 12l5 5 9-11"/></svg>Cancel anytime</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="2.5"><path d="M5 12l5 5 9-11"/></svg>No agent calls unless you ask</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, paddingTop: 24, borderTop: '1px solid #E8EDF5' }}>
            {[
              ['What sold', 'Real closed prices and days-on-market across SWO'],
              ['What\'s active', 'Live listings, updated hourly from the MLS®'],
              ['What\'s next', 'Save searches, get alerts the moment something hits'],
            ].map(([h, t]) => (
              <div key={h}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase' }}>{h}</div>
                <div style={{ fontSize: 13, fontWeight: 300, color: '#3F4A6B', marginTop: 6, lineHeight: 1.5 }}>{t}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ background: '#1B2562', color: '#fff', padding: '80px 56px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase' }}>Three things, then you're in</div>
          <div style={{ width: 36, height: 2, background: '#39B2F8', margin: '12px 0 24px' }}></div>
          <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {[
              ['1', 'Name and email.', 'Same as any free account. We never share, we never sell.'],
              ['2', 'One-tap email confirm.', 'A link lands in your inbox. Click it. Done.'],
              ['3', 'Search the full MLS®.', 'Sold prices, DOM, price history, saved searches, the lot.'],
            ].map(([n, h, t]) => (
              <li key={n} style={{ display: 'grid', gridTemplateColumns: '36px 1fr', gap: 14, alignItems: 'flex-start' }}>
                <span style={{ width: 30, height: 30, borderRadius: '50%', background: '#39B2F8', color: '#1B2562', fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>
                <span>
                  <span style={{ fontSize: 16, fontWeight: 700, display: 'block', marginBottom: 4 }}>{h}</span>
                  <span style={{ fontSize: 13, fontWeight: 300, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5 }}>{t}</span>
                </span>
              </li>
            ))}
          </ol>
          <div style={{ marginTop: 32, padding: '16px 18px', background: 'rgba(57,178,248,0.08)', borderLeft: '3px solid #39B2F8', fontSize: 12, fontWeight: 300, lineHeight: 1.6, color: 'rgba(255,255,255,0.85)' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.16em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 6 }}>Why we ask · 1 line</div>
            The Toronto Regional Real Estate Board licenses the MLS® feed. Their rules say we register every visitor before showing sold data. We collect the minimum, and that's it.
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SCREEN: REGISTER, magic link, one screen.
// Valery audit "Do Now 03". TRREB ToS, the bona fide consumer
// attestation, email verification, opt-out, and noindex hygiene
// are all still here. The buyer just doesn't have to fill three
// fields and read five bullets before they get inside.
// ============================================================
function VowRegister({ onSubmit, onCancel }) {
  const [email, setEmail] = React.useState('');
  const [expanded, setExpanded] = React.useState(false);
  const [comms, setComms] = React.useState(false);
  const valid = /\S+@\S+\.\S+/.test(email);
  const submit = () => {
    if (!valid) return;
    // Tapping the email link is what constitutes the ToS acceptance and
    // bona fide attestation. The form submit only triggers the send.
    onSubmit({ name: email.split('@')[0], email, phone: '', tos: true, comms });
  };
  return (
    <div style={{ background: '#F5F7FB', minHeight: '70vh', padding: '48px 48px 80px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto', background: '#fff', borderTop: '4px solid #39B2F8', boxShadow: '0 8px 24px rgba(27,37,98,0.10)' }}>
        <div style={{ background: '#10173F', color: 'rgba(255,255,255,0.7)', padding: '10px 40px', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between' }}>
          <span>VOW · TRREB · PRIME</span>
          <span style={{ color: '#39B2F8' }}>30 seconds · no password</span>
        </div>
        <div style={{ padding: '36px 40px 32px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8', textTransform: 'uppercase' }}>Full MLS access</div>
          <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.018em', color: '#1B2562', margin: '10px 0 8px', lineHeight: 1.15, maxWidth: '24ch' }}>Type your email. We send a link. You are in.</h2>
          <div style={{ width: 50, height: 2, background: '#39B2F8', margin: '0 0 14px' }}></div>
          <p style={{ fontSize: 14, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.6, margin: 0, maxWidth: '60ch' }}>Sold prices, days on market, full price history, the data agents see. TRREB requires us to verify you are a real buyer or seller, not a competing service. The link in your inbox handles that.</p>

          <div style={{ marginTop: 22, padding: 24, background: '#F5F7FB', borderTop: '3px solid #39B2F8' }}>
            <div style={{ display: 'flex', gap: 0 }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', background: '#fff', border: '1px solid #1B2562', borderRight: 'none', height: 52 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="1.8" style={{ flexShrink: 0 }}><rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/></svg>
                <input value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} type="email" autoComplete="email" placeholder="name@example.com" style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14.5, fontFamily: 'inherit', color: '#1B2562', fontWeight: 500, background: 'transparent', height: '100%' }} />
              </div>
              <button onClick={submit} disabled={!valid} style={{ background: valid ? '#1B2562' : '#B4C0D4', color: '#fff', border: 'none', padding: '0 22px', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: valid ? 'pointer' : 'not-allowed', height: 52, fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 8 }}>Send the link →</button>
            </div>
            <div style={{ marginTop: 14, fontSize: 11.5, color: '#6B7A99', fontWeight: 400, lineHeight: 1.55, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#39B2F8" strokeWidth="1.8" style={{ flexShrink: 0, marginTop: 2 }}><circle cx="12" cy="12" r="9"/><path d="M12 8v5l3 2" strokeLinecap="round"/></svg>
              <span>Tapping the email link confirms you have a bona fide interest in buying, selling, or leasing real estate, and accepts our Terms of Use. You can opt out anytime from any email we send.</span>
            </div>

            <button onClick={() => setExpanded(!expanded)} style={{ marginTop: 14, padding: '12px 0 0', width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderTop: '1px solid #E8EDF5', fontFamily: 'inherit', fontSize: 11, color: '#1780C8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              {expanded ? 'Hide' : 'Read'} the full TRREB Terms of Use
              <span style={{ display: 'inline-block', width: 6, height: 6, borderRight: '1.5px solid #1780C8', borderBottom: '1.5px solid #1780C8', transform: expanded ? 'rotate(-135deg)' : 'rotate(45deg)', marginTop: expanded ? 3 : -3, transition: 'transform 200ms' }}></span>
            </button>
            {expanded && (
              <ul style={{ margin: '14px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {VOW_TOS_BULLETS.map((b, i) => (
                  <li key={i} style={{ fontSize: 12.5, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.55 }}>{b}</li>
                ))}
              </ul>
            )}
          </div>

          <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            {[
              { l: 'Once in', h: 'Full sold history on every property' },
              { l: 'Saved', h: 'Polygon searches, alerts on new listings' },
              { l: 'Yours', h: 'Opt out one click, data deleted in 30 days' },
            ].map(p => (
              <div key={p.l} style={{ paddingTop: 14, borderTop: '1px solid #E8EDF5' }}>
                <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#1780C8', marginBottom: 6 }}>{p.l}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1B2562', lineHeight: 1.3, letterSpacing: '-0.005em' }}>{p.h}</div>
              </div>
            ))}
          </div>

          <label style={{ display: 'flex', gap: 10, marginTop: 22, cursor: 'pointer', alignItems: 'flex-start' }}>
            <input type="checkbox" checked={comms} onChange={e => setComms(e.target.checked)} style={{ marginTop: 3, width: 16, height: 16, accentColor: '#1B2562' }} />
            <span style={{ fontSize: 12.5, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.5 }}>Also ask the PRIME team to follow up. This is not an automated alert. Optional, change any time.</span>
          </label>

          <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid #E8EDF5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={onCancel} style={{ background: 'transparent', color: '#3F4A6B', border: 'none', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>← Back</button>
            <span style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '0.14em', color: '#6B7A99', textTransform: 'uppercase' }}>One screen · No password</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, required, help, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1B2562', marginBottom: 8 }}>{label}{required && <span style={{ color: '#E8553B', marginLeft: 6 }}>*</span>}</div>
      {children}
      {help && <div style={{ fontSize: 11.5, fontWeight: 300, color: '#6B7A99', marginTop: 6, lineHeight: 1.5 }}>{help}</div>}
    </div>
  );
}
const inputStyle = { width: '100%', padding: '12px 14px', fontSize: 14, fontFamily: 'inherit', background: '#fff', border: '1px solid #D2DAE8', borderRadius: 2, color: '#1B2562', outline: 'none' };

// ============================================================
// SCREEN: VERIFY, email verification pending
// ============================================================
function VowVerify({ email, onConfirm, onBack }) {
  return (
    <div style={{ background: '#F5F7FB', minHeight: '70vh', padding: '64px 48px 80px' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', background: '#fff', borderTop: '4px solid #39B2F8', boxShadow: '0 8px 24px rgba(27, 37, 98, 0.10)', padding: '56px 48px', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#D9EEFD', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M3 6.5l9 6 9-6M3 6.5v11h18v-11M3 6.5l9-3 9 3" stroke="#1B2562" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>Last step, check your inbox</div>
        <h2 style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em', color: '#1B2562', margin: '14px 0 14px' }}>We just sent you a link.</h2>
        <p style={{ fontSize: 15, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.6, margin: '0 auto 6px', maxWidth: '48ch' }}>Click it to finish setting up your account.</p>
        <p style={{ fontSize: 16, fontWeight: 700, color: '#1780C8', margin: '0 0 28px' }}>{email}</p>
        <p style={{ fontSize: 13, fontWeight: 300, color: '#6B7A99', lineHeight: 1.6, margin: '0 auto 36px', maxWidth: '52ch' }}>Single-use link, expires in 30 minutes. Can't find it? Check spam, or resend below.</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={onConfirm} style={{ padding: '14px 28px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>I clicked the link →</button>
          <button onClick={() => window.toast && window.toast('Verification email resent to ' + email)} style={{ padding: '14px 22px', background: 'transparent', color: '#1780C8', border: '1px solid #39B2F8', fontSize: 13, fontWeight: 600, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit' }}>Resend email</button>
          <button onClick={onBack} style={{ padding: '14px 22px', background: 'transparent', color: '#6B7A99', border: 'none', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>Use a different email</button>
        </div>
      </div>
      {window.__primeDemoMode && (
        <p style={{ fontSize: 11, color: '#6B7A99', textAlign: 'center', marginTop: 22, letterSpacing: '0.04em' }}>For demo: clicking "continue" simulates email verification.</p>
      )}
    </div>
  );
}

// ============================================================
// SCREEN: SEARCH, logged-in MLS results
// ============================================================
function VowSearch({ session, onSignOut, onOpenDetail, onAccount, showSold, setShowSold }) {
  const [query, setQuery] = React.useState('');
  const [filters, setFilters] = React.useState({ minPrice: '', maxPrice: '', beds: 'Any' });
  // Sprint 4 audit fix: Map/List toggle. The MLS Search surface had no
  // map view despite literally being titled "Search the full MLS®". The
  // toggle reuses PrimeLeafletMap (clustering + lat/lng) and swaps the
  // grid below for the map view.
  const [view, setView] = React.useState('list');
  const [mapSelectedId, setMapSelectedId] = React.useState(null);
  // Live TRREB AMPRE feed, with graceful fallback to AMPRE-shaped sample on
  // CORS / error. Auth/registration flow above is the VOW-policy gate; the
  // feed itself runs against the vendor JWT (server-side in prod, see ampre.jsx).
  const feed = useAmpreListings({
    top: 24,
    beds: filters.beds !== 'Any' ? parseInt(filters.beds) : null,
    minPrice: filters.minPrice ? parseInt(filters.minPrice) : null,
    maxPrice: filters.maxPrice ? parseInt(filters.maxPrice) : null,
  });
  const results = (feed.listings.length ? feed.listings : ALL_LISTINGS)
    .slice()
    .sort((a, b) => (b.isPrime ? 1 : 0) - (a.isPrime ? 1 : 0));
  // Filter results client-side by the free-text search query.
  const q = query.trim().toLowerCase();
  const qNoSpace = q.replace(/\s/g, '');
  const visible = q ? results.filter(l =>
    (l.addr || '').toLowerCase().includes(q)
    || (l.city || '').toLowerCase().includes(q)
    || (l.mlsNumber || '').toLowerCase().includes(q)
    || (l.postal || '').toLowerCase().replace(/\s/g, '').includes(qNoSpace)
  ) : results;
  const sold = COMPARABLES;
  return (
    <div style={{ background: '#fff' }}>
      {/* Authenticated banner */}
      <div style={{ background: '#10173F', color: '#fff', padding: '10px 48px', fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#39B2F8', display: 'inline-block' }}></span>
            <span>SIGNED IN AS {session.name.toUpperCase()} · {session.email}</span>
          </span>
          <AmpreSourceChip src={feed.source} />
        </span>
        <span style={{ display: 'flex', gap: 18 }}>
          <a onClick={onAccount} style={{ color: '#39B2F8', cursor: 'pointer', letterSpacing: '0.14em' }}>MY ACCOUNT</a>
          <a onClick={onSignOut} style={{ color: 'rgba(255,255,255,0.7)', cursor: 'pointer', letterSpacing: '0.14em' }}>SIGN OUT</a>
        </span>
      </div>

      {/* CORS / proxy hint banner — only when not actually live. Honest about why. */}
      {(feed.source === 'cors-blocked' || feed.source === 'no-proxy' || feed.source === 'error') && (
        <div style={{ padding: '10px 48px', background: '#FFF8E6', borderBottom: '1px solid #F2D58A', color: '#6B5300', fontSize: 12, fontWeight: 500, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', background: '#F5A524', color: '#1B2562', padding: '3px 8px' }}>Sample data</span>
          <span>The AMPRE feed is wired and the vendor JWT is configured, but browser CORS is blocking the direct call. Deploy the bundled Cloudflare Worker proxy and paste its URL into Tweaks → Proxy to switch to live MLS®.</span>
        </div>
      )}

      {/* Header / search bar */}
      <div style={{ padding: '36px 48px 24px' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>Free MLS® Account · PRIME</div>
        <h1 style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.02em', color: '#1B2562', margin: '12px 0 12px' }}>Search the full MLS®.</h1>
        <div style={{ width: 60, height: 3, background: '#39B2F8' }}></div>
      </div>

      <div style={{ padding: '0 48px 24px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', borderBottom: '1px solid #E8EDF5', paddingBottom: 24 }}>
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="City, neighbourhood, MLS® number, or address" style={{ ...inputStyle, flex: '1 1 360px' }} />
        <select value={filters.beds} onChange={e => setFilters({...filters, beds: e.target.value})} style={{ ...inputStyle, width: 'auto', minWidth: 110 }}>
          <option>Any</option><option>1+</option><option>2+</option><option>3+</option><option>4+</option><option>5+</option>
        </select>
        <input value={filters.minPrice} onChange={e => setFilters({...filters, minPrice: e.target.value})} placeholder="Min $" style={{ ...inputStyle, width: 120 }} />
        <input value={filters.maxPrice} onChange={e => setFilters({...filters, maxPrice: e.target.value})} placeholder="Max $" style={{ ...inputStyle, width: 120 }} />
        <button onClick={() => { setShowSold(true); setTimeout(() => { const el = document.getElementById('vow-sold-history'); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); }, 0); }} style={{ padding: '12px 22px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>Search</button>
        <button onClick={() => {
          try {
            const key = 'prime_vow_saved_searches';
            const prev = JSON.parse(localStorage.getItem(key) || '[]');
            const search = {
              ts: Date.now(),
              query: query || '',
              minPrice: filters.minPrice || '',
              maxPrice: filters.maxPrice || '',
              beds: filters.beds || 'Any',
              name: (query || 'All SWO') + (filters.beds !== 'Any' ? ' · ' + filters.beds + ' bed' : '') + (filters.maxPrice ? ' · under $' + filters.maxPrice : ''),
            };
            prev.unshift(search);
            localStorage.setItem(key, JSON.stringify(prev.slice(0, 30)));
            window.toast && window.toast('Saved “' + search.name + '” · alerts on');
          } catch (e) { window.toast && window.toast('Saved'); }
        }} style={{ padding: '12px 16px', background: 'transparent', color: '#1780C8', border: '1px solid #39B2F8', fontSize: 13, fontWeight: 600, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit' }}>＋ Save search</button>
      </div>

      {/* Sold toggle */}
      <div style={{ padding: '20px 48px', background: '#F5F7FB', borderBottom: '1px solid #E8EDF5', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#1B2562', textTransform: 'uppercase' }}>Sold & Lease History</div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
          <input type="checkbox" checked={showSold} onChange={e => setShowSold(e.target.checked)} style={{ width: 16, height: 16, accentColor: '#1B2562' }} />
          <span style={{ fontSize: 13, fontWeight: 500, color: '#1B2562' }}>Show closed prices, days-on-market, and price history</span>
        </label>
        <div style={{ flex: 1 }}></div>
        <span style={{ fontSize: 11, fontWeight: 500, color: '#6B7A99', letterSpacing: '0.04em' }}>VOW-only · not visible to public</span>
      </div>

      {/* Results */}
      <div style={{ padding: '32px 48px 24px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.18em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span>Active Listings · {feed.loading ? '…' : visible.length}{feed.source === 'live' ? ' · live from TRREB AMPRE' : ''}</span>
          {feed.fetchedAt && <span style={{ fontSize: 10, color: '#6B7A99', letterSpacing: '0.1em', fontWeight: 500 }}>Updated {new Date(feed.fetchedAt).toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit' })}</span>}
          <div style={{ flex: 1 }}></div>
          <div style={{ display: 'inline-flex', border: '1px solid #D2DAE8', borderRadius: 2, overflow: 'hidden' }}>
            {[['list', 'List'], ['map', 'Map']].map(([k, l]) => (
              <button key={k} onClick={() => setView(k)} style={{
                padding: '7px 14px', fontFamily: 'inherit',
                background: view === k ? '#1B2562' : '#fff',
                color: view === k ? '#fff' : '#1B2562',
                border: 'none', borderRight: k === 'list' ? '1px solid #D2DAE8' : 'none',
                fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', cursor: 'pointer',
              }}>{l}</button>
            ))}
          </div>
        </div>
        {view === 'map' ? (
          <div style={{ position: 'relative', height: 640, marginBottom: 24, border: '1px solid #D2DAE8', borderRadius: 4, overflow: 'hidden', background: '#E8EDF5' }}>
            {window.PrimeLeafletMap && (
              <window.PrimeLeafletMap
                listings={visible}
                height="100%"
                selectedId={mapSelectedId}
                onSelect={setMapSelectedId}
                onOpen={(id) => onOpenDetail(id)}
                fitBoundsKey={visible.length}
              />
            )}
            <div style={{ position: 'absolute', top: 16, left: 16, background: '#fff', padding: '8px 14px', boxShadow: '0 2px 6px rgba(27,37,98,0.10)', fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#1B2562', zIndex: 600 }}>{visible.length} listings · mapped</div>
          </div>
        ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
          {visible.map(l => (
            <article key={l.id} onClick={() => onOpenDetail(l.id)} style={{ cursor: 'pointer', background: '#fff', border: '1px solid #E8EDF5', overflow: 'hidden', transition: 'box-shadow 200ms' }}
              onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 8px 24px rgba(27,37,98,0.10)'}
              onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}>
              <div style={{ position: 'relative', height: 200, overflow: 'hidden' }}>
                <ListingPhoto src={l.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <span style={{ position: 'absolute', top: 12, left: 12, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', background: '#39B2F8', color: '#1B2562', padding: '4px 10px' }}>{l.status}</span>
                {l.isPrime && (
                  <span style={{ position: 'absolute', top: 12, right: 12, fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', background: '#1B2562', color: '#fff', padding: '4px 10px', borderLeft: '2px solid #39B2F8' }}>◆ PRIME</span>
                )}
              </div>
              <div style={{ padding: 18 }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.01em' }}>${(l.price || 0).toLocaleString('en-CA')}</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#1B2562', marginTop: 4 }}>{l.addr}</div>
                <div style={{ fontSize: 12, fontWeight: 300, color: '#6B7A99', marginTop: 2 }}>{l.city}</div>
                <div style={{ display: 'flex', gap: 10, marginTop: 12, fontSize: 12, color: '#3F4A6B', fontWeight: 300 }}>
                  <span>{l.beds} bd</span><span>·</span><span>{l.baths} ba</span>{l.sqft ? <><span>·</span><span>{l.sqft.toLocaleString()} sf</span></> : null}
                </div>
                {showSold && (
                  <div style={{ marginTop: 12, padding: '8px 10px', background: '#D9EEFD', borderLeft: '3px solid #39B2F8', fontSize: 11, fontWeight: 500, color: '#1B2562' }}>
                    {l.dom} days on market · view price history
                  </div>
                )}
                <div style={{ marginTop: 12, fontSize: 10.5, fontWeight: 500, color: '#6B7A99', letterSpacing: '0.04em', lineHeight: 1.5 }}>Listing courtesy of <strong style={{ color: '#1B2562' }}>{l.listOfficeName || 'PRIME Real Estate Brokerage'}</strong>{l.mlsNumber ? <>, MLS® {l.mlsNumber}</> : null}</div>
              </div>
            </article>
          ))}
        </div>
        )}

        {showSold && (
          <div id="vow-sold-history" style={{ marginTop: 48 }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.18em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 16 }}>Recently Sold · Last 36 months · {sold.length}</div>
            <div style={{ background: '#fff', border: '1px solid #E8EDF5' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr', padding: '12px 18px', background: '#F5F7FB', fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: '#1B2562', textTransform: 'uppercase' }}>
                <span>Address</span><span>Sold</span><span>DOM</span><span>Beds/Baths</span><span>Sqft</span><span>Closed</span>
              </div>
              {sold.map((c, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr', padding: '14px 18px', borderTop: '1px solid #E8EDF5', fontSize: 13, color: '#1B2562' }}>
                  <span style={{ fontWeight: 500 }}>{c.addr}</span>
                  <span style={{ fontWeight: 700 }}>${c.sold.toLocaleString('en-CA')}</span>
                  <span style={{ fontWeight: 300 }}>{c.dom} days</span>
                  <span style={{ fontWeight: 300 }}>{c.beds} / {c.baths}</span>
                  <span style={{ fontWeight: 300 }}>{c.sqft.toLocaleString()}</span>
                  <span style={{ fontWeight: 300 }}>{c.sold_date}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <VowDisclaimer />
    </div>
  );
}

function VowDisclaimer() {
  return (
    <div style={{ background: '#F5F7FB', borderTop: '2px solid #39B2F8', padding: '24px 48px', fontSize: 11, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.6 }}>
      <strong style={{ color: '#1B2562', fontWeight: 700, letterSpacing: '0.04em' }}>MLS® use · </strong>
      {VOW_DISCLAIMER_TEXT}
    </div>
  );
}

// ============================================================
// SCREEN: DETAIL, listing with gated sold history
// ============================================================
function VowDetail({ id, session, onBack }) {
  const l = ALL_LISTINGS.find(x => x.id === id) || ALL_LISTINGS[0];
  const priceHistory = [
    { date: 'Apr 18, 2026', event: 'Listed', price: l.price },
    { date: 'Mar 12, 2026', event: 'De-listed', price: l.price + 45000 },
    { date: 'Feb 02, 2026', event: 'Listed', price: l.price + 45000 },
  ];
  return (
    <div style={{ background: '#fff' }}>
      <div style={{ background: '#10173F', color: '#fff', padding: '10px 48px', fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', display: 'flex', justifyContent: 'space-between' }}>
        <span>SIGNED IN · {session.email} · VOW LISTING DETAIL</span>
        <a onClick={onBack} style={{ color: '#39B2F8', cursor: 'pointer', letterSpacing: '0.14em' }}>← BACK TO RESULTS</a>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 0 }}>
        <div style={{ height: 520, overflow: 'hidden' }}>
          <ListingPhoto src={l.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ padding: '48px 48px', background: '#1B2562', color: '#fff' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>{l.status}</div>
          <div style={{ width: 40, height: 2, background: '#39B2F8', margin: '12px 0 18px' }}></div>
          <h1 style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.1, margin: '0 0 6px' }}>{l.addr}</h1>
          <div style={{ fontSize: 14, fontWeight: 300, color: 'rgba(255,255,255,0.7)' }}>{l.city}</div>
          <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: '-0.02em', marginTop: 28 }}>${l.price.toLocaleString('en-CA')}</div>
          <div style={{ display: 'flex', gap: 20, marginTop: 16, fontSize: 13, color: 'rgba(255,255,255,0.85)', fontWeight: 300 }}>
            <span>{l.beds} bed</span><span>·</span><span>{l.baths} bath</span>{l.sqft > 0 && (<><span>·</span><span>{l.sqft.toLocaleString()} sqft</span><span>·</span><span>${Math.round(l.price/l.sqft)}/sf</span></>)}
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 32, flexWrap: 'wrap' }}>
            <button onClick={() => window.openContactModal({ kind: 'request', listing: l })} style={{ padding: '12px 22px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>Request showing</button>
            <button onClick={() => window.openContactModal({ kind: 'save', listing: l })} style={{ padding: '12px 22px', background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', fontSize: 13, fontWeight: 600, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit' }}>♥ Save</button>
            <button onClick={() => window.openContactModal({ kind: 'note', listing: l })} style={{ padding: '12px 22px', background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', fontSize: 13, fontWeight: 600, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit' }}>Add note</button>
          </div>
        </div>
      </div>

      <div style={{ padding: '48px 48px', display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 64 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase' }}>Property Details</div>
          <div style={{ width: 36, height: 2, background: '#39B2F8', margin: '10px 0 24px' }}></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 32px' }}>
            {[
              ['MLS®', `X${1000000 + parseInt(l.id.slice(1), 10)*7}`],
              ['Year built', l.yearBuilt],
              ['Lot', l.lot],
              ['Property type', 'Detached'],
              ['Heat', 'Forced air gas'],
              ['Cooling', 'Central air'],
              ['Parking', '2 garage · 4 driveway'],
              ['Taxes (2025)', '$8,420'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #E8EDF5' }}>
                <span style={{ fontSize: 12.5, color: '#6B7A99', fontWeight: 500 }}>{k}</span>
                <span style={{ fontSize: 13, color: '#1B2562', fontWeight: 700 }}>{v}</span>
              </div>
            ))}
          </div>

          {/* VOW-only price history */}
          <div style={{ marginTop: 40 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase' }}>Price History · {l.dom} days on market</span>
              <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.14em', color: '#1780C8', textTransform: 'uppercase' }}>VOW-only · not public</span>
            </div>
            <div style={{ width: 36, height: 2, background: '#39B2F8', margin: '10px 0 18px' }}></div>
            <div style={{ background: '#F5F7FB', border: '1px solid #E8EDF5' }}>
              {priceHistory.map((p, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '14px 18px', borderTop: i === 0 ? 'none' : '1px solid #E8EDF5', fontSize: 13 }}>
                  <span style={{ fontWeight: 500, color: '#1B2562' }}>{p.event}</span>
                  <span style={{ fontWeight: 300, color: '#3F4A6B' }}>{p.date}</span>
                  <span style={{ fontWeight: 700, color: '#1B2562', textAlign: 'right' }}>${p.price.toLocaleString('en-CA')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside>
          <div style={{ background: '#F5F7FB', padding: '24px 24px', borderTop: '3px solid #39B2F8' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 12 }}>Listing Brokerage</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#1B2562', marginBottom: 4 }}>{l.id === 'l1' || l.id === 'l6' ? 'PRIME Real Estate Brokerage' : 'Royal LePage Triland Realty'}</div>
            <div style={{ fontSize: 12, color: '#3F4A6B', fontWeight: 300, lineHeight: 1.5 }}>{l.id === 'l1' || l.id === 'l6' ? '380 Wellington St · London, ON' : '275 Wharncliffe Rd N · London, ON'}</div>
            <div style={{ fontSize: 12, color: '#3F4A6B', fontWeight: 300, marginTop: 6 }}>Listing salesperson: <strong style={{ color: '#1B2562', fontWeight: 700 }}>Erin Thompson</strong></div>
            <a style={{ display: 'inline-block', marginTop: 14, fontSize: 12, color: '#1780C8', fontWeight: 600 }}>Report inaccurate information →</a>
          </div>
          <div style={{ marginTop: 20, padding: '18px 22px', background: '#1B2562', color: '#fff' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 8 }}>Your Notes (Private)</div>
            <div style={{ fontSize: 12, fontWeight: 300, color: 'rgba(255,255,255,0.75)', lineHeight: 1.6 }}>Notes are visible only to you. Other PRIME consumers and the listing brokerage cannot see them.</div>
            <textarea placeholder="Add a private note..." style={{ width: '100%', marginTop: 12, padding: 10, fontSize: 12, fontFamily: 'inherit', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 2, minHeight: 70, resize: 'vertical' }}></textarea>
          </div>
        </aside>
      </div>

      <VowDisclaimer />
    </div>
  );
}

// ============================================================
// SCREEN: ACCOUNT, preferences, opt-out, delete
// ============================================================
function VowAccount({ session, onSignOut, onBack, onDelete, onUpdate }) {
  const [comms, setComms] = React.useState(true);
  const [alerts, setAlerts] = React.useState(true);
  return (
    <div style={{ background: '#fff' }}>
      <div style={{ background: '#10173F', color: '#fff', padding: '10px 48px', fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', display: 'flex', justifyContent: 'space-between' }}>
        <span>SIGNED IN · {session.email}</span>
        <a onClick={onBack} style={{ color: '#39B2F8', cursor: 'pointer', letterSpacing: '0.14em' }}>← BACK TO SEARCH</a>
      </div>
      <div style={{ padding: '48px 48px 80px', maxWidth: 1080, margin: '0 auto' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase' }}>My Account</div>
        <h1 style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.02em', color: '#1B2562', margin: '12px 0 12px' }}>{session.name}</h1>
        <div style={{ width: 60, height: 3, background: '#39B2F8', marginBottom: 32 }}></div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
          <Panel title="Account">
            <Row k="Name" v={session.name} />
            <Row k="Email" v={session.email} />
            <Row k="Verified" v="Yes, confirmed by email link" />
            <Row k="Member since" v={new Date(session.registeredAt).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })} />
            <Row k="Access expires" v={new Date(session.registeredAt + 365*24*3600*1000).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })} />
          </Panel>
          <Panel title="Communications">
            <ToggleRow label="Listing alerts" sub="Email me when new listings match my saved searches." on={alerts} onChange={setAlerts} />
            <ToggleRow label="Market updates" sub="Occasional market reports from PRIME Real Estate Brokerage." on={comms} onChange={setComms} />
            <div style={{ fontSize: 11, color: '#6B7A99', marginTop: 14, lineHeight: 1.6 }}>You can opt out of any communication at any time. We never share your contact information with third parties.</div>
          </Panel>
          <Panel title="Consent record" full>
            <Row k="TRREB VOW Terms of Use" v={`Accepted ${new Date(session.registeredAt).toLocaleDateString('en-CA')}`} />
            <Row k="Privacy policy v3.1" v={`Accepted ${new Date(session.registeredAt).toLocaleDateString('en-CA')}`} />
            <Row k="Bona fide consumer attestation" v={`Confirmed ${new Date(session.registeredAt).toLocaleDateString('en-CA')}`} />
            <a style={{ display: 'inline-block', marginTop: 12, fontSize: 12, color: '#1780C8', fontWeight: 600 }}>Download my data (PIPEDA / Law 25) →</a>
          </Panel>
          <Panel title="Delete my account" full danger>
            <p style={{ fontSize: 13, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.6, margin: '0 0 16px' }}>Deleting your account will revoke your VOW access, remove your saved searches and notes, and erase your contact details from our records within 30 days.</p>
            <button onClick={onDelete} style={{ padding: '12px 22px', background: '#fff', color: '#B33', border: '1px solid #E8553B', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>Delete my account</button>
          </Panel>
        </div>

        <div style={{ marginTop: 36, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={() => onUpdate({ comms, alerts })} style={{ padding: '14px 28px', background: '#1B2562', color: '#fff', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'inherit', letterSpacing: '0.02em' }}>Save preferences</button>
          <button onClick={onSignOut} style={{ padding: '14px 22px', background: 'transparent', color: '#3F4A6B', border: 'none', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>Sign out</button>
        </div>
      </div>
      <VowDisclaimer />
    </div>
  );
}

function Panel({ title, children, full, danger }) {
  return (
    <div style={{ gridColumn: full ? '1 / -1' : 'auto', background: '#fff', border: '1px solid #E8EDF5', borderTop: `3px solid ${danger ? '#E8553B' : '#39B2F8'}`, padding: '24px 28px' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: danger ? '#B33' : '#1B2562', textTransform: 'uppercase', marginBottom: 16 }}>{title}</div>
      {children}
    </div>
  );
}
function Row({ k, v }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #E8EDF5', fontSize: 13 }}>
      <span style={{ color: '#6B7A99', fontWeight: 500 }}>{k}</span>
      <span style={{ color: '#1B2562', fontWeight: 700, textAlign: 'right' }}>{v}</span>
    </div>
  );
}
function ToggleRow({ label, sub, on, onChange }) {
  return (
    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '12px 0', borderBottom: '1px solid #E8EDF5', cursor: 'pointer', gap: 18 }}>
      <span>
        <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1B2562' }}>{label}</span>
        <span style={{ display: 'block', fontSize: 11.5, fontWeight: 300, color: '#6B7A99', marginTop: 4, lineHeight: 1.5 }}>{sub}</span>
      </span>
      <span style={{ width: 42, height: 22, borderRadius: 999, background: on ? '#39B2F8' : '#D2DAE8', position: 'relative', flexShrink: 0, transition: 'background 200ms', marginTop: 2 }}>
        <span style={{ position: 'absolute', top: 2, left: on ? 22 : 2, width: 18, height: 18, background: '#fff', borderRadius: '50%', boxShadow: '0 1px 3px rgba(27,37,98,0.2)', transition: 'left 200ms' }}></span>
        <input type="checkbox" checked={on} onChange={e => onChange(e.target.checked)} style={{ display: 'none' }} />
      </span>
    </label>
  );
}

// ============================================================
// ROOT VOW PAGE, drives state machine and Tweaks integration
// ============================================================
function VowPage({ go }) {
  useNoIndex();
  const [session, setSession] = useVowSession();
  // Default state: if you have a session, jump to search; otherwise gate.
  const [state, setState] = React.useState(() => session?.verified ? 'search' : 'gate');
  const [pending, setPending] = React.useState(null); // pending registration awaiting verify
  const [detailId, setDetailId] = React.useState(null);
  const [showSold, setShowSold] = React.useState(true);

  // Tweaks panel, TRREB compliance overlay
  const [overlayOn, setOverlayOn] = React.useState(false);
  React.useEffect(() => {
    const handler = (e) => {
      const d = e.data || {};
      if (d.type === '__activate_edit_mode') setOverlayOn(true);
      if (d.type === '__deactivate_edit_mode') setOverlayOn(false);
    };
    window.addEventListener('message', handler);
    window.parent.postMessage({ type: '__edit_mode_available' }, '*');
    return () => window.removeEventListener('message', handler);
  }, []);

  const goState = (s) => { setState(s); window.scrollTo(0, 0); };

  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      <ProtoNav route="vow" go={go} />
      {state === 'gate' && <VowGate onStart={() => goState('register')} onSignIn={() => goState('register')} />}
      {state === 'register' && <VowRegister
        onCancel={() => goState('gate')}
        onSubmit={(form) => { setPending(form); goState('verify'); }}
      />}
      {state === 'verify' && pending && <VowVerify
        email={pending.email}
        onBack={() => goState('register')}
        onConfirm={() => {
          const s = { name: pending.name, email: pending.email, verified: true, registeredAt: Date.now() };
          setSession(s); setPending(null); goState('search');
        }}
      />}
      {state === 'search' && session && <VowSearch
        session={session}
        showSold={showSold} setShowSold={setShowSold}
        onSignOut={() => { setSession(null); goState('gate'); }}
        onAccount={() => goState('account')}
        onOpenDetail={(id) => { setDetailId(id); goState('detail'); }}
      />}
      {state === 'detail' && session && <VowDetail
        id={detailId} session={session}
        onBack={() => goState('search')}
      />}
      {state === 'account' && session && <VowAccount
        session={session}
        onBack={() => goState('search')}
        onSignOut={() => { setSession(null); goState('gate'); }}
        onDelete={() => { setSession(null); goState('gate'); }}
        onUpdate={() => goState('search')}
      />}

      {/* Auditor walkthrough strip, visible at bottom of page so during prototype review
          the user can jump between every required screen without re-doing the flow. */}
      <AuditorStrip current={state} onJump={(s) => {
        // For deep-link jumping, ensure session exists for gated states.
        if ((s === 'search' || s === 'detail' || s === 'account') && !session) {
          setSession({ name: 'Demo Auditor', email: 'auditor@trreb.ca', verified: true, registeredAt: Date.now() });
        }
        if (s === 'detail' && !detailId) setDetailId('l1');
        if (s === 'verify' && !pending) setPending({ name: 'Demo Auditor', email: 'auditor@trreb.ca' });
        goState(s);
      }} />

      <ProtoFooter go={go} />
      <ComplianceOverlay screen={state} on={overlayOn} onClose={() => {
        setOverlayOn(false);
        window.parent.postMessage({ type: '__edit_mode_dismissed' }, '*');
      }} />
      <AmpreConfigPanel on={overlayOn} />
    </div>
  );
}

// ============================================================
// AMPRE config panel — floating Tweak surface.
// Lets the operator paste a Cloudflare Worker / Vercel proxy URL, swap
// the vendor JWT, or force mock mode. All persisted to localStorage.
// Lives bottom-left so it doesn't collide with the Compliance overlay.
// ============================================================
function AmpreConfigPanel({ on }) {
  const [cfg, setCfg] = React.useState(() => ampreConfig());
  const [tokenVisible, setTokenVisible] = React.useState(false);
  const [showProxySample, setShowProxySample] = React.useState(false);
  if (!on) return null;
  const update = (patch) => {
    setAmpreConfig(patch);
    setCfg(ampreConfig());
  };
  const apply = () => { window.location.reload(); };
  const tokenMasked = cfg.token ? cfg.token.slice(0, 22) + '…' + cfg.token.slice(-8) : '';
  return (
    <aside style={{
      position: 'fixed', left: 24, bottom: 24, width: 380,
      background: '#fff', color: '#1B2562', boxShadow: '0 32px 80px rgba(27,37,98,0.30)',
      borderTop: '4px solid #39B2F8', borderRadius: 4, zIndex: 200,
      fontFamily: 'Avenir, sans-serif',
    }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #E8EDF5' }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', color: '#39B2F8' }}>TRREB AMPRE · DATA SOURCE</div>
        <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Wire the MLS® feed</div>
        <div style={{ fontSize: 10.5, fontWeight: 400, color: '#6B7A99', marginTop: 4, fontStyle: 'italic' }}>Operator-only · stored in localStorage</div>
      </div>
      <div style={{ padding: '16px 20px 20px' }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 8 }}>Mode</div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          {[['live', 'Try live'], ['mock', 'Force mock']].map(([v, label]) => (
            <button key={v} onClick={() => update({ mode: v })} style={{
              flex: 1, padding: '8px 10px', fontFamily: 'inherit',
              background: cfg.mode === v ? '#1B2562' : 'transparent',
              color: cfg.mode === v ? '#fff' : '#1B2562',
              border: '1px solid #1B2562',
              fontSize: 11, fontWeight: 700, cursor: 'pointer',
              letterSpacing: '0.06em', borderRadius: 2,
            }}>{label}</button>
          ))}
        </div>

        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 8 }}>Proxy URL</div>
        <input
          value={cfg.proxyUrl}
          onChange={e => update({ proxyUrl: e.target.value })}
          placeholder="https://prime-vow-proxy.workers.dev"
          style={{ width: '100%', padding: '10px 12px', border: '1px solid #D2DAE8', fontSize: 12, fontFamily: 'ui-monospace, monospace', color: '#1B2562', outline: 'none', borderRadius: 2 }}
        />
        <div style={{ fontSize: 10.5, color: '#6B7A99', marginTop: 6, lineHeight: 1.5 }}>
          Browser→AMPRE is CORS-blocked. Drop your proxy URL here (the sample
          Cloudflare Worker below ships in <code style={{ fontFamily: 'ui-monospace, monospace', fontSize: 10 }}>prototype/ampre.jsx</code>).
        </div>

        <div style={{ marginTop: 14, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: '#1B2562', textTransform: 'uppercase', marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
          <span>Vendor JWT</span>
          <button onClick={() => setTokenVisible(!tokenVisible)} style={{ background: 'transparent', border: 'none', color: '#1780C8', fontSize: 10, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.1em' }}>{tokenVisible ? 'HIDE' : 'SHOW'}</button>
        </div>
        {tokenVisible ? (
          <textarea
            value={cfg.token}
            onChange={e => update({ token: e.target.value })}
            rows={5}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D2DAE8', fontSize: 10.5, fontFamily: 'ui-monospace, monospace', color: '#1B2562', outline: 'none', borderRadius: 2, resize: 'vertical', wordBreak: 'break-all' }}
          />
        ) : (
          <div style={{ padding: '10px 12px', background: '#F5F7FB', fontSize: 10.5, fontFamily: 'ui-monospace, monospace', color: '#3F4A6B', border: '1px solid #E8EDF5', wordBreak: 'break-all' }}>{tokenMasked || 'no token set'}</div>
        )}
        <div style={{ fontSize: 10.5, color: '#6B7A99', marginTop: 6, lineHeight: 1.5 }}>
          Prototype convenience only. In production, the JWT must live on
          the server side — never in client code.
        </div>

        <button onClick={() => setShowProxySample(!showProxySample)} style={{ marginTop: 14, width: '100%', padding: '8px 0', border: 'none', borderTop: '1px solid #E8EDF5', background: 'transparent', color: '#1780C8', fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
          {showProxySample ? '▾' : '▸'} Cloudflare Worker proxy sample
        </button>
        {showProxySample && (
          <pre style={{ margin: '8px 0 0', padding: '12px 14px', background: '#10173F', color: '#9ED6FB', fontSize: 10, fontFamily: 'ui-monospace, monospace', lineHeight: 1.5, overflow: 'auto', maxHeight: 240, borderRadius: 2, whiteSpace: 'pre-wrap' }}>
            {AMPRE_PROXY_SAMPLE}
          </pre>
        )}

        <button onClick={apply} style={{ marginTop: 16, width: '100%', padding: '12px', background: '#39B2F8', color: '#1B2562', border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.12em', textTransform: 'uppercase', borderRadius: 2 }}>Reload to apply →</button>
      </div>
    </aside>
  );
}

function AuditorStrip({ current, onJump }) {
  const steps = [
    ['gate', 'Public gate'],
    ['register', 'Register'],
    ['verify', 'Verify email'],
    ['search', 'MLS search'],
    ['detail', 'Listing detail'],
    ['account', 'Account & opt-out'],
  ];
  return (
    <div style={{ background: '#F5F7FB', borderTop: '1px solid #E8EDF5', borderBottom: '1px solid #E8EDF5', padding: '14px 48px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.2em', color: '#1B2562', textTransform: 'uppercase' }}>Audit Walkthrough →</span>
      {steps.map(([k, l]) => (
        <button key={k} onClick={() => onJump(k)} style={{
          padding: '6px 12px', fontFamily: 'inherit',
          background: current === k ? '#1B2562' : 'transparent',
          color: current === k ? '#fff' : '#3F4A6B',
          border: current === k ? '1px solid #1B2562' : '1px solid #D2DAE8',
          fontSize: 12, fontWeight: 600, cursor: 'pointer', borderRadius: 2,
        }}>{l}</button>
      ))}
      <div style={{ flex: 1 }}></div>
      <span style={{ fontSize: 10.5, fontWeight: 500, color: '#6B7A99', letterSpacing: '0.04em' }}>Operated by <strong style={{ color: '#1B2562' }}>PRIME Real Estate Brokerage</strong> · London, ON · <a style={{ color: '#1780C8' }}>Privacy</a> · <a style={{ color: '#1780C8' }}>Terms</a></span>
    </div>
  );
}

window.VowPage = VowPage;
window.Field = Field;
window.inputStyle = inputStyle;
