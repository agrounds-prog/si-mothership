'use strict';
const auth=require('./device-auth.cjs');
const {transact}=require('./economy.cjs');
const {createAccountService}=require('./account-service.cjs');
function createCrewManagement(store){
 const accounts=createAccountService(store);
 function teacher(actor){if(actor?.role!=='teacher'||typeof actor.id!=='string'||!actor.id)throw Error('Forbidden')}
 function profile(s,id){if(!Object.hasOwn(s.profiles,id))throw Error('Unknown profile');return s.profiles[id]}
 return {
 async list(actor){teacher(actor);const s=await store.read();return Object.values(s.profiles).map(p=>({id:p.id,name:p.name,balance:p.balance,disabled:!!p.disabled,devices:Object.values(s.devices||{}).filter(d=>d.profileId===p.id&&d.expires>Date.now()).length}))},
 async create(name,actor){teacher(actor);return accounts.create(name,actor)},
 async activation(id,actor){teacher(actor);return accounts.issueActivation(id,actor)},
 async revoke(id,actor){teacher(actor);return accounts.revoke(id,actor)},
 async setDisabled(id,disabled,actor){teacher(actor);if(typeof disabled!=='boolean')throw Error('Invalid status');await store.update(s=>{profile(s,id).disabled=disabled;if(disabled)auth.revokeAll(s,id,actor);return s})},
 async award(id,amount,transactionId,actor){teacher(actor);const s=await store.update(s=>{if(profile(s,id).disabled)throw Error('Account disabled');return transact(s,{id:transactionId,type:'award',profileId:id,amount},{},actor)});return {id,balance:s.profiles[id].balance}}
 };
}
module.exports={createCrewManagement};
