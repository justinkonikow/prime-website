// Shared chrome (nav + footer) + small primitives used across all three home directions.

function HomeNav({ variant = 'light' }) {
  const dark = variant === 'dark';
  const items = ['Listings', 'Sell', 'Agents', 'Brief', 'Communities', 'About'];
  const wrap = {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 48px',
    background: dark ? 'transparent' : '#fff',
    borderBottom: dark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #E8EDF5',
    color: dark ? '#fff' : '#1B2562',
    position: 'relative', zIndex: 5,
  };
  const linkStyle = {
    fontSize: 13, fontWeight: 500, letterSpacing: '0.02em',
    color: dark ? 'rgba(255,255,255,0.85)' : '#1B2562',
    textDecoration: 'none', cursor: 'pointer',
  };
  const ctaStyle = {
    padding: '10px 18px',
    background: dark ? '#39B2F8' : '#1B2562',
    color: dark ? '#1B2562' : '#fff',
    fontSize: 13, fontWeight: 600, letterSpacing: '0.02em',
    borderRadius: 4, border: 'none', cursor: 'pointer',
  };
  return (
    <nav style={wrap}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <img
          src={dark ? "../shared/assets/prime-logo-white.png" : "../shared/assets/prime-logo-navy.png"}
          alt="PRIME"
          style={{ height: 56 }}
        />
      </div>
      <div style={{ display: 'flex', gap: 36 }}>
        {items.map(l => <a key={l} style={linkStyle}>{l}</a>)}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <a style={{ ...linkStyle, fontSize: 12.5 }}>Sign in</a>
        <button style={ctaStyle}>What's my home worth</button>
      </div>
    </nav>
  );
}

function HomeFooter({ variant = 'navy' }) {
  return (
    <footer style={{
      background: '#10173F', color: 'rgba(255,255,255,0.7)',
      padding: '64px 48px 28px', fontFamily: 'Avenir, sans-serif',
    }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr 1fr', gap: 40, marginBottom: 48 }}>
        <div>
          <img src="../shared/assets/prime-logo-white.png" alt="PRIME Real Estate Brokerage" style={{ height: 48, marginBottom: 16 }} />
          <p style={{ fontSize: 13, fontWeight: 300, lineHeight: 1.6, color: 'rgba(255,255,255,0.6)', maxWidth: '32ch', margin: 0 }}>
            A southwestern Ontario brokerage. London first. Reach across Grand Bend, Lucan, Exeter, Ailsa Craig, Ilderton.
          </p>
        </div>
        {[
          ['Buy',     ['Listings search', 'Saved searches', 'Communities', 'Mortgage tools']],
          ['Sell',    ['Home valuation', 'The PRIME playbook', 'Recent solds']],
          ['Join',    ['Why PRIME', 'Compensation', 'Cloud', 'Community']],
          ['Read',    ['SWO Capital Markets Brief', 'PRIME Life', 'Subscribe']],
        ].map(([h, ls]) => (
          <div key={h}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#39B2F8', marginBottom: 14 }}>{h}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ls.map(l => <a key={l} style={{ fontSize: 13, fontWeight: 300, color: 'rgba(255,255,255,0.75)', textDecoration: 'none', cursor: 'pointer' }}>{l}</a>)}
            </div>
          </div>
        ))}
      </div>
      <div style={{ height: 2, background: '#39B2F8', marginBottom: 20 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 500, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)' }}>
        <span>primebrokerage.ca · 519 473 9992 · info@primebrokerage.ca</span>
        <span>© 2026 PRIME Real Estate Brokerage</span>
      </div>
    </footer>
  );
}

// Eyebrow line
function Eyebrow({ children, color = '#39B2F8' }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color, marginBottom: 14 }}>
      {children}
    </div>
  );
}

// Cornflower rule under headlines
function Rule({ width = 60, thick = false, color = '#39B2F8', mb = 28 }) {
  return <div style={{ width, height: thick ? 4 : 2, background: color, marginBottom: mb }} />;
}

Object.assign(window, { HomeNav, HomeFooter, Eyebrow, Rule });
