// Operator only. Run on the approved host with the reviewed configuration;
// never put this command behind an HTTP endpoint or in application startup.
import {inviteConfiguredMember} from '../lib/member-configuration.mjs';
const [accountId,expectedEmail,confirmation,...extra]=process.argv.slice(2);
if(extra.length||confirmation!=='--confirmed-invitation'){
 console.error('Usage: node scripts/member-invitation.mjs <exact-account-id> <expected-email> --confirmed-invitation');
 process.exitCode=1;
}else{
 try{
  const result=await inviteConfiguredMember({accountId,expectedEmail,confirmedInvitation:true});
  // The engine does not return the invitation token or password.
  console.log(JSON.stringify(result));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
