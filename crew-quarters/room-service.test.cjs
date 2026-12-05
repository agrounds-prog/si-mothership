const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createAccountService}=require('./account-service.cjs'),{createRoomService}=require('./room-service.cjs');
test('owned decor persists and unauthorized placements are rejected',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-room-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'state.json'),store=createStore(file),a=createAccountService(store),teacher={role:'teacher'};
 const p=await a.create('Demo',teacher),secret=await a.activate(await a.issueActivation(p.id,teacher));
 const catalog={lamp:{category:'decor'},chair:{category:'furniture'}};
 await store.update(s=>{s.profiles[p.id].inventory=['lamp'];return s});
 const room=createRoomService(store,catalog),items=[{itemId:'lamp',x:.3,y:.7}];
 await room.save(secret,items);
 await assert.rejects(room.save(secret,[{itemId:'chair',x:.3,y:.7}]));
 await assert.rejects(room.save(secret,[{itemId:'lamp',x:2,y:0}]));
 await assert.rejects(room.save(secret,[...items,...items]));
 await assert.rejects(room.save('invalid',[]));
 assert.deepEqual((await createAccountService(createStore(file)).me(secret)).room.items,items);
});
