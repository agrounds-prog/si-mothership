/* Real WebSocket recovery + classroom-control safety. Disposable localhost only. */
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const BASE=process.env.LOCAL_URL||"http://127.0.0.1:8877";
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE))throw Error("Local classroom only");
const NAME="Connection QA Student";
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 const tc=await browser.newContext({viewport:{width:1440,height:900}});
 const sc=await browser.newContext({viewport:{width:440,height:780},isMobile:true,hasTouch:true,
   userAgent:"Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36"});
 const teacher=await tc.newPage(),student=await sc.newPage(),errors=[];
 for(const p of [teacher,student])p.on("pageerror",e=>errors.push(String(e)));
 // Forward real WebSocket traffic, but deliberately delay new classroom
 // snapshots after a real reconnect. This reproduces a stale hydration race.
 let hold=false,queued=[],generation=0;
 await sc.routeWebSocket(/\/ws\?/,client=>{
   const id=++generation;
   const server=client.connectToServer();
   server.onMessage(message=>{
     let kind="";
     try{kind=JSON.parse(message.toString()).type}catch(_){}
     if(hold&&(kind==="state"||kind==="state_absent"))queued.push({id,deliver:()=>client.send(message)});
     else client.send(message);
   });
   client.onMessage(message=>server.send(message));
 });
 const ready=()=>student.waitForFunction(()=>studentNetworkReady()&&window.SIStudentConnection?.mode==="connected",null,{timeout:25000});
 const control=k=>student.locator('#studentControls [data-class-action="'+k+'"]');
 try{
   assert.equal((await tc.request.post(BASE+"/api/teacher/login",{data:{key:"5030"}})).status(),200);
   await teacher.goto(BASE+"/?role=teacher",{waitUntil:"domcontentloaded"});
   await teacher.waitForFunction(()=>networkHydrated&&STUDENT_SESSION_ID,null,{timeout:20000});
   const session=await teacher.evaluate(()=>({code:STUDENT_JOIN_CODE,sid:STUDENT_SESSION_ID}));
   await student.goto(BASE+"/?role=student&compact=1&code="+encodeURIComponent(session.code)+"&sid="+encodeURIComponent(session.sid),{waitUntil:"domcontentloaded"});
   await ready();
   await student.locator("#studentContent [data-join-avatar]:visible").first().click();
   await student.locator("#joinStudentName").fill(NAME);
   await student.locator("#joinClassBtn").click();
   await teacher.waitForFunction(n=>state.students.some(s=>s.n===n),NAME,{timeout:15000});
   await student.waitForFunction(()=>!studentNeedsJoin());
   await teacher.evaluate(()=>{state.screen="classroom";state.activeApp=null;state.activityRun=null;
     state.handEnabled=true;state.buzzEnabled=true;state.helpEnabled=true;state.pictureEnabled=true;render()});
   await student.waitForFunction(()=>state.handEnabled&&state.buzzEnabled&&state.helpEnabled&&state.pictureEnabled);
   await control("help").click();
   await student.locator("#helpComposerText").fill("QA draft survives disconnect");
   const initial=await student.evaluate(()=>({name:state.selectedStudent,avatar:studentByName(state.selectedStudent)?.avatarKey}));
   await sc.setOffline(true);
   await student.waitForFunction(()=>window.SIStudentConnection?.mode==="offline"&&!networkHydrated,null,{timeout:8000});
   assert.equal(await student.locator("#siStudentConnectionNotice").isVisible(),true);
   assert.equal(await student.locator("#helpComposerSend").getAttribute("aria-disabled"),"true");
   await student.locator("#helpComposerSend").evaluate(b=>b.click());
   assert.equal(await student.locator("#helpComposerText").inputValue(),"QA draft survives disconnect");
   assert.equal(await teacher.evaluate(()=>state.helpMessages.length),0);
   await sc.setOffline(false);
   await ready();
   await student.waitForFunction(()=>document.getElementById("helpComposerSend")?.getAttribute("aria-disabled")!=="true");
   await student.locator("#helpComposerSend").click();
   await teacher.waitForFunction(n=>state.helpMessages.some(m=>m.name===n&&m.text==="QA draft survives disconnect"),NAME);
   assert.equal(await teacher.evaluate(()=>state.helpMessages.length),1);
   console.log("COMPANION_OFFLINE_HELP_DRAFT_PASS");

   // The socket is open but the new classroom state is held. A fresh
   // transport must NOT be treated as ready until the server snapshot arrives.
   hold=true;
   await student.evaluate(()=>networkSocket.close());
   await student.waitForFunction(()=>window.SIStudentConnection?.mode==="reconnecting"&&!networkHydrated,null,{timeout:8000});
   await student.waitForFunction(()=>networkSocket?.readyState===WebSocket.OPEN&&!networkHydrated,null,{timeout:15000});
   assert.equal(await student.locator("#siStudentConnectionNotice").isVisible(),true);
   await student.waitForFunction(()=>document.querySelector('#studentControls [data-class-action="hand"]')?.getAttribute("aria-disabled")==="true");
   await control("hand").evaluate(b=>b.click());
   await control("buzz").evaluate(b=>b.click());
   assert.equal(await student.evaluate(n=>state.alerts.some(a=>a.type==="hand"&&a.name===n)||state.buzz.includes(n),NAME),false);
   assert.equal(await teacher.evaluate(n=>state.alerts.some(a=>a.type==="hand"&&a.name===n)||state.buzz.includes(n),NAME),false);
   // Deliberate Retry must replace a technically open but stalled socket.
   await student.evaluate(()=>{window.__qaStalledSocket=networkSocket});
   await student.locator("#siStudentConnectionNotice button").click();
   await student.waitForFunction(()=>networkSocket?.readyState===WebSocket.OPEN&&networkSocket!==window.__qaStalledSocket&&!networkHydrated,null,{timeout:15000});
   assert.equal(await student.locator("#siStudentConnectionNotice").isVisible(),true);
   console.log("COMPANION_MANUAL_STALLED_SOCKET_RETRY_PASS");
   // Teacher changes an availability setting while the student is waiting.
   await teacher.evaluate(()=>{state.handEnabled=false;render()});
   await new Promise(r=>setTimeout(r,400));
   assert.ok(queued.some(x=>x.id===generation),"Real fresh classroom snapshot must be queued");
   hold=false;for(const message of queued.splice(0))if(message.id===generation)message.deliver();
   await ready();
   await student.waitForFunction(()=>!state.handEnabled&&state.buzzEnabled);
   assert.equal(await control("hand").isDisabled(),true,"Teacher-disabled action must remain disabled");
   assert.equal(await control("buzz").isEnabled(),true);
   await control("buzz").click();
   await teacher.waitForFunction(n=>state.buzz.filter(x=>x===n).length===1,NAME);
   await teacher.evaluate(()=>{state.handEnabled=true;render()});
   await student.waitForFunction(()=>state.handEnabled);
   await control("hand").click();
   await teacher.waitForFunction(n=>state.alerts.filter(a=>a.type==="hand"&&a.name===n).length===1,NAME);
   const restored=await student.evaluate(()=>({name:state.selectedStudent,avatar:studentByName(state.selectedStudent)?.avatarKey}));
   assert.deepEqual(restored,initial);
   assert.equal(await teacher.evaluate(n=>state.students.filter(s=>s.n===n).length,NAME),1);
   for(const [width,height] of [[440,780],[390,670],[330,620]]){
     await student.setViewportSize({width,height});
     assert.ok(await student.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=2);
   }
   assert.deepEqual(errors,[]);
   console.log("COMPANION_FRESH_SNAPSHOT_SIGNAL_RECOVERY_PASS");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
