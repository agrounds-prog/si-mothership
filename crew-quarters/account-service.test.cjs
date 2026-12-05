const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createAccountService}=require('./account-service.cjs');
test('assisted activation persists identity across service restart',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-account-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'accounts.json'),teacher={role:'teacher'};
 let service=createAccountService(createStore(file));
 const one=await service.create('Crew One',teacher),two=await service.create('Crew Two',teacher);
 const activation=await service.issueActivation(one.id,teacher);
 const results=await Promise.allSettled([service.activate(activation),service.activate(activation)]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 const secret=results.find(r=>r.status==='fulfilled').value;
 await service.chooseMode(secret,'layered');
 service=createAccountService(createStore(file));
 assert.equal((await service.me(secret)).id,one.id);
 assert.equal((await service.me(secret)).avatar.kind,'layered');
 assert.notEqual((await service.me(secret)).id,two.id);
 await service.revoke(one.id,teacher);
 await assert.rejects(service.me(secret));
});
