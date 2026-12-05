const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createStore}=require('./profiles.cjs'),{createCatalogService}=require('./catalog-service.cjs');
test('teacher catalog persists and supports limited stock',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-catalog-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'state.json'),c=createCatalogService(createStore(file)),teacher={role:'teacher',id:'teacher'};
 const item={name:'Golden Robot',category:'pet',price:75,enabled:true,assetId:'robot-gold'};
 await assert.rejects(c.save(null,item,1,{role:'student'}));
 await assert.rejects(c.save(null,{...item,assetId:'../bad'},1,teacher));
 const saved=await c.save(null,item,1,teacher);assert.equal(saved.remaining,1);
 await c.save(saved.id,{...item,enabled:false},10,teacher);
 const list=await createCatalogService(createStore(file)).list(teacher);assert.equal(list.length,1);assert.equal(list[0].remaining,10);assert.equal(list[0].enabled,false);
});
