// Agents roster + About / Join PRIME, both in one file for compactness.
// Roster mirrors primebrokerage.ca/our-agents/ — name, title, email, phone only.
// No invented specialties or region designations.
function AgentsPage({ go,agentSlug }) {
  const [openId, setOpenId] = React.useState(ALL_AGENTS.find(a=>a.slug===agentSlug)?.id||null);
  const open = openId ? ALL_AGENTS.find(a => a.id === openId) : null;
  const profileRef=React.useRef(null);
  React.useEffect(()=>{if(!open)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';profileRef.current?.querySelector('button')?.focus();const key=e=>{if(e.key==='Escape')go('agents');if(e.key==='Tab'){const nodes=[...profileRef.current.querySelectorAll('button,a[href]')],first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};document.addEventListener('keydown',key);return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',key);requestAnimationFrame(()=>{if(!document.querySelector('.contact-dialog'))document.querySelector(`[data-agent-slug="${open.slug}"]`)?.focus();});};},[openId]);
  return (
    <div style={{ background: '#fff' }}>
      <div style={{ background: '#10173F', color: 'rgba(255,255,255,0.6)', padding: '8px 48px', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.18em', display: 'flex', justifyContent: 'space-between' }}>
        <span>MEET THE PRIME TEAM</span>
        <span>PRIME REAL ESTATE BROKERAGE</span>
      </div>
      <ProtoNav route="agents" go={go} />

      <section style={{ padding: '64px 64px 32px' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Our Agents</div>
        <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4.25rem)', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.0, color: '#1B2562', margin: '0 0 16px', maxWidth: '18ch' }}>Find your PRIME connection.</h1>
        <div style={{ width: 80, height: 3, background: '#39B2F8', marginBottom: 24 }}></div>
        <p style={{ fontSize: 17, fontWeight: 300, color: '#3F4A6B', maxWidth: '56ch', lineHeight: 1.6 }}>Meet the people at PRIME Real Estate, Brokerage. Open a profile to contact someone directly, or call <a href="tel:+15194739992">519 473 9992</a> for help finding the right person for your property plans.</p>
      </section>

      <section className="agent-grid" style={{ padding: '32px 64px 96px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 28 }}>
        {ALL_AGENTS.map((a, i) => {
          const photo = agentPhoto(a.id);
          return (
          <button key={a.id} data-agent-slug={a.slug} onClick={() => go('agent',a.slug)} aria-label={`Open ${a.name}'s profile`} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', background: 'transparent', border: 'none', padding: 0, textAlign: 'left', fontFamily: 'inherit' }}>
            <div style={{ position: 'relative', height: 380, background: photo ? '#10173F' : agentBg(a.id), display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {photo ? (
                <img src={photo} alt={a.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: 96, fontWeight: 700, color: 'rgba(255,255,255,0.95)', letterSpacing: '-0.03em' }}>{agentInitials(a.name)}</span>
              )}
              <div style={{ position: 'absolute', top: 16, left: 16, fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', color: '#fff', background: 'rgba(16,23,63,0.55)', padding: '5px 10px' }}>{String(i+1).padStart(2, '0')}</div>
            </div>
            <div style={{ padding: '18px 0', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontSize: 19, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.01em', lineHeight: 1.2 }}>{a.name}</div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: '#39B2F8', textTransform: 'uppercase', marginTop: 8 }}>{a.title}</div>
              <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid #E8EDF5', fontSize: 11.5, color: '#1780C8', fontWeight: 500, letterSpacing: '0.02em', wordBreak: 'break-word', lineHeight: 1.5 }}>
                <div>{a.email}</div>
                {a.phone ? <div style={{ color: '#3F4A6B', marginTop: 2, letterSpacing: '0.04em' }}>{a.phone}</div> : null}
              </div>
            </div>
          </button>
          );
        })}
      </section>

      {open ? (
        <div role="dialog" aria-modal="true" aria-label={open.name+' profile'} onClick={() => go('agents')} style={{ position: 'fixed', inset: 0, background: 'rgba(16,23,63,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, zIndex: 9999 }}>
          <div className="agent-profile-panel" ref={profileRef} onClick={e => e.stopPropagation()} style={{ background: '#fff', maxWidth: 960, width: '100%', maxHeight: '90vh', overflow: 'auto', display: 'grid', gridTemplateColumns: '380px 1fr' }}>
            <div style={{ background: agentPhoto(open.id) ? '#10173F' : agentBg(open.id), display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 480 }}>
              {agentPhoto(open.id) ? (
                <img src={agentPhoto(open.id)} alt={open.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: 128, fontWeight: 700, color: 'rgba(255,255,255,0.95)', letterSpacing: '-0.03em' }}>{agentInitials(open.name)}</span>
              )}
            </div>
            <div style={{ padding: '40px 44px', position: 'relative' }}>
              <button aria-label="Close agent profile" onClick={() => go('agents')} style={{ position: 'absolute', top: 18, right: 18, background: 'transparent', border: 'none', fontSize: 20, color: '#6B7A99', cursor: 'pointer', fontFamily: 'inherit' }}>×</button>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 12 }}>{open.title}</div>
              <h2 style={{ fontSize: 32, fontWeight: 700, color: '#1B2562', letterSpacing: '-0.02em', margin: '0 0 16px', lineHeight: 1.1 }}>{open.name}</h2>
              <div style={{ fontSize: 13.5, fontWeight: 500, marginBottom: 24, lineHeight: 1.55 }}>
                <div><a href={`mailto:${open.email}`} style={{ color: '#1780C8' }}>{open.email}</a></div>
                {open.phone ? <div style={{ marginTop: 2, letterSpacing: '0.04em' }}><a href={`tel:${open.phone.replace(/\s/g, '')}`} style={{ color: '#3F4A6B' }}>{open.phone}</a></div> : null}
              </div>
              <div style={{ width: 40, height: 2, background: '#39B2F8', marginBottom: 24 }}></div>
              {open.bio ? (
                <div style={{ fontSize: 14.5, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{open.bio}</div>
              ) : (
                <div style={{ fontSize: 14.5, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.65 }}>
                  <p style={{ margin: '0 0 14px' }}>Contact {open.name} at PRIME Real Estate, Brokerage to discuss your property plans, the area you are considering and the services you need.</p>
                  <p style={{ margin: 0 }}>Reach {open.name.split(' ')[0]} directly at <a href={`mailto:${open.email}`} style={{ color: '#1780C8', textDecoration: 'none', fontWeight: 500 }}>{open.email}</a>{open.phone ? <> or <a href={`tel:${open.phone.replace(/\s/g, '')}`} style={{ color: '#1780C8', textDecoration: 'none', fontWeight: 500 }}>{open.phone}</a></> : null} for a conversation about your search.</p>
                </div>
              )}
              <button onClick={()=>{const agent=open;go('agents');window.openContactModal({agentEmail:agent.email,subject:"Inquiry for "+agent.name});}} style={{ display: 'inline-block', marginTop: 28, padding: '11px 18px', background: '#1B2562', color: '#fff', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textDecoration: 'none' }}>CONTACT THIS AGENT →</button>
            </div>
          </div>
        </div>
      ) : null}

      <ProtoFooter go={go} />
    </div>
  );
}

function AboutPage({ go }) {
  return (
    <div style={{ background: '#fff' }}>
      <div style={{ background: '#10173F', color: 'rgba(255,255,255,0.6)', padding: '8px 48px', fontSize: 10.5, fontWeight: 600, letterSpacing: '0.18em', display: 'flex', justifyContent: 'space-between' }}>
        <span>SOUTHWESTERN ONTARIO · PRIME REAL ESTATE, BROKERAGE</span>
        <span>JOIN PRIME · {new Date().getFullYear()}</span>
      </div>
      <ProtoNav route="about" go={go} />

      {/* Hero */}
      <section style={{ position: 'relative', height: 580, overflow: 'hidden' }}>
        <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=2400&q=85" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.55)' }} />
        <div style={{ position: 'absolute', left: 64, right: 64, bottom: 80, color: '#fff', maxWidth: 920 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 24 }}>About PRIME · Why we exist</div>
          <h1 style={{ fontSize: 'clamp(2.75rem, 6vw, 5.5rem)', fontWeight: 700, lineHeight: 1.0, letterSpacing: '-0.025em', color: '#fff', margin: '0 0 24px' }}>A brokerage built on three things.</h1>
          <div style={{ width: 120, height: 3, background: '#39B2F8' }}></div>
        </div>
      </section>

      {/* Three pillars */}
      <section style={{ padding: '120px 64px', background: '#fff' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 64 }}>
          {[
            { num: 'I', title: 'Compensation', body: 'Discuss the current commission structure, fees and support with PRIME. Request the applicable terms for your review.' },
            { num: 'II', title: 'Cloud', body: 'Explore the systems and tools available to support your business, including customer relationship management and property marketing.' },
            { num: 'III', title: 'Community', body: 'Meet the team and discuss how PRIME supports collaboration, learning and day-to-day client service.' },
          ].map(p => (
            <div key={p.num} id={p.title.toLowerCase()} style={{ borderTop: '2px solid #1B2562', paddingTop: 28, scrollMarginTop: 80 }}>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#1B2562', letterSpacing: '0.04em', marginBottom: 18 }}>{p.num}</div>
              <h3 style={{ fontSize: 28, fontWeight: 700, color: '#1B2562', margin: '0 0 16px', letterSpacing: '-0.015em' }}>{p.title}</h3>
              <p style={{ fontSize: 15.5, fontWeight: 300, color: '#3F4A6B', lineHeight: 1.65, margin: 0 }}>{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Join CTA */}
      <section style={{ padding: '96px 64px', background: '#F5F7FB' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 14 }}>Join PRIME</div>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', fontWeight: 700, letterSpacing: '-0.02em', color: '#1B2562', margin: '0 0 16px', lineHeight: 1.05 }}>Thinking about a switch?</h2>
            <div style={{ width: 60, height: 3, background: '#39B2F8', marginBottom: 24 }}></div>
            <p style={{ fontSize: 16, fontWeight: 300, lineHeight: 1.65, color: '#3F4A6B', maxWidth: '50ch' }}>Start a conversation about your goals, the current compensation terms, tools and support available at PRIME.</p>
          </div>
          <JoinForm />
        </div>
      </section>

      <ProtoFooter go={go} />
    </div>
  );
}

window.AgentsPage = AgentsPage;
window.AboutPage = AboutPage;

// Sprint D audit fix: JoinForm extracted from an IIFE inside AboutPage so
// the hooks don't risk being skipped in any future conditional render.
// Drop in as <JoinForm /> wherever the recruiting flow needs to appear.
function JoinForm(){return <div className="notice"><h3>Explore a career with PRIME.</h3><p>Tell us about your experience and the kind of support you are looking for.</p><button onClick={()=>window.openContactModal({kind:'recruiting',subject:'Recruiting inquiry: joining PRIME'})}>Start a recruiting conversation</button><p><a href="tel:+15194739992">519 473 9992</a></p></div>;}
window.JoinForm = JoinForm;
