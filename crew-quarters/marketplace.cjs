'use strict';
const {authenticate}=require('./device-auth.cjs');
const {transact}=require('./economy.cjs');
const {availability,setLimit,requireStock}=require('./stock.cjs');
function createMarketplace(store,catalog){
 function actor(s,secret){const a=authenticate(s,secret);if(!a)throw Error('Unauthorized');return {...a,id:a.profileId}}
 return {
 async browse(secret){const s=await store.read(),a=actor(s,secret),p=s.profiles[a.profileId];return {balance:p.balance,items:Object.entries(s.catalog||catalog||{}).filter(([id,v])=>v.enabled&&(!v.distribution||v.distribution==='marketplace')&&Number.isSafeInteger(v.price)&&v.price>=0).map(([id,v])=>({id,name:v.name,category:v.category,roomType:v.roomType||null,assetId:v.assetId,price:v.price,owned:p.inventory.includes(id),affordable:p.balance>=v.price,...availability(s,id)}))}},
 async setAvailability(id,limit,teacher){const s=await store.update(s=>setLimit(s,id,limit,s.catalog||catalog||{},teacher));return availability(s,id)},
 async purchase(secret,itemId,transactionId){let id;const s=await store.update(s=>{const a=actor(s,secret);id=a.profileId;const activeCatalog=s.catalog||catalog||{};const item=activeCatalog[itemId];if(item?.distribution&&item.distribution!=='marketplace')throw Error('Teacher exclusive');requireStock(s,itemId,transactionId);return transact(s,{id:transactionId,type:'purchase',profileId:id,itemId},activeCatalog,a)});return {balance:s.profiles[id].balance,inventory:s.profiles[id].inventory}}
 };
}
module.exports={createMarketplace};
