/* Isolated browser acceptance coverage for the Mission Control review. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const BASE=process.env.LOCAL_URL||'http://127.0.0.1:8885';
if(!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(BASE))throw Error('Use an isolated local server');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const tc=await browser.newContext({viewport:{width:1440,height:900}});
 const sc=await browser.newContext({viewport:{width:440,height:780}});
 const teacher=await tc.newPage(),student=await sc.newPage();
 const errors=[];
 for(const [name,p] of [['teacher',teacher],['student',student]])p.on('pageerror',e=>errors.push(name+': '+e.message));
 const shots=process.env.MISSION_REVIEW_SHOTS||'/tmp/mission-review-shots';
 fs.mkdirSync(shots,{recursive:true});
 try{
  assert.equal((await tc.request.post(BASE+'/api/teacher/login',{data:{key:'5030'}})).status(),200);
  await teacher.goto(BASE+'/?role=teacher',{waitUntil:'domcontentloaded'});
  await teacher.locator('#reviewStudentControls').waitFor();
  await teacher.waitForFunction(()=>document.querySelectorAll('.review-alert-trigger').length===4);
  const agenda=teacher.locator('#teacherControlBar [data-control="agenda"]');
  assert.equal(await agenda.isVisible(),false);
  const trigger=teacher.locator('#reviewStudentControls');
  await trigger.click();
  const panel=teacher.locator('#reviewStudentControlsPanel');
  await panel.waitFor();
  const drawerTop=await teacher.evaluate(()=>({menu:document.querySelector('#reviewStudentControlsPanel').getBoundingClientRect().top,bar:document.querySelector('#teacherControlBar').getBoundingClientRect().bottom}));
  assert.ok(drawerTop.menu>=drawerTop.bar-1,'Student drawer starts below top navigation: '+JSON.stringify(drawerTop));
  assert.equal(await panel.locator('[data-toggle]').count(),4);
  assert.equal(await panel.locator('[data-control="ready"]').count(),1);
  assert.equal(await panel.locator('[data-send]').count(),2);
  assert.equal(await teacher.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Close student controls');
  const drawerRows=await panel.locator('.control').evaluateAll(nodes=>nodes.map(node=>{
   const r=node.getBoundingClientRect(),icon=node.querySelector('.ico')?.getBoundingClientRect(),label=node.querySelector('.copy b')?.getBoundingClientRect();
   return {label:node.querySelector('.copy b')?.textContent,ok:r.height>=48&&!!icon&&!!label&&label.width>0&&label.left>=r.left&&label.right<=r.right+1&&icon.left>=r.left&&icon.right<=r.right};
  }));
  assert.equal(drawerRows.length,7);
  assert.ok(drawerRows.every(row=>row.ok),'Drawer controls are aligned and labels fit: '+JSON.stringify(drawerRows));
  const handSwitch=panel.locator('[data-toggle="hand"]');
  const wasPressed=await handSwitch.getAttribute('aria-pressed');
  assert.ok(['true','false'].includes(wasPressed),'Toggle exposes actual state');
  await handSwitch.click();
  await teacher.waitForFunction(previous=>document.querySelector('#reviewStudentControlsPanel [data-toggle="hand"]')?.getAttribute('aria-pressed')!==previous,wasPressed);
  await handSwitch.click();
  await teacher.waitForFunction(previous=>document.querySelector('#reviewStudentControlsPanel [data-toggle="hand"]')?.getAttribute('aria-pressed')===previous,wasPressed);
  assert.ok(await handSwitch.locator('small').evaluate(el=>getComputedStyle(el,'::after').width==='35px'),'Switch graphic is rendered');
  await teacher.screenshot({path:shots+'/student-controls-drawer.png',fullPage:true});
  const alert=teacher.locator('.review-alert-trigger[aria-controls="buzzPanel"]');
  await alert.click();
  await teacher.locator('#buzzPanel').waitFor();
  assert.equal(await panel.isVisible(),false);
  await teacher.keyboard.press('Escape');
  assert.equal(await teacher.locator('#buzzPanel').isVisible(),false);
  await alert.click();
  await teacher.locator('#buzzPanel').waitFor();
  await trigger.click();
  assert.equal(await teacher.locator('#buzzPanel').isVisible(),false);
  await teacher.keyboard.press('Escape');
  // Check readable command labels in their real layout, not just their DOM presence.
  async function checkCommandStrip(width){
   const result=await teacher.evaluate(()=>{
    const selectors=['#teacherControlBar [data-control="lobby"]','#teacherControlBar [data-control="activities"]','#reviewStudentControls','#siQuickPollHomeBtn','#endBtn','#resetBtn'];
    const buttons=selectors.map(selector=>{
     const el=document.querySelector(selector),label=el?.querySelector('b'),icon=el?.querySelector('.ico')||el?.querySelector('span:first-child');
     if(!el||!label||!icon)return {selector,ok:false,reason:'missing button, label or icon'};
     const r=el.getBoundingClientRect(),l=label.getBoundingClientRect(),i=icon.getBoundingClientRect(),c=getComputedStyle(label);
     const art=el.querySelector('img.si-r33-face');
     if(innerWidth>=1220&&el.classList.contains('si-r33-ready')){
      const ar=art?.getBoundingClientRect();
      return {selector,text:label.textContent,ok:!!ar&&art.complete&&art.naturalWidth>0&&getComputedStyle(art).display!=='none'&&getComputedStyle(art).opacity==='1'&&!!el.getAttribute('aria-label')&&r.height>=44&&ar.width>0&&ar.height>0&&r.left>=-1&&r.right<=innerWidth+1};
     }
     return {selector,text:label.textContent,ok:r.width>0&&r.height>=44&&l.width>0&&l.height>0&&parseFloat(c.fontSize)>=14&&c.visibility==='visible'&&c.opacity==='1'&&l.left>=r.left-1&&l.right<=r.right+1&&l.top>=r.top-1&&l.bottom<=r.bottom+1&&i.width>=30&&i.height>=30&&r.left>=-1&&r.right<=innerWidth+1};
    });
    const status=document.querySelector('#teacherControlBar .students-see'),statusStyle=status&&getComputedStyle(status);
    const statusRect=status?.getBoundingClientRect();
    return {buttons,status:!!statusRect&&statusRect.width>0&&statusRect.height>0&&parseFloat(statusStyle.fontSize)>=12&&statusStyle.visibility==='visible'&&statusStyle.opacity==='1'&&statusRect.right<=innerWidth+1};
   });
   assert.ok(result.buttons.every(b=>b.ok),'Readable command buttons at '+width+': '+JSON.stringify(result.buttons));
   assert.ok(result.status,'Readable student-view status at '+width);
  }
  await checkCommandStrip(1440);
  // The desktop bridge must be a new composition, not just a new skin.
  await teacher.waitForFunction(()=>document.querySelector('.mission-grid.si-bridge-rebuild'));
  const bridgeOrder=await teacher.evaluate(()=>{
   const bounds=s=>document.querySelector(s).getBoundingClientRect();
   const screen=bounds('.screen-dock'),controls=bounds('#teacherControlBar'),dock=bounds('#appShortcutsPanel');
   return {screenTop:screen.top,screenBottom:screen.bottom,controlsTop:controls.top,controlsBottom:controls.bottom,dockTop:dock.top};
  });
  assert.ok(bridgeOrder.controlsBottom<=bridgeOrder.screenTop+1&&bridgeOrder.screenBottom<=bridgeOrder.dockTop+1,'Desktop bridge stacks top navigation, display, then activity dock: '+JSON.stringify(bridgeOrder));

  for(const asset of ['chassis.png','bridge.webp']){
   const res=await tc.request.get(BASE+'/mission-review-art/'+asset);
   assert.equal(res.status(),200,'Review raster asset loads: '+asset);
  }
  // Artwork must actually win the cascade, not merely exist as a file.
  await teacher.waitForFunction(()=>{
   const el=document.querySelector('.screen-dock.si-r32-bridge-ready');
   return el&&getComputedStyle(el).backgroundImage.includes('/mission-review-art/bridge.webp');
  });
  const rasterShell=await teacher.evaluate(()=>['#lobbyPanel','.screen-dock','#siV85AlertStack','#appShortcutsPanel'].map(s=>getComputedStyle(document.querySelector(s)).borderImageSource));
  assert.ok(rasterShell.every(s=>s.includes('/mission-review-art/chassis.png')),'All four dashboard panels use actual raster chassis artwork');
  const displayBounds=await teacher.evaluate(()=>['.screen-dock-head','#launchSecondScreenBtn','#tabletSecondScreenBtn'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right}}));
  assert.ok(displayBounds[0].right<=displayBounds[1].left+1&&displayBounds[1].right<=displayBounds[2].left+1,'Shared display toolbar controls do not overlap');

  // The original concept-art WebP faces must load and be visibly rendered.
  const artSelectors=['#teacherControlBar [data-control="lobby"]','#teacherControlBar [data-control="activities"]','#reviewStudentControls','#siQuickPollHomeBtn','#endBtn','#resetBtn','#launchSecondScreenBtn','#tabletSecondScreenBtn'];
  await teacher.waitForFunction(selectors=>selectors.every(s=>{
   const b=document.querySelector(s),im=b?.querySelector('img.si-r33-face');
   return b?.classList.contains('si-r33-ready')&&im?.complete&&im.naturalWidth>0;
  }),artSelectors);
  const conceptArt=await teacher.evaluate(selectors=>selectors.map(s=>{
   const b=document.querySelector(s),im=b.querySelector('img.si-r33-face'),br=b.getBoundingClientRect(),ir=im.getBoundingClientRect(),st=getComputedStyle(im);
   return {selector:s,key:b.dataset.siR33Art,src:im.src,label:b.getAttribute('aria-label'),ok:im.src.startsWith('data:image/webp;base64,')&&im.naturalWidth>=150&&im.naturalHeight>=70&&st.display!=='none'&&st.visibility==='visible'&&st.opacity==='1'&&st.pointerEvents==='none'&&br.height>=44&&ir.width>0&&ir.height>0&&ir.left>=br.left-1&&ir.right<=br.right+1&&ir.top>=br.top-1&&ir.bottom<=br.bottom+1&&!!b.getAttribute('aria-label')};
  }),artSelectors);
  assert.ok(conceptArt.every(x=>x.ok),'All eight actual concept faces render inside accessible live buttons: '+JSON.stringify(conceptArt.map(({src,...rest})=>rest)));
  assert.equal(new Set(conceptArt.map(x=>x.src)).size,8,'Each button has its own original artwork');
  assert.equal(new Set(conceptArt.map(x=>x.key)).size,8,'Eight distinct concept control identities');
  // A loaded image is insufficient: no legacy plate, glyph, label, or
  // pseudo-element may remain painted behind the approved concept art.
  const replacement=await teacher.evaluate(selectors=>selectors.map(s=>{
   const b=document.querySelector(s),im=b.querySelector('img.si-r33-face'),st=getComputedStyle(b);
   const children=[...b.children].filter(e=>e!==im).map(e=>({tag:e.tagName,display:getComputedStyle(e).display,visibility:getComputedStyle(e).visibility}));
   const pseudo=['::before','::after'].map(p=>{const c=getComputedStyle(b,p);return c.content==='none'||c.display==='none'});
   return {selector:s,background:st.backgroundImage,border:st.borderTopWidth,children,pseudo,ok:st.backgroundImage==='none'&&st.borderTopWidth==='0px'&&st.boxShadow==='none'&&children.every(e=>e.display==='none')&&pseudo.every(Boolean)&&getComputedStyle(im).display==='block'};
  }),artSelectors);
  assert.ok(replacement.every(x=>x.ok),'All eight concept faces replace rather than overlay legacy artwork: '+JSON.stringify(replacement));
  await trigger.click();await panel.waitFor();
  assert.ok(await trigger.locator('img.si-r33-face').evaluate(e=>e.complete&&e.naturalWidth>0&&getComputedStyle(e).visibility==='visible'),'Student Controls artwork survives opening its drawer');
  await teacher.keyboard.press('Escape');

  await teacher.locator('#teacherControlBar').screenshot({path:shots+'/distinct-command-controls.png'});
  const scenarioArt=await tc.request.get(BASE+'/activity-library-v3-art/scenario-builder.svg');
  assert.equal(scenarioArt.status(),200,'Scenario Builder artwork loads');

  // Review 41: actual app setup headers, including bridge apps which previously
  // looked for obsolete element IDs. Open via the same function shortcuts use.
  await teacher.waitForFunction(()=>!!window.__siReview41Navigation);
  for(const id of ['dominoes','word-grid','minefield','sketch','starwheel','crew-survey','four-in-line','signal-sequence','bingo','si-plus']){
   console.log("Review 41 opening "+id);
   await teacher.evaluate(id=>openApp(id),id);
   await teacher.waitForFunction(id=>state.activeApp===id&&state.screen==="activities",id,{timeout:10000});
   const workspace=teacher.locator('#activitiesPanel.si-r41-workspace');
   const back=workspace.getByRole('button',{name:'Return to Activity Library',exact:true});
   await back.waitFor();
   assert.equal(await back.count(),1,id+' has one shared navigation control');
   assert.equal(await workspace.locator('#activitiesWorkspaceClose').isVisible(),false,id+' has no competing close control');
   const bounds=await back.boundingBox();assert.ok(bounds&&bounds.height>=44&&bounds.x>=0&&bounds.x+bounds.width<=1441,id+' return control fits');
   await back.click();
   await teacher.waitForFunction(()=>state.screen==='activities'&&!state.activeApp&&document.querySelector('#activityLibrarySearch'));
  }
  // Review 46: check the actual asset route and Starwheel's no-student guard.
  const artworkResponse=await tc.request.get(BASE+'/mission-review-art/activity-art.json');
  assert.equal(artworkResponse.status(),200);
  assert.match((await artworkResponse.json()).starwheel,/^data:image\/webp;base64,/);
  await teacher.evaluate(()=>openApp('starwheel'));
  await teacher.locator('#siReviewStarwheelReadiness').waitFor();
  await teacher.waitForFunction(()=>[...document.querySelectorAll('#activitiesPanel .si-r424-header-art')].some(img=>img.complete&&img.naturalWidth>0));
  const starwheelReadiness=teacher.locator('#siReviewStarwheelReadiness');
  assert.match(await starwheelReadiness.textContent(),/Waiting for a student to join/);
  await teacher.locator('#launchStarwheelBtn').click();
  assert.equal(await teacher.evaluate(()=>!!state.activityRun),false,'Starwheel cannot load with no connected students');
  await teacher.locator('#activitiesPanel').getByRole('button',{name:'Return to Activity Library',exact:true}).click();
  await teacher.evaluate(()=>openApp('spotlight'));
  const spotlightReturn=teacher.locator('#spotlightWorkspaceOverlay').getByRole('button',{name:'Return to Activity Library',exact:true});
  await spotlightReturn.waitFor();await spotlightReturn.click();
  assert.equal(await teacher.locator('#spotlightWorkspaceOverlay').isVisible(),false);
  await teacher.evaluate(()=>openApp('spotlight'));await spotlightReturn.waitFor();await spotlightReturn.click();
  // Restore the lobby for the existing welcome/QR acceptance checks.
  await teacher.evaluate(()=>{state.screen='lobby';render()});


  // Do not accept a screenshot where old theme rules push text outside the real buttons.
  const layout=await teacher.evaluate(()=>{
   const boxes=[...document.querySelectorAll('#teacherControlBar .single-mission-controls .control')].filter(b=>b.getClientRects().length);
   return boxes.map(b=>{const label=b.querySelector('.copy b');if(!label)return null;
     const br=b.getBoundingClientRect(),lr=label.getBoundingClientRect();
     if(innerWidth>=1220&&b.classList.contains('si-r33-ready')){
      const im=b.querySelector('img.si-r33-face'),ir=im?.getBoundingClientRect();
      return {label:label.textContent,inside:!!ir&&!!b.getAttribute('aria-label')&&ir.width>0&&ir.height>0&&ir.left>=br.left-1&&ir.right<=br.right+1&&ir.top>=br.top-1&&ir.bottom<=br.bottom+1};
     }
     return {label:label.textContent,inside:lr.width>0&&lr.height>0&&lr.left>=br.left-1&&lr.right<=br.right+1&&lr.top>=br.top-1&&lr.bottom<=br.bottom+1};
   }).filter(Boolean);
  });
  assert.ok(layout.length>=4&&layout.every(x=>x.inside),'Control labels fit inside native buttons: '+JSON.stringify(layout));
  assert.equal(await teacher.locator('#siV85AlertStack .review-alert-content:visible').count(),0,'All alert cards are collapsed');
  const chassis=await teacher.evaluate(()=>{
   const bounds=selector=>{const e=document.querySelector(selector),r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,width:r.width,height:r.height,frame:getComputedStyle(e).borderImageSource!=='none'}};
   return {roster:bounds('#lobbyPanel'),screen:bounds('.screen-dock'),alerts:bounds('#siV85AlertStack'),dock:bounds('#appShortcutsPanel')};
  });
  assert.ok(chassis.roster.frame&&chassis.screen.frame&&chassis.alerts.frame&&chassis.dock.frame,'Illustrated chassis active');
  assert.ok(Math.abs(chassis.roster.top-chassis.screen.top)<3&&Math.abs(chassis.screen.top-chassis.alerts.top)<3,'Concept three-panel row aligned');
  assert.ok(chassis.screen.width>chassis.roster.width*1.9&&chassis.screen.width>chassis.alerts.width*1.9,'Central display dominates side panels');
  assert.ok(chassis.roster.right<=chassis.screen.left+1&&chassis.screen.right<=chassis.alerts.left+1,'Main panels do not overlap');
  assert.ok(chassis.dock.top>=chassis.screen.top+chassis.screen.height-1,'Activity dock below main display');
  const welcome=teacher.locator('#mirrorContent > .concept-welcome-stage');
  await welcome.waitFor();
  assert.equal(await welcome.locator('.concept-welcome-title').textContent(),'Welcome aboard');
  assert.ok(await welcome.evaluate(el=>getComputedStyle(el).backgroundImage.includes('data:image/svg+xml')));
  assert.equal(await welcome.locator('.concept-join-panel .join-qr').count(),1);
  const welcomeFit=await welcome.evaluate(el=>{const r=el.getBoundingClientRect(),q=el.querySelector('.concept-join-panel').getBoundingClientRect();return r.width>250&&r.height>100&&q.top>=r.top-1&&q.bottom<=r.bottom+1});
  assert.ok(welcomeFit,'Join panel fits illustrated display');
  await teacher.screenshot({path:shots+'/cinematic-welcome.png',fullPage:true});
  await teacher.waitForFunction(()=>document.querySelectorAll('#homeAppGrid .si-approved-art-loaded img.si-approved-dashboard-art').length>0);
  const dockTiles=await teacher.locator('#homeAppGrid .app-shortcut:not(.empty)').evaluateAll(nodes=>nodes.map(n=>{
   const icon=n.querySelector('.app-shortcut-icon'),label=n.querySelector('.app-shortcut-label'),img=icon?.querySelector('.si-approved-dashboard-art');
   return {name:label?.textContent,visible:!!icon&&!!label&&getComputedStyle(icon).opacity==='1'&&getComputedStyle(label).opacity==='1'&&label.getBoundingClientRect().height>0,raster:!img||img.complete&&img.naturalWidth>0,background:getComputedStyle(n).backgroundImage};
  }));
  assert.ok(dockTiles.length>0&&dockTiles.every(t=>t.visible&&t.raster&&t.background==='none'),'All dock labels and standalone artwork are visible: '+JSON.stringify(dockTiles));
  await teacher.screenshot({path:shots+'/illustrated-activity-dock.png',fullPage:true});
  await teacher.screenshot({path:shots+'/teacher-1440.png',fullPage:true});
  await teacher.setViewportSize({width:1792,height:850});
  await teacher.evaluate(()=>window.scrollTo(0,0));
  await checkCommandStrip(1792);
  await teacher.screenshot({path:shots+'/teacher-1792-viewport.png'});
  const dockVisible=await teacher.locator('#homeAppGrid').evaluate(el=>{
   const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1;
  });
  assert.ok(dockVisible,'Activity launcher fits in the desktop viewport without scrolling');
  await teacher.setViewportSize({width:1440,height:900});
  const access=await browser.newContext({viewport:{width:1400,height:860}});
  try{
   const page=await access.newPage();
   await page.goto(BASE+'/?role=teacher',{waitUntil:'domcontentloaded'});
   const keypad=page.locator('#teacherLoginOverlay .si-pin-pad');
   await keypad.waitFor();
   assert.equal(await keypad.locator('.si-pin-key').count(),12);
   await page.screenshot({path:shots+'/teacher-access-desktop.png'});
   const orientation=await page.locator('#teacherLoginForm').evaluate(el=>{
    const identity=el.querySelector('.si-access-identity').getBoundingClientRect(),pad=el.querySelector('.si-pin-pad').getBoundingClientRect();
    return identity.right<=pad.left+1;
   });
   assert.ok(orientation,'Desktop access terminal has separate branding and keypad columns');
   await page.setViewportSize({width:440,height:780});
   await page.screenshot({path:shots+'/teacher-access-compact.png'});
  }finally{await access.close()}

  await teacher.setViewportSize({width:760,height:820});
  await checkCommandStrip(760);
  assert.ok(await teacher.locator('img.si-r33-face').evaluateAll(images=>images.every(im=>getComputedStyle(im).display==='none')),'Compact layout retains native accessible text controls');
  await teacher.screenshot({path:shots+'/teacher-command-760.png',fullPage:true});
  await trigger.click();await panel.waitFor();
  const bounds=await panel.boundingBox();
  assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=761&&bounds.y+bounds.height<=821,'Floating menu fits narrow viewport');
  await teacher.keyboard.press('Escape');
  await teacher.setViewportSize({width:1440,height:900});
  await teacher.locator('#openCustomRoster').click();
  const library=teacher.locator('#customRosterPanel');
  await library.waitFor();
  assert.equal(await library.locator('[data-review-avatar]').count(),170);
  assert.equal(await library.locator('[data-review-avatar] .avatar-art img').count(),170);
  const urls=await library.locator('[data-review-avatar] .avatar-art img').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('src')));
  assert.equal(new Set(urls).size,170);
  assert.ok(urls.every(u=>u.startsWith('/cinematic-avatar-v40/')));
  const first=library.locator('[data-review-avatar]').first();
  const key=await first.getAttribute('data-review-avatar');
  assert.equal(await library.locator('#reviewAvatarName').count(),0);
  assert.equal(await library.locator('[data-review-avatar] strong').count(),0,'Teacher library is visual only');
  const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jN1sAAAAASUVORK5CYII=','base64');
  await library.locator('#reviewAvatarReplaceFile').setInputFiles({name:'review-fixture.png',mimeType:'image/png',buffer:pixel});
  await teacher.waitForFunction(()=>document.querySelector('#reviewAvatarMessage')?.textContent==='Avatar library saved');
  const replaced=await (await tc.request.get(BASE+'/api/avatar-library')).json();
  assert.match(JSON.parse(replaced.value).find(a=>a.key===key).image,/^data:image\//);
  await library.locator('#reviewAvatarRestore').click();
  await teacher.waitForFunction(()=>document.querySelector('#reviewAvatarMessage')?.textContent==='Avatar library saved');
  await library.locator('#reviewAvatarHide').click();
  await teacher.waitForFunction(()=>document.querySelector('#reviewAvatarMessage')?.textContent==='Avatar library saved');
  const code=await teacher.evaluate(()=>STUDENT_JOIN_CODE);
  await student.goto(BASE+'/?role=student&compact=1&code='+encodeURIComponent(code),{waitUntil:'domcontentloaded'});
  await student.waitForFunction(()=>typeof studentJoinMarkup==='function');
  // Enter the avatar stage using the validated session code if the QR link did not already do so.
  if(await student.locator('#joinCodeInput').isVisible()){
   await student.locator('#joinCodeInput').fill(code);
   await student.locator('#joinCodeBtn').click();
  }
  const grid=student.locator('.join-avatar-grid[data-review-unified-library]');
  await grid.waitFor();
  await student.waitForFunction(()=>document.querySelector('.join-avatar-grid')?.dataset.siAvatarEnhanced==='1');
  assert.equal(await grid.locator('[data-join-avatar]').count(),30);
  assert.equal(await student.locator('#reviewAvatarPage').textContent(),'Page 1 / 6');
  assert.equal(await student.locator('#reviewAvatarPrev').isDisabled(),true);
  assert.equal(await grid.locator('[data-join-avatar="'+key+'"]').count(),0);
  const seen=new Set();
  for(let page=0;page<6;page++){
    const keys=await grid.locator('[data-join-avatar]').evaluateAll(nodes=>nodes.map(n=>n.dataset.joinAvatar));
    assert.equal(keys.length,page===5?19:30);
    await student.waitForFunction(()=>[...document.querySelectorAll('.join-avatar-grid [data-join-avatar] img')].length===document.querySelectorAll('.join-avatar-grid [data-join-avatar]').length&&[...document.querySelectorAll('.join-avatar-grid [data-join-avatar] img')].every(img=>img.complete&&img.naturalWidth===160&&img.naturalHeight===160),null,{timeout:15000});
    for(const avatar of keys){assert.ok(!seen.has(avatar));seen.add(avatar);}
    if(page<5)await student.locator('#reviewAvatarNext').click();
  }
  assert.equal(seen.size,169);assert.ok(seen.has('custom_cinematic_170'));assert.ok(seen.has('builtin_crew_96'));
  assert.equal(await student.locator('#reviewAvatarNext').isDisabled(),true);
  await student.locator('#reviewAvatarPrev').click();
  assert.equal(await student.locator('#reviewAvatarPage').textContent(),'Page 5 / 6');
  for(let i=0;i<4;i++)await student.locator('#reviewAvatarPrev').click();
  // Review 39: measure actual portrait geometry at desktop sidecar and iPhone widths.
  for(const viewport of [{width:440,height:780},{width:390,height:650},{width:320,height:600}]){
   await student.setViewportSize(viewport);
   const layout=await grid.locator('[data-join-avatar]').evaluateAll(nodes=>{
    const rects=nodes.map(n=>n.getBoundingClientRect());
    return {squares:rects.every(r=>r.width>0&&Math.abs(r.width-r.height)<=2),separated:rects.every((r,i)=>rects.slice(i+1).every(q=>r.right<=q.left+1||q.right<=r.left+1||r.bottom<=q.top+1||q.bottom<=r.top+1)),fit:rects.every(r=>r.left>=-1&&r.right<=innerWidth+1)};
   });
   assert.ok(layout.squares&&layout.separated&&layout.fit,'Square, nonoverlapping avatar tiles at '+viewport.width+': '+JSON.stringify(layout));
   await student.screenshot({path:shots+'/student-avatars-'+viewport.width+'.png',fullPage:true});
  }
  await student.setViewportSize({width:440,height:780});
  await student.screenshot({path:shots+'/student-440.png',fullPage:true});
  await library.locator('#reviewAvatarHide').click();
  await teacher.waitForFunction(()=>document.querySelector('#reviewAvatarMessage')?.textContent==='Avatar library saved');
  await student.waitForFunction(k=>!!document.querySelector('.join-avatar-grid [data-join-avatar="'+k+'"]'),key,{timeout:15000});
  assert.equal(await grid.locator('[data-join-avatar]').count(),30);
  assert.equal(await grid.locator('[data-join-avatar] strong').count(),0,'No avatar name labels');
  await grid.locator('[data-join-avatar]').first().click();
  const name=student.locator('#joinStudentName');
  await name.waitFor();
  assert.ok(await name.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16),'Name input prevents iOS focus zoom');
  assert.equal(await name.inputValue(),'');
  assert.equal(await name.getAttribute('required'),'');
  await student.locator('#joinClassBtn').click();
  assert.match(await student.locator('#joinNameError').textContent(),/type your name/i);
  await name.fill('   ');
  await student.locator('#joinClassBtn').click();
  assert.equal(await name.isVisible(),true,'Whitespace cannot join');
  await name.fill('Review Student');
  await student.screenshot({path:shots+'/student-name-entry.png',fullPage:true});
  await student.locator('#joinClassBtn').click();
  await teacher.waitForFunction(()=>state.students.some(s=>s.n==='Review Student'&&s.avatarKey),null,{timeout:15000});
  await teacher.screenshot({path:shots+'/avatar-library.png',fullPage:true});
  // A real student hand signal updates the existing rail without auto-opening cards.
  await teacher.locator('#closeCustomRoster').click();
  await teacher.evaluate(()=>{state.screen='classroom';state.promptActive=false;render()});
  await trigger.click();await panel.waitFor();
  if(await handSwitch.getAttribute('aria-pressed')!=='true')await handSwitch.click();
  await teacher.keyboard.press('Escape');
  const hand=student.locator('#studentControls [data-class-action="hand"]');
  await student.waitForFunction(()=>{const b=document.querySelector('#studentControls [data-class-action="hand"]');return b&&!b.disabled},null,{timeout:15000});
  const buzzTrigger=teacher.locator('.review-alert-trigger[aria-controls="buzzPanel"]');
  const handTrigger=teacher.locator('.review-alert-trigger[aria-controls="attentionSummary"]');
  const handList=teacher.locator('#siR37HandList');
  const counts=await teacher.locator('.review-alert-trigger b').allTextContents();
  const initial=Number(await handTrigger.locator('b').textContent());
  assert.match(await handTrigger.textContent(),/Raised Hands/i);
  assert.equal(await teacher.locator('#siR36HandNotifications').count(),0);
  await hand.click();
  await teacher.waitForFunction(()=>state.alerts.some(a=>a.type==='hand'&&a.name==='Review Student'),null,{timeout:15000});
  await teacher.waitForFunction(n=>Number(document.querySelector('.review-alert-trigger[aria-controls="attentionSummary"] b').textContent)===n+1,initial);
  assert.equal(await handTrigger.getAttribute('data-pending'),'true');
  assert.equal(await teacher.locator('#attentionSummary').isVisible(),false);
  assert.equal(await teacher.locator('#buzzPanel').isVisible(),false);
  assert.deepEqual((await teacher.locator('.review-alert-trigger b').allTextContents()).slice(1),counts.slice(1),'Hand signal does not alter other alert counts');
  await teacher.screenshot({path:shots+'/raised-hands-collapsed.png',fullPage:true});
  await handTrigger.click();
  await handList.waitFor();
  assert.match(await handList.textContent(),/Review Student/);
  assert.equal(await handList.locator('.si-r37-hand-row').count(),1);
  await teacher.screenshot({path:shots+'/raised-hands-inbox.png',fullPage:true});
  await teacher.getByRole('button',{name:'Acknowledge raised hand from Review Student'}).click();
  await teacher.waitForFunction(()=>!state.alerts.some(a=>a.type==='hand'&&a.name==='Review Student'));
  await teacher.waitForFunction(n=>Number(document.querySelector('.review-alert-trigger[aria-controls="attentionSummary"] b').textContent)===n,initial);
  assert.equal(await handList.locator('.si-r37-hand-row').count(),0);
  assert.deepEqual((await teacher.locator('.review-alert-trigger b').allTextContents()).slice(1),counts.slice(1));
  await teacher.keyboard.press('Escape');
  assert.equal(await teacher.locator('#attentionSummary').isVisible(),false);
  await buzzTrigger.click();
  await teacher.locator('#buzzPanel').waitFor();
  assert.equal(await teacher.locator('#attentionSummary').isVisible(),false);
  await teacher.keyboard.press('Escape');
  // Review 46: with a real connected student, load, start, and return.
  await teacher.evaluate(()=>openApp('starwheel'));
  await teacher.locator('#starwheelAnswer').fill('');
  assert.match(await starwheelReadiness.textContent(),/Enter a puzzle answer/);
  await teacher.locator('#starwheelCategory').fill('Review puzzle');
  await teacher.locator('#starwheelAnswer').fill('ORANGE PLANET');
  await teacher.locator('[data-starwheel-mode="free"]').click();
  await teacher.waitForFunction(()=>document.querySelector('#siReviewStarwheelReadiness')?.dataset.ready==='true');
  await teacher.locator('#launchStarwheelBtn').click();
  await teacher.waitForFunction(()=>state.activityRun?.activityId==='starwheel-game'&&state.activityRun.phase==='lobby');
  await teacher.locator('#startActivityBtn').click();
  await teacher.waitForFunction(()=>state.activityRun?.phase==='running');
  // The compact companion intentionally hides the redundant legacy footer
  // button; the actual primary spin action is in the main response device.
  const spin=student.locator('#studentContent [data-starwheel-spin]');
  await spin.waitFor({timeout:15000});
  await spin.click();
  await teacher.waitForFunction(()=>Number(state.activityRun?.starwheel?.spinNonce||0)>0,null,{timeout:15000});
  await teacher.waitForFunction(()=>[...document.querySelectorAll('#activityControllerPanel .si-r43-live-art')].some(img=>img.complete&&img.naturalWidth>0));
  await teacher.screenshot({path:shots+'/starwheel-live.png',fullPage:true});
  await student.screenshot({path:shots+'/starwheel-student.png',fullPage:true});
  teacher.once('dialog',dialog=>dialog.accept());
  await teacher.locator('#activityControllerPanel').getByRole('button',{name:'Return to Activity Library',exact:true}).click();
  await teacher.waitForFunction(()=>!state.activityRun&&state.screen==='activities');
  await teacher.evaluate(()=>{state.screen='classroom';render()});
  // Review 40: one atomic pack save, stable IDs, no duplicate import, six pages.
  await teacher.locator('#openCustomRoster').click();await library.waitFor();
  const legacyKeys=await teacher.evaluate(()=>BUILTIN_AVATARS.map(a=>a.key));
  const previousStudentKey=await teacher.evaluate(()=>state.students.find(s=>s.n==='Review Student').avatarKey);
  const fixture=await teacher.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=80;
    const ctx=canvas.getContext('2d');
    return {format:'si-mothership-avatar-pack-v1',portraits:Array.from({length:170},(_,i)=>{
      ctx.fillStyle='rgb('+i+',100,'+(255-i)+')';ctx.fillRect(0,0,80,80);
      ctx.fillStyle='white';ctx.font='22px sans-serif';ctx.fillText(String(i),10,40);
      return {image:canvas.toDataURL('image/webp',.8)};
    })};
  });
  const upload=async pack=>library.locator('#reviewAvatarPackFile').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});
  await upload({...fixture,portraits:fixture.portraits.slice(0,169)});
  await teacher.waitForFunction(()=>document.querySelector('#reviewAvatarMessage')?.textContent.includes('exactly 170'));
  assert.equal(await library.locator('[data-review-avatar]').count(),170);
  await upload(fixture);
  await teacher.waitForFunction(()=>document.querySelector('#reviewAvatarMessage')?.textContent==='Avatar library saved',null,{timeout:30000});
  assert.equal(await library.locator('[data-review-avatar]').count(),170);
  const packRecords=JSON.parse((await (await tc.request.get(BASE+'/api/avatar-library')).json()).value);
  assert.equal(packRecords.filter(a=>a.pack==='cinematic-170-v1').length,170);
  assert.ok(legacyKeys.every(key=>packRecords.some(a=>a.key===key&&a.image)));
  assert.equal(await teacher.evaluate(()=>state.students.find(s=>s.n==='Review Student').avatarKey),previousStudentKey);
  await student.waitForFunction(key=>avatarAsset(key).image?.startsWith('data:image/webp;'),previousStudentKey,{timeout:15000});
  await upload(fixture);
  await teacher.waitForFunction(()=>document.querySelector('#reviewAvatarMessage')?.textContent==='Avatar library saved',null,{timeout:30000});
  assert.equal(await library.locator('[data-review-avatar]').count(),170,'Re-import is idempotent');
  const freshContext=await browser.newContext({viewport:{width:440,height:780}});
  try{
    const fresh=await freshContext.newPage();
    await fresh.goto(BASE+'/?role=student&compact=1&code='+encodeURIComponent(code),{waitUntil:'domcontentloaded'});
    if(await fresh.locator('#joinCodeInput').isVisible()){
      await fresh.locator('#joinCodeInput').fill(code);await fresh.locator('#joinCodeBtn').click();
    }
    const freshGrid=fresh.locator('.join-avatar-grid[data-review-unified-library]');
    await freshGrid.waitFor();
    const allKeys=new Set();
    for(let page=1;page<=6;page++){
      assert.equal(await fresh.locator('#reviewAvatarPage').textContent(),'Page '+page+' / 6');
      const keys=await freshGrid.locator('[data-join-avatar]').evaluateAll(nodes=>nodes.map(n=>n.dataset.joinAvatar));
      assert.equal(keys.length,page===6?20:30);
      for(const key of keys){assert.ok(!allKeys.has(key));allKeys.add(key);}
      if(page<6)await fresh.locator('#reviewAvatarNext').click();
    }
    assert.equal(allKeys.size,170);assert.ok(allKeys.has('custom_cinematic_170'));
    assert.equal(await fresh.locator('#reviewAvatarNext').isDisabled(),true);
  }finally{await freshContext.close();}
  assert.deepEqual(errors,[]);
  console.log('PASS Mission Control review: controls, alerts, avatar persistence and paginated student grid');
 }catch(e){await teacher.screenshot({path:shots+'/teacher-failure.png',fullPage:true}).catch(()=>{});await student.screenshot({path:shots+'/student-failure.png',fullPage:true}).catch(()=>{});throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
