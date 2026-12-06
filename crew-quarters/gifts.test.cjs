const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createAccountService}=require('./account-service.cjs'),{createGiftService}=require('./gifts.cjs'),{createMarketplace}=require('./marketplace.cjs');
test('teacher award arrives privately without charging credits',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-gift-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const store=createStore(path.join(dir,'state.json')),a=createAccountService(store),g=createGiftService(store),teacher={role:'teacher',id:'teacher'};
 const p=await a.create('One',teacher),q=await a.create('Two',teacher),x=await a.activate(await a.issueActivation(p.id,teacher)),y=await a.activate(await a.issueActivation(q.id,teacher));
 const catalog={trophy:{name:'Trophy',category:'decor',enabled:true,price:0}};
 await store.update(s=>({...s,catalog,stockLimits:{trophy:1}}));
 const gift={id:'award-1',profileId:p.id,itemId:'trophy',title:'Great teamwork',message:'Well done!'};
 await assert.rejects(g.present(gift,{role:'student'}));await g.present(gift,teacher);await g.present(gift,teacher);
 assert.equal((await g.inbox(x)).length,1);assert.equal((await g.inbox(y)).length,0);
 assert.ok((await a.me(x)).inventory.includes('trophy'));assert.ok((await a.me(x)).inventory.includes('starter-chair'));assert.equal((await a.me(x)).balance,0);
 const m=createMarketplace(store,catalog);assert.equal((await m.browse(y)).items[0].remaining,0);await assert.rejects(m.purchase(y,'trophy','buy-1'));
 await assert.rejects(g.acknowledge(y,'award-1'));await g.acknowledge(x,'award-1');assert.equal((await g.inbox(x))[0].seen,true);
});
