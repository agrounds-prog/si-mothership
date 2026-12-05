'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process');
test('Alpha HTTP transport protects teacher operations and serves uploaded art',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-http-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const probe=net.createServer();await new Promise(resolve=>probe.listen(0,'127.0.0.1',resolve));const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
 const origin='https://crew-alpha.example',password='a-long-private-test-password';
 const child=spawn(process.execPath,[path.join(__dirname,'alpha-server.cjs')],{env:{...process.env,PORT:String(port),CREW_ORIGIN:origin,CREW_TEACHER_PASSWORD:password,CREW_DATA_FILE:path.join(dir,'state.json')}});
 t.after(()=>child.kill());
 const base='http://127.0.0.1:'+port,auth='Basic '+Buffer.from('teacher:'+password).toString('base64');
 async function request(route,body,authorized=true){return fetch(base+'/crew-api/'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(authorized?{Authorization:auth}:{})},body:JSON.stringify(body)})}
 let ready=false;for(let i=0;i<100;i++){try{const r=await fetch(base+'/teacher');if(r.status===401){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,30))}
 assert.ok(ready,'server started');
 const health=await fetch(base+'/health');assert.equal(health.status,200);assert.deepEqual(await health.json(),{ok:true,service:'crew-universe-alpha'});assert.equal(health.headers.get('cache-control'),'no-store');
 const teacherPage=await fetch(base+'/teacher');assert.equal(teacherPage.status,401);assert.match(teacherPage.headers.get('www-authenticate'),/Basic/);
 const blocked=await request('teacher/create',{name:'Blocked'},false);assert.equal(blocked.status,400);
 const created=await request('teacher/create',{name:'Alpha learner'});assert.equal(created.status,200);const profile=(await created.json()).result;
 const activation=await request('teacher/activation',{profileId:profile.id});const token=(await activation.json()).result;
 const active=await request('activate',{token},false);assert.equal(active.status,200);const cookie=active.headers.get('set-cookie').split(';')[0];
 const replay=await request('activate',{token},false);assert.notEqual(replay.status,200,'activation link must be single use');
 const me=await fetch(base+'/crew-api/student/me',{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:'{}'});assert.equal((await me.json()).result.name,'Alpha learner');
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==','base64');
 const forbidden=await fetch(base+'/crew-upload',{method:'POST',headers:{Origin:origin},body:png});assert.equal(forbidden.status,403);
 const upload=await fetch(base+'/crew-upload',{method:'POST',headers:{Origin:origin,Authorization:auth,'Content-Type':'image/png'},body:png});assert.equal(upload.status,200);const asset=(await upload.json()).result;
 const image=await fetch(base+'/crew-assets/'+asset.id);assert.equal(image.status,200);assert.deepEqual(Buffer.from(await image.arrayBuffer()),png);
 const badOrigin=await fetch(base+'/crew-upload',{method:'POST',headers:{Origin:'https://other.example',Authorization:auth},body:png});assert.equal(badOrigin.status,403);
});
