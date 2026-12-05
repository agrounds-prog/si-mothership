'use strict';
const auth=require('./device-auth.cjs');
const {enroll,saveAvatar}=require('./profiles.cjs');
const characters=require('./avatar-identity.cjs');
function createAccountService(store){
 async function mutate(fn){let result;await store.update(s=>{result=fn(s);return s});return result}
 function requireStudent(s,secret){const actor=auth.authenticate(s,secret);if(!actor)throw Error('Unauthorized');return actor}
 function character(p){return p.character||{...characters.createCharacter(),mode:p.avatar?'layered':'starter',appearance:p.avatar||{}}}
 function view(p){return {id:p.id,name:p.name,balance:p.balance,inventory:p.inventory,room:p.room,avatar:characters.avatarDescriptor(character(p))}}
 return {
 async create(name,teacher){return mutate(s=>{const next=enroll(s,name,teacher);const id=Object.keys(next.profiles).find(k=>!Object.hasOwn(s.profiles,k));s.profiles=next.profiles;s.profiles[id].character=characters.createCharacter();return {id,name:s.profiles[id].name}})},
 issueActivation:(id,teacher)=>mutate(s=>auth.issue(s,id,teacher)),
 activate:secret=>mutate(s=>auth.redeem(s,secret)),
 revoke:(id,teacher)=>mutate(s=>auth.revokeAll(s,id,teacher)),
 async me(secret){const s=await store.read();return view(s.profiles[requireStudent(s,secret).profileId])},
 saveAppearance:(secret,avatar)=>mutate(s=>{const actor=requireStudent(s,secret),id=actor.profileId;const next=saveAvatar(s,id,avatar,actor);s.profiles=next.profiles;const p=s.profiles[id];p.character={...character(p),mode:'layered',appearance:p.avatar};return view(p)}),
 chooseMode:(secret,mode)=>mutate(s=>{const actor=requireStudent(s,secret),p=s.profiles[actor.profileId];p.character=characters.changeCharacter(character(p),{mode},actor,p.id);return view(p)})
 };
}
module.exports={createAccountService};
