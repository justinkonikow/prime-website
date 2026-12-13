import { showingMessage, localDateValue } from '../lib/showing-request.mjs';
// Shared chrome for the prototype.
function ProtoNav({route,go}) {
 const [open,setOpen]=React.useState(false);
 const menuButton=React.useRef(null);
 React.useEffect(()=>{setOpen(false);},[route]);
 const closeOnEscape=e=>{if(e.key==='Escape'&&open){e.preventDefault();setOpen(false);menuButton.current?.focus();}};
 const items=[['home','Home'],['listings','Listings'],['atlas','Communities'],['brief','Market Insights'],['playbook','Sellers'],['vow','Property Portal'],['agents','Our Team'],['about','Join PRIME']];
 const link=(e,k)=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();setOpen(false);go(k);}};
 return <><nav className="prime-nav" aria-label="Main navigation" onKeyDown={closeOnEscape}><a href="/" onClick={e=>link(e,'home')} aria-label="PRIME Real Estate home"><img src="/shared/assets/prime-logo-navy.png" alt="PRIME Real Estate"/></a><button className="menu-toggle" ref={menuButton} aria-controls="primary-navigation-links" aria-label="Toggle navigation" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>Menu</button><div id="primary-navigation-links" className={'nav-links '+(open?'open':'')}>{items.map(([k,label])=><a key={k} href={routeUrl(k)} aria-current={route===k?'page':undefined} onClick={e=>link(e,k)}>{label}</a>)}<a className="button" href="/home-valuation" onClick={e=>link(e,'valuation')}>Home valuation</a></div></nav><span id="main" tabIndex="-1"/></>;
}

