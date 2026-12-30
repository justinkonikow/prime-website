import React from 'react';
import {requestMember as request} from './member-request.mjs';
import MemberPasswordField from './MemberPasswordField.jsx';
import PortalSoldSearch from './PortalSoldSearch.jsx';
import {confirmPortalSignOut} from './portal-signout.mjs';
// Separate Member screen; configured API remains disabled without bounded approval.
export default function MemberWorkspace(){
 const [state,setState]=React.useState(null),[cases,setCases]=React.useState([]),[selected,setSelected]=React.useState(''),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),[invite,setInvite]=React.useState('');
 const [ack,setAck]=React.useState(false);
 const [signOutPending,setSignOutPending]=React.useState(false);
 const [casesLoading,setCasesLoading]=React.useState(false),[casesError,setCasesError]=React.useState('');
 const requestVersion=React.useRef(0);
 async function loadCases(version=++requestVersion.current){
  setCases([]);setSelected('');setCasesError('');setCasesLoading(true);
  try {
   const data=await request('cases');
   if(version!==requestVersion.current)return;
   if(!Array.isArray(data?.cases)||data.cases.some(c=>!c||typeof c.caseId!=='string'||!Array.isArray(c.cities)||!c.cities.length||c.cities.some(city=>typeof city!=='string')))throw Error('Assigned cases returned an invalid response. Please retry.');
   setCases(data.cases);
   if(data.cases.length===1)setSelected(data.cases[0].caseId);
  }catch(e){if(version===requestVersion.current)setCasesError(e.message||'Assigned cases are unavailable. Please retry.');}
  finally{if(version===requestVersion.current)setCasesLoading(false);}
 }
 async function refresh(){
  const version=++requestVersion.current;
  setCases([]);setSelected('');setCasesError('');setCasesLoading(false);
  try {
   const status=await request('status');
   if(version!==requestVersion.current)return;
   setState(status);
   if(status.signedIn)await loadCases(version);
  }catch(e){if(version===requestVersion.current)throw e;}
 }
 React.useEffect(()=>{const params=new URLSearchParams(window.location.hash.slice(1)),value=params.get('memberInvite');if(value){setInvite(value);window.history.replaceState(null,'',window.location.pathname+window.location.search);}refresh().catch(e=>setError(e.message));return()=>{requestVersion.current++;};},[]);
 async function submit(event){event.preventDefault();const form=event.currentTarget,wasInvitation=!!invite;setBusy(true);setError('');try{const fields=new FormData(form);if(invite){await request('redeem',{token:invite,password:fields.get('password'),acknowledgementVersion:ack?state.acknowledgement.version:''});setInvite('');setAck(false);}else await request('login',{email:fields.get('email'),password:fields.get('password')});await refresh();}catch(e){if(wasInvitation&&e.status===403){setInvite('');setAck(false);setError('This invitation is no longer available. Contact info@primebrokerage.ca for a fresh invitation when you are ready to complete setup. Invitation links last 30 minutes. If you already set your password, sign in below.');}else setError(e.message);}finally{const password=form.elements.namedItem('password');if(password)password.value='';setBusy(false);}}
 async function expired(){setCases([]);setSelected('');setState(null);await refresh();}
 async function logout(){requestVersion.current++;setCasesLoading(false);setBusy(true);setError('');try{await confirmPortalSignOut(()=>request('logout',{}),()=>{setSignOutPending(true);setCases([]);setSelected('');},()=>{setState(v=>v?{...v,signedIn:false}:v);setSignOutPending(false);});}catch{setError('Research is hidden, but server sign-out could not be confirmed. Retry sign-out before leaving this device.');}finally{setBusy(false);}}
 return <main className="page narrow portal-page member-workspace"><div className="eyebrow">PRIME Member workspace</div><h1>{state?.signedIn?"Sold search":"Agent sign in"}</h1>{!state?.signedIn&&<p>Sign in to search sold homes for your approved residential client work.</p>}
 {error&&<p role="alert">{error}</p>}
 {signOutPending&&<section className="notice"><p>Research is hidden while sign-out is confirmed.</p><button disabled={busy} onClick={logout}>{busy?'Signing out…':'Retry sign-out'}</button></section>}
 {!state&&error&&!signOutPending&&<button disabled={busy} onClick={()=>{setError('');refresh().catch(e=>setError(e.message));}}>Retry workspace connection</button>}
 {!state&&!error&&<p role="status">Loading workspace…</p>}
 {state&&!state.enabled&&<section className="notice"><h2>The Member workspace is being prepared.</h2><p>Staff sign-in and sold research are not enabled in this preview. Contact PRIME for help.</p></section>}
 {state?.enabled&&!state.signedIn&&!signOutPending&&<form onSubmit={submit}>{!invite&&<label>Staff email<input name="email" type="email" required autoComplete="username" maxLength={254}/></label>}
 {invite&&<><h2>Review your Member acknowledgement</h2><p style={{whiteSpace:'pre-wrap'}}>{state.acknowledgement.text}</p><label><input type="checkbox" required checked={ack} onChange={e=>setAck(e.target.checked)}/>I have read and acknowledge this Member access scope.</label></>}
 <MemberPasswordField key={busy?'submitting':'ready'} isSetup={!!invite}/><button disabled={busy}>{busy?'Please wait…':invite?'Set password and continue':'Sign in'}</button>{!invite&&<p>Forgot your password or need a new setup link? <a href="mailto:info@primebrokerage.ca?subject=Agent%20sold-search%20access%20help">Contact PRIME for access help</a>. Your existing access must be checked before a new link is issued.</p>}</form>}
 {state?.enabled&&state.signedIn&&!signOutPending&&<><button disabled={busy} onClick={logout}>Sign out</button>{casesLoading?<p role="status">Loading your approved search access…</p>:casesError?<section><p role="alert">{casesError}</p><button disabled={busy} onClick={()=>loadCases()}>Retry search access</button></section>:cases.length?<>{cases.length===1?<p>Approved search area: <strong>{cases[0].cities.join(', ')}</strong>. Your search is ready below.</p>:<><p>Choose the approved client work for this search. The reference helps distinguish assignments in the same area.</p><label htmlFor="member-service-case">Approved client work</label><select id="member-service-case" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose approved client work</option>{cases.map(c=><option key={c.caseId} value={c.caseId}>{c.cities.join(', ')} · reference {c.caseId}</option>)}</select></>}{selected&&<PortalSoldSearch key={selected} memberCase={cases.find(c=>c.caseId===selected)} onSessionExpired={expired}/>}</>:<p role="status">Your account does not currently have approved sold-search access. Contact PRIME to review access for your residential client work.</p>}</>}
 </main>;
}
