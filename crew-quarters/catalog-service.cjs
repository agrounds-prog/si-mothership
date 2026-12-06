'use strict';
const {randomUUID}=require('node:crypto');
const {setLimit,availability}=require('./stock.cjs');
const distributionModes=new Set(['marketplace','gift','award']);
const categories=new Set(['furniture','decor','outfit','pet','accessory']);
const roomTypes=new Set(['seating','tables','beds','storage','lighting','wall-art','rugs','electronics','plants','pets']);
function createCatalogService(store){
 function teacher(a){if(a?.role!=='teacher'||!a.id)throw Error('Forbidden')}
 function clean(v){if(!v||typeof v.name!=='string'||!v.name.trim()||v.name.length>80||!categories.has(v.category)||!Number.isSafeInteger(v.price)||v.price<0||typeof v.enabled!=='boolean'||typeof v.assetId!=='string'||! /^[a-zA-Z0-9_-]{1,100}$/.test(v.assetId))throw Error('Invalid asset metadata');if(v.distribution!==undefined&&!distributionModes.has(v.distribution))throw Error('Invalid distribution');if(v.roomType!==undefined&&!roomTypes.has(v.roomType))throw Error('Invalid room category');return {distribution:v.distribution||'marketplace',name:v.name.trim(),category:v.category,roomType:v.roomType||null,price:v.price,enabled:v.enabled,assetId:v.assetId}}
 return {
 async list(actor){teacher(actor);const s=await store.read();return Object.entries(s.catalog||{}).map(([id,v])=>({id,...v,...availability(s,id)}))},
 async save(id,metadata,limit,actor){teacher(actor);const item=clean(metadata);let key=id||randomUUID();const s=await store.update(s=>{s.catalog??={};if(id&&!Object.hasOwn(s.catalog,id))throw Error('Unknown item');if(id&&s.ledger.some(x=>x.type==='purchase'&&x.itemId===id)&&(s.catalog[id].category!==item.category||s.catalog[id].assetId!==item.assetId))throw Error('Owned asset identity cannot change');s.catalog[key]=item;return setLimit(s,key,limit,s.catalog,actor)});return {id:key,...s.catalog[key],...availability(s,key)}}
 };
}
module.exports={createCatalogService};
