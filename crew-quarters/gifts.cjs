'use strict';
const {authenticate}=require('./device-auth.cjs');
const {requireStock}=require('./stock.cjs');
function createGiftService(store){
 return {
 async present({id,profileId,itemId,title='',message=''},actor){
 if(actor?.role!=='teacher'||!actor.id)throw Error('Forbidden');
 if(typeof id!=='string'||! /^[a-zA-Z0-9_-]{1,100}$/.test(id)||typeof title!=='string'||title.length>100||typeof message!=='string'||message.length>500)throw Error('Invalid gift');
 let result;
 await store.update(s=>{
 if(!Object.hasOwn(s.profiles,profileId)||s.profiles[profileId].disabled)throw Error('Unknown or disabled profile');
 const p=s.profiles[profileId];if(!Object.hasOwn(s.catalog||{},itemId))throw Error('Unknown item');
 s.gifts??=[];const prior=s.gifts.find(g=>g.id===id);
 if(prior){if(prior.profileId!==profileId||prior.itemId!==itemId||prior.title!==title||prior.message!==message||prior.teacherId!==actor.id)throw Error('Gift ID conflict');result=prior;return s}
 if(p.inventory.includes(itemId))throw Error('Already owned');
 // Gifts consume the same finite supply as purchases.
 const limit=s.stockLimits?.[itemId]??null;
 const used=s.ledger.filter(x=>x.type==='purchase'&&x.itemId===itemId).length+s.gifts.filter(g=>g.itemId===itemId).length;
 if(limit!==null&&used>=limit)throw Error('Sold out');
 p.inventory.push(itemId);result={id,profileId,itemId,title,message,teacherId:actor.id,createdAt:Date.now(),seen:false};s.gifts.push(result);return s;
 });return result;
 },
 async inbox(secret){const s=await store.read(),a=authenticate(s,secret);if(!a)throw Error('Unauthorized');return (s.gifts||[]).filter(g=>g.profileId===a.profileId).map(({teacherId,profileId,...g})=>g)},
 async acknowledge(secret,id){await store.update(s=>{const a=authenticate(s,secret);if(!a)throw Error('Unauthorized');const g=(s.gifts||[]).find(g=>g.id===id&&g.profileId===a.profileId);if(!g)throw Error('Unknown gift');g.seen=true;return s})}
 };
}
module.exports={createGiftService};
