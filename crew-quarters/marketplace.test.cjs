const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createAccountService}=require('./account-service.cjs'),{createCrewManagement}=require('./crew-management.cjs'),{createMarketplace}=require('./marketplace.cjs');
test('marketplace uses authenticated identity and server prices',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-market-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const store=createStore(path.join(dir,'state.json')),a=createAccountService(store),m=createCrewManagement(store),teacher={role:'teacher',id:'teacher'};
 const p=await a.create('Demo',teacher),q=await a.create('Other',teacher),secret=await a.activate(await a.issueActivation(p.id,teacher)),other=await a.activate(await a.issueActivation(q.id,teacher));
 await m.award(p.id,50,'award-1',teacher);
 const market=createMarketplace(store,{lamp:{name:'Lamp',category:'decor',price:30,enabled:true},chair:{name:'Chair',category:'furniture',price:40,enabled:true},hidden:{price:0,enabled:false}});
 assert.equal((await market.browse(secret)).items.length,2);
 await Promise.all([market.purchase(secret,'lamp','buy-1'),market.purchase(secret,'lamp','buy-1')]);
 assert.equal((await market.browse(secret)).balance,20);
 await assert.rejects(market.purchase(secret,'chair','buy-2'));
 await assert.rejects(market.purchase(other,'lamp','buy-3'));
 await assert.rejects(market.purchase(secret,'hidden','buy-4'));
 await assert.rejects(market.purchase('invalid','lamp','buy-5'));
 assert.ok((await a.me(secret)).inventory.includes('lamp'));assert.ok(!(await a.me(other)).inventory.includes('lamp'));assert.ok((await a.me(other)).inventory.includes('starter-chair'));
});
