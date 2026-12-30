import React from 'react';
export default function PrimeMemberPasswordField({isSetup}) {
 const [visible,setVisible]=React.useState(false);
 const [length,setLength]=React.useState(0);
 return <>
 {isSetup&&<p id="member-password-help">At least 8 characters. No capitals, numbers or symbols required. Use a unique password; longer passwords or phrases are safer. You can paste or use your password manager.</p>}
 <label htmlFor="member-password">{isSetup?'Create your password':'Password'}</label>
 <input id="member-password" name="password" type={visible?'text':'password'} required minLength={isSetup?8:undefined} maxLength={128} autoComplete={isSetup?'new-password':'current-password'} autoCapitalize="none" spellCheck={false} aria-describedby={isSetup?'member-password-help member-password-length':undefined} onInput={e=>setLength(e.currentTarget.value.length)}/>
 <button type="button" aria-controls="member-password" aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>{visible?'Hide password':'Show password'}</button>
 {isSetup&&<p id="member-password-length" role="status">{length===0?'You can paste a password or use autofill.':length<8?`${8-length} more characters needed.`:'Minimum length met.'}</p>}
 </>;
}
