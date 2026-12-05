const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createAccountService}=require('./account-service.cjs'),{createGroupAwards}=require('./group-awards.cjs'),{createCatalogService}=require('./catalog-service.cjs'),{createMarketplace}=require('./marketplace.cjs');
test('group awards are private, exclusive and retry safe',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-group-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const store=createStore(path.join(dir,'state.json')),a=createAccountService(store),teacher={role:'teacher',id:'teacher'},c=createCatalogService(store);
 const p=await a.create('One',teacher),q=await a.create('Two',teacher),secret=await a.activate(await a.issueActivation(p.id,teacher));
 const item=await c.save(null,{name:'Teamwork',category:'decor',price:0,enabled:true,assetId:'trophy',distribution:'award'},2,teacher);
 const market=createMarketplace(store,(await store.read()).catalog);
 assert.equal((await market.browse(secret)).items.length,0);await assert.rejects(market.purchase(secret,item.id,'purchase'));
 const g=createGroupAwards(store),cmd={id:'group1',profileIds:[p.id,q.id,p.id],itemId:item.id,title:'Teamwork'};
 assert.equal((await g.present(cmd,teacher)).filter(r=>r.status==='delivered').length,2);
 assert.equal((await g.present(cmd,teacher)).filter(r=>r.status==='delivered').length,2);
 assert.equal((await store.read()).gifts.length,2);
});
