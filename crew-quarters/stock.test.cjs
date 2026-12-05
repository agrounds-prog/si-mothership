const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createAccountService}=require('./account-service.cjs'),{createMarketplace}=require('./marketplace.cjs');
test('one of a kind stock cannot oversell and can be restocked',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-stock-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const store=createStore(path.join(dir,'state.json')),a=createAccountService(store),teacher={role:'teacher',id:'teacher'};
 const p=await a.create('One',teacher),q=await a.create('Two',teacher),x=await a.activate(await a.issueActivation(p.id,teacher)),y=await a.activate(await a.issueActivation(q.id,teacher));
 const m=createMarketplace(store,{rare:{name:'Rare',price:0,enabled:true,category:'decor'}});
 await assert.rejects(m.setAvailability('rare',1,{role:'student',id:p.id}));
 await m.setAvailability('rare',1,teacher);
 const results=await Promise.allSettled([m.purchase(x,'rare','buy-x'),m.purchase(y,'rare','buy-y')]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 assert.equal((await m.browse(x)).items[0].remaining,0);
 const winner=results[0].status==='fulfilled';await m.purchase(winner?x:y,'rare',winner?'buy-x':'buy-y');
 await assert.rejects(m.setAvailability('rare',0,teacher));
 await m.setAvailability('rare',2,teacher);await m.purchase(winner?y:x,'rare',winner?'buy-y':'buy-x');
 assert.equal((await m.browse(x)).items[0].remaining,0);
 await m.setAvailability('rare',null,teacher);assert.equal((await m.browse(x)).items[0].remaining,null);
});
