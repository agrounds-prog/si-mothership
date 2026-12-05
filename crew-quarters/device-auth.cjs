'use strict';
const {randomBytes,createHash}=require('node:crypto');
const token=()=>randomBytes(32).toString('base64url');
const digest=t=>createHash('sha256').update(t).digest('hex');
function issue(state,profileId,actor,now=Date.now()){
 if(actor?.role!=='teacher'||!state.profiles[profileId]||state.profiles[profileId].disabled)throw Error('Unauthorized');
 const secret=token();state.activations??={};
 for(const [key,a] of Object.entries(state.activations))if(a.profileId===profileId||a.expires<=now)delete state.activations[key];
 state.activations[digest(secret)]={profileId,expires:now+86400000};return secret;
}
function redeem(state,secret,now=Date.now()){
 if(typeof secret!=='string'||secret.length!==43)throw Error('Invalid activation');
 const key=digest(secret),a=state.activations?.[key];
 if(!a||a.expires<=now||!state.profiles[a.profileId]||state.profiles[a.profileId].disabled)throw Error('Invalid activation');
 delete state.activations[key];const session=token();state.devices??={};
 state.devices[digest(session)]={profileId:a.profileId,expires:now+30*86400000};return session;
}
function authenticate(state,secret,now=Date.now()){
 if(typeof secret!=='string'||secret.length!==43)return null;
 const d=state.devices?.[digest(secret)];
 return d&&d.expires>now&&state.profiles[d.profileId]&&!state.profiles[d.profileId].disabled?{role:'student',profileId:d.profileId}:null;
}
function revokeAll(state,profileId,actor){
 if(actor?.role!=='teacher')throw Error('Unauthorized');
 for(const collection of [state.devices,state.activations])for(const [key,d] of Object.entries(collection||{}))if(d.profileId===profileId)delete collection[key];
}
module.exports={issue,redeem,authenticate,revokeAll};
