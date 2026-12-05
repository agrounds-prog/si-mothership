'use strict';
const {authenticate}=require('./device-auth.cjs');
function createWardrobe(store){
 function student(s,secret){const a=authenticate(s,secret);if(!a)throw Error('Unauthorized');return s.profiles[a.profileId]}
 return {
 async list(secret){const s=await store.read(),p=student(s,secret);return {roomItems:p.inventory.filter(id=>['furniture','decor'].includes(s.catalog?.[id]?.category)).map(id=>({id,...s.catalog[id]})),equipped:p.equipped||{},items:p.inventory.filter(id=>['outfit','accessory','pet'].includes(s.catalog?.[id]?.category)).map(id=>({id,...s.catalog[id]})),awards:(s.gifts||[]).filter(g=>g.profileId===p.id).map(g=>({id:g.id,itemId:g.itemId,title:g.title,message:g.message,createdAt:g.createdAt,seen:g.seen,assetId:s.catalog?.[g.itemId]?.assetId}))}},
 async equip(secret,slot,itemId){if(!['outfit','accessory','pet'].includes(slot))throw Error('Invalid slot');let result;await store.update(s=>{const p=student(s,secret);if(itemId!==null&&(!p.inventory.includes(itemId)||s.catalog?.[itemId]?.category!==slot))throw Error('Item unavailable');p.equipped??={};if(itemId===null)delete p.equipped[slot];else p.equipped[slot]=itemId;result=p.equipped;return s});return result}
 };
}
module.exports={createWardrobe};
