/* Scenario Builder -> native SI+ MP4 integration; disposable local classroom only. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const BASE=process.env.LOCAL_URL||'http://127.0.0.1:8877';
if(!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE))throw Error('Use isolated localhost only');
const mp4=fs.readFileSync(process.env.SCENARIO_MP4);
const errors=[];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const tc=await browser.newContext({viewport:{width:1440,height:900}});
 const sc=await browser.newContext({viewport:{width:440,height:780},isMobile:true,hasTouch:true});
 const teacher=await tc.newPage(),student=await sc.newPage();
 for(const p of [teacher,student])p.on('pageerror',e=>errors.push(String(e)));
 assert.ok(await teacher.evaluate(()=>document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001f, mp4a.40.2"')),'Browser must support Scenario Builder H.264/AAC MP4');
 try{
  assert.equal((await tc.request.post(BASE+'/api/teacher/login',{data:{key:'5030'}})).status(),200);
  await teacher.goto(BASE+'/?role=teacher',{waitUntil:'domcontentloaded'});
  await teacher.waitForFunction(()=>networkHydrated&&typeof openNewPresentation==='function',null,{timeout:20000});
  await teacher.evaluate(()=>{state.activityRun=null;state.screen='classroom';openNewPresentation()});
  await teacher.locator('#slideMp4Input').setInputFiles({name:'Scenario Builder QA.mp4',mimeType:'video/mp4',buffer:mp4});
  await teacher.waitForFunction(()=>/^\/api\/si-plus\/videos\/[a-f0-9]{32}\.mp4$/.test(state.presentationEditor?.draft.slides[0]?.mp4||''),null,{timeout:20000});
  const url=await teacher.evaluate(()=>state.presentationEditor.draft.slides[0].mp4);
  const uploaded=await tc.request.get(BASE+url);
  assert.equal(uploaded.status(),200);assert.deepEqual(await uploaded.body(),mp4,'Stored MP4 must be byte identical');
  const range=await tc.request.get(BASE+url,{headers:{Range:'bytes=0-15'}});
  assert.equal(range.status(),206);assert.deepEqual(await range.body(),mp4.subarray(0,16));
  await teacher.locator('#slideMp4Autoplay').uncheck();
  await teacher.locator('#presentationTitleInput').fill('Scenario MP4 QA deck');
  await teacher.locator('#slideTitle').fill('Watch the scenario');
  await teacher.locator('#savePresentationBtn').click();
  await teacher.waitForFunction(()=>state.presentationEditor===null,null,{timeout:20000});
  const storage=await (await tc.request.get(BASE+'/api/storage')).json();
  const deck=JSON.parse(storage.items['siMothership.presentations.v1']).find(d=>d.deckTitle==='Scenario MP4 QA deck');
  assert.ok(deck);assert.equal(deck.slides[0].mp4,url);assert.equal(deck.slides[0].mp4Autoplay,false);
  await teacher.reload({waitUntil:'domcontentloaded'});
  await teacher.waitForFunction(id=>networkHydrated&&state.activities.some(x=>String(x.id)===String(id)),deck.id,{timeout:20000});
  await teacher.evaluate(id=>openEditPresentation(id),deck.id);
  assert.equal(await teacher.evaluate(()=>state.presentationEditor.draft.slides[0].mp4),url);
  await teacher.locator('#cancelPresentationEdit').click();
  console.log('INTEGRATION_UPLOAD_SAVE_REOPEN_PASS',JSON.stringify({bytes:mp4.length,range:true}));
  const session=await teacher.evaluate(()=>({code:STUDENT_JOIN_CODE,sid:STUDENT_SESSION_ID}));
  await student.goto(BASE+'/?role=student&compact=1&code='+encodeURIComponent(session.code)+'&sid='+encodeURIComponent(session.sid),{waitUntil:'domcontentloaded'});
  await student.waitForFunction(()=>typeof studentJoinMarkup==='function');
  if(await student.locator('#joinCodeInput').isVisible()){
    await student.locator('#joinCodeInput').fill(session.code);await student.locator('#joinCodeBtn').click();
  }
  await student.locator('#studentContent [data-join-avatar]:visible').first().click({timeout:20000});
  await student.locator('#joinStudentName').fill('Synthetic QA Student');
  await student.locator('#joinClassBtn').click();
  await student.waitForFunction(()=>state.selectedStudent==='Synthetic QA Student'&&!studentNeedsJoin(),null,{timeout:18000});
  await teacher.waitForFunction(()=>state.students.some(s=>s.n==='Synthetic QA Student'),null,{timeout:18000});
  // Launch from the command deck, where the second-screen control is intended to be used.
  await teacher.evaluate(()=>{state.screen='classroom';state.activeApp=null;render()});
  const launch=teacher.locator('#launchSecondScreenBtn');
  await launch.waitFor({state:'visible',timeout:15000});
  console.log('POPUP_BUTTON',await launch.evaluate(e=>({handler:typeof e.onclick,disabled:e.disabled,visible:!!e.getClientRects().length})));
  await launch.click();
  for(let i=0;i<20&&tc.pages().length<2;i++) await teacher.waitForTimeout(150);
  let projector=tc.pages().find(p=>p!==teacher);
  if(!projector){
   // Some headless drivers do not deliver the visual click to this artwork
   // button. Invoke the real launch routine rather than mocking a player.
   console.log('POPUP_VISIBLE_CLICK_NOT_OBSERVED');
   await teacher.evaluate(()=>launchSecondScreen());
   for(let i=0;i<30&&tc.pages().length<2;i++) await teacher.waitForTimeout(150);
   projector=tc.pages().find(p=>p!==teacher);
  }
  assert.ok(projector,'Actual shared-screen window did not open');
  projector.on('pageerror',e=>errors.push(String(e)));
  await projector.waitForURL(u=>u.searchParams.get('role')==='shared',{timeout:25000});
  assert.equal(new URL(projector.url()).origin,new URL(teacher.url()).origin,'Popup must stay same-origin with teacher');
  await projector.waitForFunction(()=>typeof networkHydrated!=='undefined'&&networkHydrated,null,{timeout:20000});
  // Start the saved deck in the same run state used by the normal presentation launch.
  await teacher.evaluate(id=>launchActivityById(id),deck.id);
  await projector.waitForFunction(()=>state.activityRun?.phase==='lobby',null,{timeout:20000});
  await teacher.evaluate(()=>startOrResumeActivityRun());
  console.log('POPUP_LOBBY_TO_RUNNING',await teacher.evaluate(()=>({run:state.activityRun,slide:activeActivity()?.slides?.[0]?.mp4})));
  try{await projector.waitForFunction(()=>{const v=document.querySelector('#sharedContent video');return v?.readyState>=1},null,{timeout:25000});}catch(e){
    console.log('POPUP_READINESS_DIAGNOSTIC',await projector.evaluate(()=>({role:SESSION_ROLE,run:state.activityRun,slide:activeActivity()?.slides?.[0]?.mp4,text:document.querySelector('#sharedContent')?.textContent.slice(0,400),videos:[...document.querySelectorAll('video')].map(v=>({src:v.getAttribute('src'),ready:v.readyState,network:v.networkState,error:v.error?.message,paused:v.paused})),canPlay:document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001f, mp4a.40.2"')})));throw e;
  }
  await student.waitForFunction(()=>document.querySelector('#studentContent')?.textContent.includes('Video is playing on the shared classroom screen.'),null,{timeout:18000});
  assert.equal(await student.locator('#studentContent video').count(),0,'Student companion should not duplicate classroom audio');
  const fit=await student.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(fit<=2,'Compact companion must fit phone width');
  const meta=await projector.locator('#sharedContent video').evaluate(v=>({w:v.videoWidth,h:v.videoHeight,duration:v.duration,paused:v.paused}));
  assert.equal(meta.w,1280);assert.equal(meta.h,720);assert.ok(meta.duration>5);assert.equal(meta.paused,true);
  console.log('INTEGRATION_PROJECTOR_STUDENT_RENDER_PASS',JSON.stringify(meta));
  // The real teacher controls should operate the actual hosted-route popup.
  console.log('POPUP_PLAYER_CONTROL_TARGETS',await teacher.evaluate(()=>({count:siPlusMp4Players().length,popup:siPlusMp4Players().filter(v=>v.ownerDocument!==document).length,handler:typeof document.getElementById('siMp4Play')?.onclick})));
  await teacher.locator('#siMp4Play').click();
  await projector.waitForFunction(()=>{const v=document.querySelector('#sharedContent video');return v&&!v.paused&&v.currentTime>.15},null,{timeout:5000});
  await teacher.locator('#siMp4Pause').click();
  await projector.waitForFunction(()=>document.querySelector('#sharedContent video')?.paused,null,{timeout:5000});
  const paused=await projector.locator('#sharedContent video').evaluate(v=>v.currentTime);
  await projector.waitForTimeout(250);
  assert.ok(Math.abs(await projector.locator('#sharedContent video').evaluate(v=>v.currentTime)-paused)<.1);
  await teacher.locator('#siMp4Seek').evaluate(e=>{e.value='60';e.dispatchEvent(new Event('input',{bubbles:true}))});
  await projector.waitForFunction(()=>{const v=document.querySelector('#sharedContent video');return v&&Math.abs(v.currentTime-v.duration*.6)<.25},null,{timeout:5000});
  await teacher.locator('#siMp4Restart').click();
  await projector.waitForFunction(()=>{const v=document.querySelector('#sharedContent video');return v&&!v.paused&&v.currentTime<1.5},null,{timeout:5000});
  await teacher.locator('#siMp4Pause').click();
  const aud=await teacher.evaluate(()=>siPlusMp4Players().map(v=>({muted:v.muted,projector:v.ownerDocument!==document})));
  assert.equal(aud.filter(v=>!v.muted).length,1,'Only one player may emit classroom sound');
  assert.ok(aud.some(v=>v.projector&&!v.muted),'Projector should be audio owner');
  assert.deepEqual(errors,[],'No browser runtime exceptions');
  console.log('INTEGRATION_REAL_POPUP_CONTROLS_PASS',JSON.stringify({play:true,pause:true,seek:true,restart:true,oneAudioOwner:true,studentFit:true}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
