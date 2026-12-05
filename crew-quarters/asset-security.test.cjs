'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createAssets}=require('./assets.cjs');
test('asset upload rejects altered CRC and duplicate header',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-png-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const assets=createAssets(dir),teacher={role:'teacher',id:'t'};
 const valid=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==','base64');
 const tampered=Buffer.from(valid);tampered[20]^=1;
 await assert.rejects(assets.save(tampered,teacher),/checksum|Invalid/);
 await assert.rejects(assets.save(Buffer.concat([valid,Buffer.from('extra')]),teacher));
});
