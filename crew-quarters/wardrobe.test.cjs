const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createAccountService}=require('./account-service.cjs'),{createWardrobe}=require('./wardrobe.cjs');
test('wardrobe permits owned items only and persists selection',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-wardrobe-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'state.json'),store=createStore(file),a=createAccountService(store),teacher={role:'teacher'};
 const p=await a.create('Demo',teacher),secret=await a.activate(await a.issueActivation(p.id,teacher));
 await store.update(s=>{s.catalog={robot:{category:'pet'},hat:{category:'accessory'}};s.profiles[p.id].inventory=['robot'];return s});
 const w=createWardrobe(store);await assert.rejects(w.equip(secret,'accessory','hat'));await assert.rejects(w.equip(secret,'outfit','robot'));await w.equip(secret,'pet','robot');
 assert.equal((await createWardrobe(createStore(file)).list(secret)).equipped.pet,'robot');await w.equip(secret,'pet',null);assert.deepEqual((await w.list(secret)).equipped,{});
});
