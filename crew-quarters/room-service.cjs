'use strict';
const {authenticate}=require('./device-auth.cjs');
function createRoomService(store,catalog){
 return {async save(secret,items){
 if(!Array.isArray(items)||items.length>40)throw Error('Invalid room');
 let result;
 await store.update(s=>{
 const actor=authenticate(s,secret);if(!actor)throw Error('Unauthorized');
 const p=s.profiles[actor.profileId],seen=new Set(),activeCatalog=s.catalog||catalog||{};
 const clean=items.map(item=>{
 if(!item||typeof item.itemId!=='string'||!Object.hasOwn(activeCatalog,item.itemId)||!p.inventory.includes(item.itemId)||seen.has(item.itemId))throw Error('Item unavailable');
 const def=activeCatalog[item.itemId];if(def.category!=='furniture'&&def.category!=='decor')throw Error('Not room decor');
 if(!Number.isFinite(item.x)||!Number.isFinite(item.y)||item.x<0||item.x>1||item.y<0||item.y>1)throw Error('Invalid position');
 seen.add(item.itemId);return {itemId:item.itemId,x:item.x,y:item.y};
 });
 p.room={...p.room,items:clean};result=p.room;return s;
 });return result;
 }};
}
module.exports={createRoomService};
