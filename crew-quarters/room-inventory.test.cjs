'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createUniverse}=require('./universe-service.cjs');
test('room inventory includes gifted decor but excludes wardrobe items',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-room-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const u=createUniverse(path.join(dir,'state.json')),teacher={role:'teacher',id:'t'};
 const p=await u.management.create('Crew member',teacher),token=await u.management.activation(p.id,teacher),device=await u.accounts.activate(token);
 const decor=await u.catalog.save(null,{name:'Comet lamp',category:'decor',assetId:'lamp',price:0,enabled:true,distribution:'gift'},null,teacher);
 const outfit=await u.catalog.save(null,{name:'Uniform',category:'outfit',assetId:'uniform',price:0,enabled:true,distribution:'gift'},null,teacher);
 await u.gifts.present({id:'g1',profileId:p.id,itemId:decor.id},teacher);
 await u.gifts.present({id:'g2',profileId:p.id,itemId:outfit.id},teacher);
 const wardrobe=await u.wardrobe.list(device);
 assert.deepEqual(wardrobe.roomItems.map(x=>x.id),[decor.id]);
 assert.deepEqual(wardrobe.items.map(x=>x.id),[outfit.id]);
 await u.room.save(device,[{itemId:decor.id,x:.5,y:.55}]);
 await assert.rejects(u.room.save(device,[{itemId:outfit.id,x:.5,y:.55}]),/Not room decor/);
});
