/* Mobile browser-engine smoke test, using real touch actions and isolated class data.
   Device presets emulate phone viewport/user agent/touch, not real phone hardware. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit,devices}=require('playwright');
const BASE=process.env.LOCAL_URL||'http://127.0.0.1:8877';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE))throw Error('Local test only');
const engine=process.env.QA_ENGINE||'chromium',type=engine==='webkit'?webkit:chromium;
const preset=engine==='webkit'?'iPhone 13':'Pixel 7';
const out=process.env.QA_OUT||'/tmp/mothership-device-qa';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await type.launch({headless:true,...(engine==='chromium'?{args:['--no-sandbox']}:{})});
 const tc=await browser.newContext({viewport:{width:1440,height:900}});
 const sc=await browser.newContext({...devices[preset]});
 const teacher=await tc.newPage(),student=await sc.newPage(),errors=[];
 teacher.on('pageerror',e=>errors.push('teacher: '+e.message));student.on('pageerror',e=>errors.push('student: '+e.message));
 try{
  assert.equal((await tc.request.post(BASE+'/api/teacher/login',{data:{key:'5030'}})).status(),200);
  await teacher.goto(BASE+'/?role=teacher',{waitUntil:'domcontentloaded'});
  await teacher.waitForFunction(()=>networkHydrated&&STUDENT_JOIN_CODE&&document.querySelector('#reviewStudentControls'),{},{timeout:30000});
  const {code,sid}=await teacher.evaluate(()=>({code:STUDENT_JOIN_CODE,sid:STUDENT_SESSION_ID}));
  await teacher.screenshot({path:path.join(out,'teacher-desktop.png'),fullPage:true});
  await student.goto(BASE+'/?role=student&compact=1&code='+encodeURIComponent(code)+'&sid='+encodeURIComponent(sid),{waitUntil:'domcontentloaded'});
  const grid=student.locator('.join-avatar-grid[data-review-unified-library]');
  await student.waitForFunction(()=>document.querySelector('.join-avatar-grid[data-review-unified-library]')||document.querySelector('#joinCodeInput'),{},{timeout:30000});
  if(await student.locator('#joinCodeInput').isVisible()){await student.locator('#joinCodeInput').fill(code);await student.locator('#joinCodeBtn').tap()}
  await grid.waitFor({timeout:30000});await student.waitForFunction(()=>document.querySelectorAll('.join-avatar-grid [data-join-avatar]').length===30);
  await student.waitForFunction(()=>[...document.querySelectorAll('.join-avatar-grid [data-join-avatar] img')].every(img=>img.complete&&img.naturalWidth>0));
  const layout=await grid.locator('[data-join-avatar]').evaluateAll(nodes=>({width:innerWidth,scroll:document.documentElement.scrollWidth,rects:nodes.map(n=>{const r=n.getBoundingClientRect();return{w:r.width,h:r.height,l:r.left,r:r.right}})}));
  assert.ok(layout.scroll<=layout.width+2,JSON.stringify(layout));assert.ok(layout.rects.every(r=>r.w>=44&&Math.abs(r.w-r.h)<=2&&r.l>=-2&&r.r<=layout.width+2),JSON.stringify(layout));
  await student.screenshot({path:path.join(out,'phone-avatar-page-1.png'),fullPage:true});
  await student.locator('#reviewAvatarNext').tap();assert.equal(await student.locator('#reviewAvatarPage').textContent(),'Page 2 / 6');
  await student.locator('#reviewAvatarPrev').tap();assert.equal(await student.locator('#reviewAvatarPage').textContent(),'Page 1 / 6');
  await grid.locator('[data-join-avatar]').first().tap();const name=student.locator('#joinStudentName');await name.waitFor();
  assert.ok(await name.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16));
  await name.fill('Device QA '+engine);await student.locator('#joinClassBtn').tap();
  await teacher.waitForFunction(n=>state.students.some(s=>s.n===n&&s.avatarKey),'Device QA '+engine,{timeout:20000});
  await teacher.evaluate(()=>{state.screen='classroom';state.promptActive=false;render()});
  const controls=teacher.locator('#reviewStudentControls');await controls.click();
  const handSwitch=teacher.locator('#reviewStudentControlsPanel [data-toggle="hand"]');await handSwitch.waitFor();
  if(await handSwitch.getAttribute('aria-pressed')!=='true')await handSwitch.click();await teacher.keyboard.press('Escape');
  const hand=student.locator('#studentControls [data-class-action="hand"]');await hand.waitFor();
  await student.waitForFunction(()=>{const b=document.querySelector('#studentControls [data-class-action="hand"]');return b&&!b.disabled});
  await hand.tap();await teacher.waitForFunction(n=>state.alerts.some(a=>a.type==='hand'&&a.name===n),'Device QA '+engine,{timeout:20000});
  await student.screenshot({path:path.join(out,'phone-joined.png'),fullPage:true});
  await teacher.evaluate(()=>openApp('starwheel'));await teacher.locator('#starwheelCategory').fill('Device QA');await teacher.locator('#starwheelAnswer').fill('ORANGE PLANET');await teacher.locator('[data-starwheel-mode="free"]').click();
  await teacher.waitForFunction(()=>document.querySelector('#siReviewStarwheelReadiness')?.dataset.ready==='true');await teacher.locator('#launchStarwheelBtn').click();
  await teacher.waitForFunction(()=>state.activityRun?.activityId==='starwheel-game'&&state.activityRun.phase==='lobby');await teacher.locator('#startActivityBtn').click();
  const spin=student.locator('#studentContent [data-starwheel-spin]');await spin.waitFor({timeout:20000});await spin.tap();
  await teacher.waitForFunction(()=>Number(state.activityRun?.starwheel?.spinNonce||0)>0,{},{timeout:20000});
  await student.screenshot({path:path.join(out,'phone-starwheel.png'),fullPage:true});
  const proj=await tc.newPage();await proj.goto(BASE+'/?role=shared&sid='+encodeURIComponent(sid),{waitUntil:'domcontentloaded'});await proj.waitForFunction(()=>state.activityRun?.activityId==='starwheel-game',{},{timeout:20000});await proj.screenshot({path:path.join(out,'projector-starwheel.png'),fullPage:true});
  assert.deepEqual(errors,[]);console.log('DEVICE_ENGINE_PASS',engine,preset,'avatar paging, touch join, real hand raise, Starwheel spin, projector sync');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
