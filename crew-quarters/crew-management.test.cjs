const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createCrewManagement}=require('./crew-management.cjs'),{createAccountService}=require('./account-service.cjs');
test('teacher manages account and credits without exposing secrets',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-manage-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const store=createStore(path.join(dir,'state.json')),m=createCrewManagement(store),a=createAccountService(store),teacher={role:'teacher',id:'teacher-1'},student={role:'student',id:'student-1'};
 await assert.rejects(m.list(student));
 const p=await m.create('Demo',teacher),link=await m.activation(p.id,teacher),device=await a.activate(link);
 await Promise.all([m.award(p.id,10,'award-1',teacher),m.award(p.id,10,'award-1',teacher)]);
 const roster=await m.list(teacher);assert.equal(roster[0].balance,10);assert.equal(roster[0].devices,1);assert.ok(!JSON.stringify(roster).includes(device));
 await assert.rejects(m.award(p.id,10,'award-2',student));
 await m.setDisabled(p.id,true,teacher);await assert.rejects(a.me(device));await assert.rejects(m.activation(p.id,teacher));
 await m.setDisabled(p.id,false,teacher);assert.equal((await m.list(teacher))[0].balance,10);await assert.rejects(a.me(device));
});
