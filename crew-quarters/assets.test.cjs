const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createAssets}=require('./assets.cjs');
test('teacher PNG asset store',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-assets-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const a=createAssets(dir),teacher={role:'teacher',id:'t'},png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==','base64');
 await assert.rejects(a.save(png,{role:'student',id:'s'}));await assert.rejects(a.save(Buffer.from('bad'),teacher));await assert.rejects(a.read('../secret'));
 const x=await a.save(png,teacher),y=await a.save(png,teacher);assert.equal(x.id,y.id);assert.deepEqual(await createAssets(dir).read(x.id),png);
});
