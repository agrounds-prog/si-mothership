const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createUniverse}=require('./universe-service.cjs');
test('complete crew universe lifecycle',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-universe-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'state.json'),u=createUniverse(file),teacher={role:'teacher',id:'teacher'};
 const p=await u.management.create('Demo',teacher),secret=await u.accounts.activate(await u.management.activation(p.id,teacher));
 await u.management.award(p.id,100,'credits',teacher);
 const lamp=await u.catalog.save(null,{name:'Lamp',category:'decor',price:25,enabled:true,assetId:'lamp'},10,teacher);
 const trophy=await u.catalog.save(null,{name:'Teamwork',category:'decor',price:0,enabled:true,assetId:'trophy',distribution:'award'},1,teacher);
 await u.market.purchase(secret,lamp.id,'purchase');
 await u.gifts.present({id:'award',profileId:p.id,itemId:trophy.id,title:'Teamwork'},teacher);
 await u.room.save(secret,[{itemId:lamp.id,x:.2,y:.7},{itemId:trophy.id,x:.8,y:.3}]);
 const restarted=createUniverse(file),me=await restarted.accounts.me(secret);
 assert.equal(me.balance,75);assert.equal(me.room.items.length,2);assert.equal((await restarted.wardrobe.list(secret)).awards.length,1);assert.ok((await restarted.market.browse(secret)).items.some(x=>x.id===lamp.id));
});
