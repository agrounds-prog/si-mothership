'use strict';
// Run only against a dedicated Alpha environment. Creates a named synthetic test student.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const origin=process.env.CREW_LIVE_ORIGIN,password=process.env.CREW_LIVE_TEACHER_PASSWORD;
if(!origin||!/^https:\/\/[^/]+$/.test(origin)||!password||password.length<16)throw Error('Set CREW_LIVE_ORIGIN and CREW_LIVE_TEACHER_PASSWORD');
if(process.env.CREW_ALLOW_TEST_RECORDS!=='yes')throw Error('Explicitly set CREW_ALLOW_TEST_RECORDS=yes; this test creates persistent synthetic records');
const authorization='Basic '+Buffer.from('teacher:'+password).toString('base64');
async function post(route,body,headers={}){
 const response=await fetch(origin+'/crew-api/'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body),redirect:'manual'});
 const result=await response.json();assert.equal(response.status,200,route+': '+JSON.stringify(result));assert.equal(result.ok,true,route);return {result:result.result,response};
}
(async()=>{
 const label='ALPHA TEST ONLY '+crypto.randomUUID().slice(0,8);
 let profileId=null,createdItem=null;
 try{
 const {result:profile}=await post('teacher/create',{name:label},{Authorization:authorization});
 assert.equal(profile.name,label);profileId=profile.id;
 const {result:issued}=await post('teacher/activation',{profileId:profile.id},{Authorization:authorization});
 const token=typeof issued==='string'?issued:issued.token;assert.ok(token);
 const {response:activation}=await post('activate',{token});
 const cookie=activation.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie?.startsWith('__Host-crew_device='));
 const student={Cookie:cookie};
 const {result:me}=await post('student/me',{},student);assert.equal(me.name,label);
 await post('teacher/award',{profileId:profile.id,amount:25,id:crypto.randomUUID()},{Authorization:authorization});
 const {result:afterAward}=await post('student/me',{},student);assert.equal(afterAward.balance,25);
 const {result:published}=await post('teacher/publish',{metadata:{name:'Alpha test lamp '+label,assetId:'alpha-test-lamp',category:'decor',distribution:'marketplace',price:5,enabled:true},limit:1},{Authorization:authorization});
 const {result:market}=await post('student/market',{},student);assert.ok(market.items.some(item=>item.id===published.id));
 await post('student/purchase',{itemId:published.id,id:crypto.randomUUID()},student);
 const {result:afterPurchase}=await post('student/me',{},student);assert.equal(afterPurchase.balance,20);
 const {result:wardrobe}=await post('student/wardrobe',{},student);assert.ok(wardrobe.roomItems.some(item=>item.id===published.id||item.itemId===published.id));
 await post('student/room',{items:[{itemId:published.id,x:0.5,y:0.5}]},student);
 const {result:afterRoom}=await post('student/me',{},student);
 assert.ok(afterRoom.room.items.some(item=>item.itemId===published.id&&item.x===0.5&&item.y===0.5),'room placement must persist');
 console.log('Authenticated live Alpha test passed for synthetic profile',profile.id);
 }finally{
  if(profileId){try{await post('teacher/revoke',{profileId},{Authorization:authorization});console.log('Revoked synthetic student devices')}catch(error){console.error('Synthetic device revocation failed:',error.message)}}
  if(createdItem){try{await post('teacher/publish',{itemId:createdItem,metadata:{name:'Archived '+label,assetId:'alpha-test-lamp',category:'decor',distribution:'marketplace',price:5,enabled:false},limit:1},{Authorization:authorization});console.log('Hidden synthetic marketplace item')}catch(error){console.error('Synthetic catalog hide failed:',error.message)}}
  console.log('Synthetic records remain for audit; no deletion API is exposed.');
 }
})().catch(error=>{console.error(error);process.exitCode=1});