// Sticky mobile bottom action bar, only visible at narrow widths.
function ProtoMobileBar({ go }) {
  const items = [
    { k: 'home',     l: 'Home',   icon: 'M3 11l9-8 9 8M5 9.5V21h14V9.5' },
    { k: 'listings', l: 'Browse', icon: 'M4 6h16M4 12h16M4 18h16' },
    { k: 'vow',      l: 'MLS',    icon: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.5-4.5' },
    { k: 'valuation',l: 'Sell',   icon: 'M3 21V8l9-5 9 5v13M9 21v-7h6v7' },
    { k: 'agents',   l: 'Agents', icon: 'M4 21v-2a4 4 0 014-4h4a4 4 0 014 4v2M10 11a4 4 0 100-8 4 4 0 000 8z' },
  ];
  return (
    <>
      <style>{`
        .proto-mobile-bar { display: none; }
        @media (max-width: 760px) {
          .proto-mobile-bar { display: flex; }
        }
      `}</style>
      <nav className="proto-mobile-bar" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#fff', borderTop: '2px solid #39B2F8', boxShadow: '0 -4px 16px rgba(16,23,63,0.10)', padding: '8px 4px', justifyContent: 'space-around', zIndex: 100 }}>
        {items.map(it => (
          <button key={it.k} onClick={() => go(it.k)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '6px 4px', background: 'transparent', border: 'none', fontFamily: 'inherit', cursor: 'pointer' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1B2562" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={it.icon} /></svg>
            <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.08em', color: '#1B2562', textTransform: 'uppercase' }}>{it.l}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

function ProtoFooter({ go, memberWorkspace = false }) {
  const navTo = (event, route, hash) => { if (event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&typeof go === 'function') {event.preventDefault();go(route, null, undefined, hash);} };
  // Footer link → route mapping. Items aren't real pages on every row
  // (e.g. "Saved searches" lives inside VOW); we route them to the
  // nearest available destination so every link is alive. The third
  // tuple element is an optional scroll-anchor id within the route
  // (Sprint C audit fix — lets the About pillars deep-link).
  const SECTIONS = [
    ['Buy', [
      ['Listings',         'listings'],
      ['Saved searches',   'vow'],
      ['New homes & developments', 'developments'],
      ['Communities',      'atlas'],
    ]],
    ['Sell', [
      ['Home valuation',     'valuation'],
      ["Seller's playbook",  'playbook'],
      ['Property search portal', 'vow'],
    ]],
    ['Join', [
      ['Why PRIME',       'about'],
      ['Agent sold search', 'member'],
      ['Compensation',    'about', 'compensation'],
      ['Cloud',           'about', 'cloud'],
      ['Community',       'about', 'community'],
    ]],
    ['Read', [
      ['Market Insights', 'brief'],
      ['PRIME blog', 'blog'],
      ['Contact PRIME', 'contact'],['Privacy policy','privacy'],
    ]],
  ];
  return (
    <footer style={{ background: '#10173F', color: 'rgba(255,255,255,0.7)', padding: '64px 48px 28px', fontFamily: 'Avenir, sans-serif' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr 1fr', gap: 40, marginBottom: 48 }}>
        <div>
          <img src="/shared/assets/prime-logo-white.png" alt="PRIME Real Estate Brokerage" style={{ height: 48, marginBottom: 16 }} />
          <p style={{ fontSize: 13, fontWeight: 300, lineHeight: 1.6, color: 'rgba(255,255,255,0.6)', maxWidth: '32ch', margin: 0 }}>PRIME Real Estate, Brokerage. Serving property buyers and sellers in southwestern Ontario. Contact our team to discuss your area and requirements.</p>
        </div>
        {SECTIONS.map(([h, ls]) => (
          <div key={h}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#39B2F8', marginBottom: 14 }}>{h}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ls.map(([label, route, hash]) => (
                <a key={label} href={routeUrl(route,null,null,hash)} onClick={event => navTo(event, route, hash)} style={{ fontSize: 13, fontWeight: 300, color: 'rgba(255,255,255,0.75)', textDecoration: 'none', cursor: 'pointer' }}>{label}</a>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="footer-reco-notice" style={{fontSize:12, lineHeight:1.6, color:"rgba(255,255,255,0.85)"}}><a href="https://infoguide.reco.on.ca/" target="_blank" rel="noopener noreferrer" style={{color:"#fff"}}>Read the RECO Information Guide</a> to understand working with a real estate agent. An inquiry does not create a representation agreement.</p><div style={{ height: 2, background: '#39B2F8', marginBottom: 20 }}></div>

      {/* TRREB / MLS attribution. Required across every public page that
         surfaces MLS data (per the TRREB MLS Data Feed Agreement and the
         "deemed reliable but not guaranteed" disclaimer rule). */}
      <div style={{ paddingBottom: 20, marginBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#39B2F8', textTransform: 'uppercase', marginBottom: 10 }}>MLS® data · deemed reliable but not guaranteed</div>
        <p style={{ fontSize: 11.5, fontWeight: 300, lineHeight: 1.55, color: 'rgba(255,255,255,0.55)', margin: 0, maxWidth: '90ch' }}>
          {memberWorkspace ? 'Member use is restricted to authorized residential brokerage services for assigned Consumers under the applicable agreement and current service-case permissions. No general or commercial research, AI use or redistribution is authorized. Listing information is courtesy of the listing brokerage. Information is deemed reliable but is not guaranteed accurate by PROPTX. All rights reserved.' : 'The information provided herein must only be used by consumers that have a bona fide interest in the purchase, sale or lease of real estate and may not be used for any commercial purpose or any other purpose. Listing information is courtesy of the listing brokerage. Information deemed reliable but not guaranteed accurate by the Toronto Regional Real Estate Board. For property history or detailed market information, contact a PRIME agent. © Toronto Regional Real Estate Board. All rights reserved.'}
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 500, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)' }}>
        <span>primebrokerage.ca · <a href="tel:+15194739992" style={{color:"inherit"}}>519 473 9992</a> · <a href="mailto:info@primebrokerage.ca" style={{color:"inherit"}}>info@primebrokerage.ca</a></span>
        <span>© {new Date().getFullYear()} PRIME Real Estate Brokerage</span>
      </div>
    </footer>
  );
}

// MLS disclosure banner — required prominently on every page that surfaces
// VOW Datafeed content. The PROPTX VOW Data Feed Agreement (May 2026 edition)
// requires two notices on the VOW:
//   6.3(i) "deemed reliable but is not guaranteed accurate"
//   6.3(k) "bona fide interest in the purchase, sale, or lease of real estate"
// Footer-only placement was failing the spirit of "prominently posted"
// (Article 6.3(k)). This component is consumed by the Listings rail, the
// listings search page, and the per-listing detail page.
function MLSDisclosureBanner({ tone = 'light', compact = false }) {
  const isLight = tone === 'light';
  return (
    <div style={{
      background: isLight ? '#F5F7FB' : 'rgba(255,255,255,0.06)',
      borderTop: isLight ? '1px solid #E8EDF5' : '1px solid rgba(57,178,248,0.18)',
      borderBottom: isLight ? '1px solid #E8EDF5' : '1px solid rgba(57,178,248,0.18)',
      color: isLight ? '#3F4A6B' : 'rgba(255,255,255,0.78)',
      padding: compact ? '10px 48px' : '14px 48px',
      fontSize: 11.5,
      fontWeight: 400,
      lineHeight: 1.55,
      letterSpacing: '0.01em',
      display: 'flex',
      alignItems: 'center',
      gap: 18,
      flexWrap: 'wrap',
    }}>
      <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#1780C8', padding: '3px 8px', background: 'rgba(57,178,248,0.10)', border: '1px solid rgba(57,178,248,0.25)', flexShrink: 0 }}>MLS® · TRREB</span>
      <span style={{ flex: 1, minWidth: 280 }}>
        Information herein is deemed reliable but is not guaranteed accurate by the Toronto Regional Real Estate Board. This site may only be used by consumers that have a bona fide interest in the purchase, sale, or lease of real estate and may not be used for any commercial or other purpose.
      </span>
    </div>
  );
}

window.ProtoNav = ProtoNav;
window.ProtoMobileBar = ProtoMobileBar;
window.ProtoFooter = ProtoFooter;
window.MLSDisclosureBanner = MLSDisclosureBanner;

// ============================================================
// ContactModal — single shared inquiry surface wired to every CTA
// that previously had no onClick (Sprint B audit). Pages dispatch
// `window.openContactModal({ subject, listing, kind })` and the
// modal mounts at App root, capturing email + optional note + the
// listing context. Submission uses the server delivery queue for CRM and inbox notification
// and shows the accepted or queued confirmation state.
//
// kind drives copy variants:
//   showing      — "Book a showing"
//   info         — "Request photos & floor plan"
//   walkthrough  — "Book a 30-min valuation walkthrough"
//   pdf          — "Email me the PDF report"
//   save         — "Save listing"
//   note         — "Add a private note"
//   request      — "Request showing" (VOW detail)
//   contact      — generic fallback
// ============================================================
function ContactModal() {
 const [state,setState]=React.useState(null),[form,setForm]=React.useState({name:'',email:'',phone:'',message:'',city:'',intent:'general',asset:'residential',preferredDate:'',preferredPeriod:'',tourFormat:'',consent:false,dealsOptIn:false}),[busy,setBusy]=React.useState(false),[result,setResult]=React.useState(null);
 const dialog=React.useRef(null),previous=React.useRef(null),requestVersion=React.useRef(0);
 const close=()=>{requestVersion.current++;setBusy(false);setResult(null);setState(null);if(previous.current?.isConnected)previous.current.focus();else document.getElementById('main')?.focus();};
 React.useEffect(()=>{const onOpen=e=>{requestVersion.current++;setBusy(false);previous.current=document.activeElement;setState(e.detail||{});const opts=e.detail||{};setForm({name:'',email:'',phone:'',message:opts.message||'',city:opts.city||opts.listing?.cityRaw||'',intent:opts.intent||(['walkthrough','seller'].includes(opts.kind)?'sell':opts.kind==='recruiting'?'recruiting':opts.listing?(/lease|rent/i.test(opts.listing.transactionType||'')?'rent':'buy'):'general'),asset:opts.asset||opts.listing?.assetClass||'residential',preferredDate:'',preferredPeriod:'',tourFormat:'',consent:false,dealsOptIn:false});setResult(null);};window.addEventListener('prime:contact',onOpen);return()=>{requestVersion.current++;window.removeEventListener('prime:contact',onOpen);};},[]);
 React.useEffect(()=>{if(!state)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current?.querySelector('input')?.focus();const key=e=>{if(e.key==='Escape')close();if(e.key==='Tab'){const nodes=[...dialog.current.querySelectorAll('button:not(:disabled),input,textarea,select,a[href]')];const first=nodes[0],last=nodes[nodes.length-1];if(!first||!last)return;if(!dialog.current.contains(document.activeElement)){e.preventDefault();(e.shiftKey?last:first).focus();}else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};document.addEventListener('keydown',key);return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',key);};},[state]);
 React.useEffect(()=>{if(state&&result?.ok)dialog.current?.querySelector('button:not(:disabled)')?.focus();},[state,result?.ok]);
 if(!state)return null;
 const offersNewsletter=!!state.listing || ['showing','info'].includes(state.kind);
 const title=state.kind==='showing'?'Request a showing':state.kind==='walkthrough'?'Request a home valuation':'Talk to PRIME';
 const submit=async e=>{e.preventDefault();const version=++requestVersion.current;setBusy(true);setResult(null);try{const data=await submitInquiry({...form,dealsOptIn:offersNewsletter&&form.dealsOptIn,message:state.kind==='showing'?showingMessage(form):form.message,kind:state.kind||'contact',subject:state.subject||title,listingId:state.listing?.mlsNumber||state.listing?.id,listingAddr:state.listing?.addr,propertyAddress:state.propertyAddress,agentEmail:state.agentEmail,campaign:window.primeCampaign||{},sourcePage:location.pathname+location.search});if(version!==requestVersion.current)return;setResult(data);}catch(e){if(version===requestVersion.current)setResult({ok:false,error:e.message});}finally{if(version===requestVersion.current)setBusy(false);}};
 return <div className="modal-backdrop" onClick={close}><div className="contact-dialog" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="inquiry-title" onClick={e=>e.stopPropagation()}><button className="modal-close secondary" aria-label="Close inquiry" onClick={close}>×</button><div className="eyebrow">PRIME Real Estate</div><h2 id="inquiry-title">{title}</h2>{state.subject&&<p>{state.subject}</p>}{state.listing&&<p>{state.listing.addr}</p>}{result?.ok?<div role="status"><h3>{result.testOnly?'Test inquiry completed':'Inquiry received'}</h3><p>{result.testOnly?'This is a local test. No inquiry was sent to PRIME.':result.queued?'Your inquiry is saved and awaiting delivery. If your request is urgent, call 519 473 9992.':'Thank you. Your inquiry has been sent to PRIME, and our team will follow up.'}</p><small>Reference: {result.reference}</small>{!result.testOnly&&result.newsletter?.state==='requested_not_confirmed'&&<p>Your Deals of the Week request is saved. This does not confirm a subscription.</p>}{!result.testOnly&&form.dealsOptIn&&result.newsletter?.state==='not_saved'&&<p>Your inquiry was received, but the newsletter request could not be saved. You can <a href="https://eepurl.com/gJG44v">choose your newsletters here</a>.</p>}<p><button onClick={close}>Close</button></p></div>:<form onSubmit={submit}><label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={160} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Email address<input name="email" type="email" autoComplete="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Phone (optional)<input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>{!['walkthrough','seller','recruiting'].includes(state.kind)&&<label>I'm interested in<select value={form.intent} onChange={e=>setForm({...form,intent:e.target.value})}><option value="general">A general conversation</option><option value="buy">Buying a property</option><option value="sell">Selling a property</option><option value="rent">Renting or leasing</option><option value="invest">Investing</option></select></label>}{!state.listing&&<><label>Property category<select value={form.asset} onChange={e=>setForm({...form,asset:e.target.value})}><option value="residential">Residential</option><option value="commercial">Commercial</option><option value="farm">Farm / rural</option><option value="land">Land</option><option value="recreational">Cottage / recreational</option></select></label><label>City or area (optional)<input name="city" maxLength={120} value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label></>}{state.kind==='showing'&&<fieldset><legend>Showing preferences (optional)</legend><p>This is a request. PRIME will confirm availability and the appointment with you.</p><label>Preferred date<input type="date" min={localDateValue()} value={form.preferredDate} onChange={e=>setForm({...form,preferredDate:e.target.value})}/></label><label>Preferred time of day<select value={form.preferredPeriod} onChange={e=>setForm({...form,preferredPeriod:e.target.value})}><option value="">Flexible</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></label><label>Preferred tour format<select value={form.tourFormat} onChange={e=>setForm({...form,tourFormat:e.target.value})}><option value="">Flexible</option><option value="person">In person</option><option value="video">Video tour, if available</option></select></label></fieldset>}<label>How can we help?<textarea rows={4} maxLength={state.kind==='showing'?3700:4000} value={form.message} onChange={e=>setForm({...form,message:e.target.value})}/></label><p className="inquiry-privacy">PRIME collects your contact details, inquiry, property interests and campaign information to respond and route your request to the appropriate agent. We use Follow Up Boss and email service providers to handle it. This does not subscribe you to marketing. <a href="/prime-privacy-policy" target="_blank" rel="noopener noreferrer">Privacy notice</a>. Please avoid sensitive financial or identity information.</p><label className="check"><input type="checkbox" required checked={form.consent} onChange={e=>setForm({...form,consent:e.target.checked})}/>I agree to be contacted by PRIME about this inquiry.</label>{offersNewsletter&&<label className="check"><input name="dealsOptIn" type="checkbox" checked={form.dealsOptIn} onChange={e=>setForm({...form,dealsOptIn:e.target.checked})}/>Email me PRIME's Deals of the Week with other property opportunities. I can unsubscribe at any time.</label>}{result?.error&&<p role="alert">{result.error}</p>}<button type="submit" disabled={busy}>{busy?'Sending…':'Send inquiry'}</button><p>Prefer to speak directly? <a href="tel:+15194739992">519 473 9992</a> · <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p></form>}</div></div>;
}

// Keep campaign attribution through in-site navigation without storing contact details.
try {const params=new URLSearchParams(location.search);const incoming=Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_term','utm_content'].map(k=>[k,params.get(k)]).filter(([,v])=>v));window.primeCampaign=Object.keys(incoming).length?incoming:JSON.parse(sessionStorage.getItem('primeCampaign')||'{}');sessionStorage.setItem('primeCampaign',JSON.stringify(window.primeCampaign));} catch {window.primeCampaign={};}
// Helper: pages call this instead of dispatching the event directly.
window.openContactModal = function (opts) {
  window.dispatchEvent(new CustomEvent('prime:contact', { detail: opts || {} }));
};
window.ContactModal = ContactModal;

// ============================================================
// ListingPhoto — img with on-brand placeholder when the source
// hasn't hydrated yet OR fails to load. AMPRE Media calls happen
// after the initial listings render, so cards mount with l.img
// === null for a beat. Without a guard, browsers paint a broken-
// image icon for that beat. This component avoids the flash and
// also falls back to the placeholder on load error.
// ============================================================
function ListingPhoto({ src, alt = '', style, label }) {
  const [errored, setErrored] = React.useState(false);
  // Reset error state when src changes (lets hydration retries take effect).
  React.useEffect(() => { setErrored(false); }, [src]);
  if (!src || errored) {
    return React.createElement('div', {
      style: {
        ...style,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#1B2562',
        color: '#39B2F8',
        fontFamily: 'inherit',
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
      },
    }, label || 'Photo loading');
  }
  return React.createElement('img', {
    src,
    alt,
    style,
    loading: 'lazy',
    onError: () => setErrored(true),
  });
}
window.ListingPhoto = ListingPhoto;

// ============================================================
// Toast — lightweight top-right notification surface. Pages dispatch
// `window.toast("message")` and the toast self-dismisses after 3s.
// Used for Sprint B confirmations on Save Search, Resend Email, etc.
// ============================================================
function PrimeToast() {
  const [toasts, setToasts] = React.useState([]);
  React.useEffect(() => {
    function onToast(e) {
      const msg = (e.detail && e.detail.message) || String(e.detail || '');
      const id = Math.random().toString(36).slice(2);
      setToasts(t => [...t, { id, msg }]);
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
    }
    window.addEventListener('prime:toast', onToast);
    return () => window.removeEventListener('prime:toast', onToast);
  }, []);
  if (!toasts.length) return null;
  return (
    <div style={{ position: 'fixed', top: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} role="status" style={{ background: '#1B2562', color: '#fff', padding: '12px 18px', boxShadow: '0 8px 24px rgba(16,23,63,0.32)', borderLeft: '3px solid #39B2F8', fontSize: 13, fontWeight: 500, letterSpacing: '0.02em', maxWidth: 340, animation: 'primeToastIn 200ms cubic-bezier(0.32, 0.08, 0.24, 1)' }}>{t.msg}</div>
      ))}
      <style>{`@keyframes primeToastIn { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>
    </div>
  );
}
window.toast = function (message) { window.dispatchEvent(new CustomEvent('prime:toast', { detail: { message } })); };
window.PrimeToast = PrimeToast;
