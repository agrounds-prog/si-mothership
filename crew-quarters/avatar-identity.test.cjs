const {test}=require('node:test');
const assert=require('node:assert/strict');
const a=require('./avatar-identity.cjs');
test('student chooses character and approved artwork replaces starter',()=>{
 const student={role:'student',profileId:'one'},teacher={role:'teacher'};
 let c=a.createCharacter();
 assert.equal(a.avatarDescriptor(c).kind,'starter');
 assert.throws(()=>a.changeCharacter(c,{mode:'custom'},student,'one'));
 c=a.changeCharacter(c,{mode:'layered'},student,'one');
 c=a.submitArtwork(c,'asset_1',student,'one');
 assert.equal(a.avatarDescriptor(c).kind,'layered');
 assert.throws(()=>a.moderateArtwork(c,'asset_1',true,student));
 assert.throws(()=>a.moderateArtwork(c,'asset_2',true,teacher));
 c=a.moderateArtwork(c,'asset_1',true,teacher);
 assert.deepEqual(a.avatarDescriptor(c),{kind:'custom',assetId:'asset_1'});
 c=a.changeCharacter(c,{mode:'starter'},student,'one');
 assert.equal(c.customAssetId,'asset_1');
 assert.throws(()=>a.changeCharacter(c,{mode:'layered'},student,'two'));
});
