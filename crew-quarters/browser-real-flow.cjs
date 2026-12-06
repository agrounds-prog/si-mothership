'use strict';
const {chromium}=require('playwright'),{spawn}=require('node:child_process'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-browser-real-'));const port=39472,base='http://127.0.0.1:'+port,origin='https://crew-alpha.example',password='test-password-long-enough';
 const server=spawn(process.execPath,[path.join(__dirname,'alpha-server.cjs')],{env:{...process.env,PORT:String(port),CREW_ORIGIN:origin,CREW_TEACHER_PASSWORD:password,CREW_DATA_FILE:path.join(dir,'state.json')}});
 let browser;
 try{
  let ready=false;for(let i=0;i<100;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,50))}assert.ok(ready);
  const auth='Basic '+Buffer.from('teacher:'+password).toString('base64');
  async function teacherApi(route,body){const response=await fetch(base+'/crew-api/'+route,{method:'POST',headers:{Origin:origin,Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await response.json();assert.ok(response.ok&&j.ok,JSON.stringify(j));return j.result}
  const profile=await teacherApi('teacher/create',{name:'Test Learner'});
  const token=await teacherApi('teacher/activation',{profileId:profile.id});
  const activation=await fetch(base+'/crew-api/activate',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({token})});assert.equal(activation.status,200);const session=activation.headers.get('set-cookie').split(';')[0].split('=')[1];
  browser=await chromium.launch({headless:true});const context=await browser.newContext();

  const page=await context.newPage();page.on('console',m=>console.log('PAGE:',m.type(),m.text()));page.on('pageerror',e=>console.log('PAGE ERROR:',e.message));
  await page.route('**/crew-api/**',async route=>{const headers={...route.request().headers(),origin,cookie:'__Host-crew_device='+session};const response=await route.fetch({headers});console.log('API',route.request().url(),response.status(),(await response.text()).slice(0,200));await route.fulfill({response})});
  await page.goto(base);await page.waitForTimeout(500);console.log('INITIAL PAGE',await page.locator('body').innerText());
  await page.getByRole('heading',{name:'Your Crew Quarters'}).waitFor();
  await page.getByRole('button',{name:/My character/}).click();
  await page.getByRole('button',{name:'Save character'}).click();
  await page.getByRole('button',{name:/Back to Crew Quarters/}).click();
  await page.reload();await page.getByRole('heading',{name:'Your Crew Quarters'}).waitFor();
  await teacherApi('teacher/award',{profileId:profile.id,amount:20,id:'browser-award'});
  const item=await teacherApi('teacher/publish',{metadata:{name:'Nebula lamp',assetId:'lamp',category:'decor',distribution:'marketplace',price:5,enabled:true},limit:2});
  await page.reload();await page.getByRole('button',{name:/Marketplace/}).click();
  await page.getByText('Nebula lamp').waitFor();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('article').filter({hasText:'Nebula lamp'}).getByRole('button',{name:'Buy item'}).click();
  await page.getByRole('button',{name:/Back to Crew Quarters/}).click();
  await page.getByRole('button',{name:/My room/}).click();
  await page.getByRole('button',{name:/Nebula lamp/}).last().click();await page.getByRole('button',{name:'Place selected furniture at Middle center'}).click();
  await page.reload();await page.getByRole('button',{name:/My room/}).click();
  assert.ok(await page.locator('.alpha-room-item').count(),'room item persisted');
  const me=await page.evaluate(async()=>{const r=await fetch('/crew-api/student/me',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://crew-alpha.example'},body:'{}'});return (await r.json()).result});
  assert.equal(me.room.items[0].itemId,item.id);
  console.log('Real API Chromium lifecycle passed');
 }finally{await browser?.close();server.kill();await fs.rm(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
