'use strict';
const {chromium}=require('playwright'),{spawn}=require('node:child_process'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
(async()=>{
 const port=39471,base='http://127.0.0.1:'+port;const dir=await fs.mkdtemp(path.join(os.tmpdir(),'crew-browser-'));
 const server=spawn(process.execPath,[require('node:path').join(__dirname,'alpha-server.cjs')],{env:{...process.env,PORT:String(port),CREW_ORIGIN:'https://crew-alpha.example',CREW_TEACHER_PASSWORD:'test-password-long-enough',CREW_DATA_FILE:path.join(dir,'state.json')}});
 let browser;
 try{
  for(let i=0;i<100;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({httpCredentials:{username:'teacher',password:'test-password-long-enough'}});const page=await context.newPage();
  await page.route('**/crew-api/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   const data={
    'student/me':{name:'Student Alpha',balance:25,avatar:{appearance:{}},room:{items:[]},inventory:[]},
    'student/market':{items:[{id:'lamp',name:'Comet Lamp',price:5,remaining:1,affordable:true,owned:false,assetId:'a'.repeat(64)}]},
    'student/wardrobe':{items:[],roomItems:[],awards:[]},
    'student/inbox':[],
    'teacher/list':[{id:'student',name:'Student Alpha',balance:25}],
    'teacher/catalog':[]
   };
   const key=path.split('/crew-api/')[1];
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,result:data[key]??{}})});
  });
  await page.goto(base);
  await page.getByRole('heading',{name:'Your Crew Quarters'}).waitFor();
  await page.getByRole('button',{name:/Marketplace/}).click();
  await page.getByText('Comet Lamp').waitFor();
  await page.getByRole('button',{name:/Back to Crew Quarters/}).click();
  await page.getByRole('button',{name:/My room/}).click();
  await page.getByRole('heading',{name:'My room'}).waitFor();
  await page.goto(base+'/teacher');
  await page.getByRole('heading',{name:/Asset Studio/}).waitFor();
  assert.ok(await page.getByText('Student Alpha').count());
  const guest=await browser.newContext();const guestPage=await guest.newPage();
  await guestPage.route('**/crew-api/**',async route=>{await route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'Request could not be completed'})})});
  await guestPage.goto(base+'/#activate=invalid-token');
  await guestPage.getByRole('heading',{name:'Link needs refreshing'}).waitFor();
  assert.ok(await guestPage.getByText('Ask your teacher for a new private activation link.').count());
  assert.equal(new URL(guestPage.url()).hash,'','activation token must be removed from browser URL');
  await guestPage.goto(base);
  await guestPage.getByRole('heading',{name:'Welcome to Crew Quarters'}).waitFor();
  await guest.close();
  console.log('Chromium Alpha smoke passed, including expired-link recovery');
 }finally{await browser?.close();server.kill();await fs.rm(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
