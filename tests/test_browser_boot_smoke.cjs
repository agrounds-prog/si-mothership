/* Real Chromium boot regression: don't let the generic "Prototype error" hide the stack.
   Probe local and public deployments without voting or modifying live classroom data. */
const {chromium}=require("playwright");
const roles=["teacher","student","shared"];
const hosts=[
  ["local",process.env.LOCAL_URL||"http://127.0.0.1:8877"],
  ...(process.env.MOTHERSHIP_LOCAL_ONLY==="1"?[]:[["production",process.env.PUBLIC_URL||"https://mothership-web-production.up.railway.app"]])
];
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--disable-dev-shm-usage","--no-sandbox"]});
 let failures=0;
 try{
 for(const [label,url] of hosts){
   for(const role of roles){
    const ctx=await browser.newContext({ignoreHTTPSErrors:false,viewport:{width:1440,height:900}});
    // Both local and live boot checks block third-party media. The public
    // probe tests unauthenticated HTTP startup only; all live transport and
    // classroom mutations are exercised against the disposable local server.
    await ctx.route("**/*",route=>{
      const req=route.request();
      if(new URL(req.url()).origin!==new URL(url).origin)return route.abort();
      if(label==="production"&&!["GET","HEAD"].includes(req.method()))return route.abort();
      return route.continue();
    });
    if(label==="production")await ctx.routeWebSocket("**/*",ws=>ws.close());
    const page=await ctx.newPage(),errors=[];
    page.on("pageerror",error=>errors.push(String(error.stack||error.message||error).slice(0,1900)));
    const target=url+(url.includes("?")?"&":"?")+"role="+role;
    try{
      let response=null;
      for(let attempt=0;attempt<4;attempt++){
        response=await page.goto(target,{waitUntil:"domcontentloaded",timeout:45000});
        if(response&&response.status()<500)break;
        if(label!=="production"||attempt===3)break;
        console.log(JSON.stringify({label,role,retryingHttp:response?.status(),attempt:attempt+1}));
        await page.waitForTimeout(2000+attempt*1000);
      }
      await page.waitForTimeout(1600);
      const info=await page.evaluate(()=>{
       const overlay=document.getElementById("bootError");
       const text=document.getElementById("bootErrorText");
       const style=overlay?getComputedStyle(overlay):null;
       const visible=!!overlay&&style.display!=="none"&&style.visibility!=="hidden";
       return {
        title:document.title,
        bootVisible:visible,
        bootText:visible?String(text?.textContent||"").slice(0,4000):"",
        quickPollScript:!!document.querySelector('script[src^="/quick-poll.js"]'),
        quickPollCSS:!!document.querySelector('link[href^="/quick-poll.css"]'),
        quickPollLauncher:!!document.getElementById("qpLauncher"),
        quickPollOverlay:!!document.getElementById("qpPublicOverlay")
       };
      });
      console.log(JSON.stringify({label,role,http:response?.status(),...info,pageErrors:errors.slice(0,5)}));
      if(!response||response.status()>=400||info.bootVisible||errors.length)failures++;
      if(!info.quickPollScript||!info.quickPollCSS)failures++;
      if(role==="teacher"){
        // Inspect the Quick Poll studio without changing classroom state.
        // Do not submit questions or vote on the live deployment.
        await page.evaluate(()=>document.getElementById("qpLauncher")?.click());
        await page.waitForTimeout(320);
        const studio=await page.evaluate(()=>({
          visible:!!document.querySelector("#qpDialog:not([hidden])"),
          editor:!!document.querySelector("#qpQuestion"),
          boot:document.getElementById("bootErrorText")?.textContent||""
        }));
        console.log(JSON.stringify({label,role:"studio",...studio,pageErrors:errors.slice(0,5)}));
        if(!studio.visible||!studio.editor||studio.boot||errors.length)failures++;
        if(label==="local"){
          // Exercise the actual authenticated teacher controls in a disposable
          // classroom. The unauthenticated role boot check above is retained.
          const auth=await ctx.request.post(url+'/api/teacher/login',{data:{key:'5030'}});
          if(auth.status()!==200)throw new Error('Local teacher login failed: '+auth.status());
          await page.goto(target,{waitUntil:'domcontentloaded'});
          await page.waitForFunction(()=>typeof render==='function'&&(!NETWORK_SYNC||networkHydrated),null,{timeout:15000});
          // Browser-only game simulation on the isolated local server.
          // No network write, no change to production classroom state.
          await page.evaluate(()=>{
            if(typeof state==="undefined")throw new Error("Classroom state unavailable");
            state.activityRun={activityId:"scope-probe",runToken:"scope-probe",phase:"lobby"};
            state.ended=false;
          });
          await page.waitForTimeout(1050); // > 3 iterations of the 320ms dock tick
          const game=await page.evaluate(()=>({
            dock:!!document.getElementById("siLiveControlDock"),
            caption:document.querySelector("#siControlName")?.textContent||"",
            boot:document.getElementById("bootErrorText")?.textContent||""
          }));
          console.log(JSON.stringify({label,role:"teacher-active-game",...game,
            pageErrors:errors.slice(-5)}));
          if(!game.dock||game.boot||errors.length)failures++;
          const dashboard=await page.evaluate(()=>{
            const nav=[...document.querySelectorAll('#teacherControlBar .single-mission-controls .control')];
            const shown=nav.filter(b=>b.getBoundingClientRect().width>0&&getComputedStyle(b).visibility!=='hidden');
            const end=document.getElementById('endBtn'),reset=document.getElementById('resetBtn');
            const top=document.querySelector('.topbar .top-actions');
            const menu=document.getElementById('reviewStudentControlsPanel');
            return {installed:document.body.classList.contains('si-v80-dashboard'),
              status:!!document.getElementById('siV80Information'),
              visible:shown.map(b=>b.querySelector('.copy b')?.textContent?.trim()),
              endInTop:!!end&&top?.contains(end),resetInTop:!!reset&&top?.contains(reset),
              pollOnlyInRow:!!document.getElementById('siQuickPollHomeBtn')&&
                getComputedStyle(document.getElementById('qpLauncher')).display==='none',
              icons:shown.filter(b=>b.querySelector('.ico')).length,
              studentControls:menu?.querySelectorAll('[data-control="ready"],[data-toggle],[data-send]').length||0,
              heroHidden:getComputedStyle(document.querySelector('#teacher .deck-header')).display==='none'};
          });
          console.log(JSON.stringify({label,role:'dashboard-layout',...dashboard}));
          const expected=['Lobby','Activities','Student Controls','Quick Poll'];
          if(!dashboard.installed||!dashboard.status||!dashboard.endInTop||
            !dashboard.resetInTop||!dashboard.pollOnlyInRow||!dashboard.heroHidden||
            dashboard.icons!==expected.length||dashboard.studentControls!==7||
            JSON.stringify(dashboard.visible)!==JSON.stringify(expected))failures++;
          // Actual Activity Library navigation, including the current card
          // images, category filter, pagination, launch actions and shortcuts.
          await page.evaluate(()=>{state.activityRun=null;state.screen='classroom';state.activeApp=null;state.ended=false;render()});
          await page.locator('#teacherControlBar [data-control="activities"]').click();
          await page.locator('#activitiesPanel .activity-library-filters button[data-activity-category="all"]').click();
          await page.waitForFunction(()=>{
            const panel=document.querySelector('#activitiesPanel');
            return panel?.classList.contains('si-v2-library')&&
              panel.querySelectorAll('.activity-catalog-grid .real-app-card:has([data-open-app])').length>=18;
          },null,{timeout:12000});
          const lib=await page.evaluate(()=>{
            const panel=document.querySelector('#activitiesPanel');
            const cards=[...panel.querySelectorAll('.activity-catalog-grid .real-app-card:has([data-open-app])')];
            const visible=cards.filter(c=>c.getBoundingClientRect().width>0);
            const first=visible[0],icon=first?.querySelector('.act-icon');
            const fs=first?Number.parseFloat(getComputedStyle(first.querySelector('h3')).fontSize):0;
            return {visible:!panel.classList.contains('hidden'),allCards:cards.length,
              illustrated:cards.filter(c=>!!c.querySelector('.act-icon :is(img,svg,.v562-art)')).length,
              visibleCount:visible.length,iconHeight:Math.round(icon?.getBoundingClientRect().height||0),fontSize:fs,
              columns:getComputedStyle(panel.querySelector('.activity-catalog-grid')).gridTemplateColumns.split(' ').filter(Boolean).length,
              search:!!panel.querySelector('#activityLibrarySearch'),
              filters:panel.querySelectorAll('.activity-library-filters button').length,
              primaryActions:cards.filter(c=>!!c.querySelector('[data-open-app]:not([disabled])')).length,
              pagination:!!panel.querySelector('.si-v2-pagination')};
          });
          console.log(JSON.stringify({label,role:'activity-library-current',...lib,pageErrors:errors.slice(-3)}));
          if(!lib.visible||lib.allCards<18||lib.illustrated!==lib.allCards||
             lib.visibleCount<1||lib.visibleCount>=lib.allCards||lib.iconHeight<60||lib.fontSize<12||
             lib.columns<3||!lib.search||lib.filters!==5||lib.primaryActions!==lib.allCards||!lib.pagination||errors.length)failures++;
          await page.locator('#activitiesPanel .activity-library-filters button[data-activity-category="games"]').click();
          await page.waitForFunction(()=>[...document.querySelectorAll('#activitiesPanel .activity-catalog-grid .real-app-card:has([data-open-app])')].every(c=>c.dataset.activityCategory==='games'));
          const gameFilter=await page.evaluate(()=>{
            const nodes=[...document.querySelectorAll('#activitiesPanel .activity-catalog-grid .real-app-card:has([data-open-app])')];
            return {count:nodes.length,categories:nodes.map(n=>n.dataset.activityCategory),
              icons:nodes.filter(n=>!!n.querySelector('.act-icon :is(img,svg,.v562-art)')).length};
          });
          console.log(JSON.stringify({label,role:'activity-library-filter',...gameFilter}));
          if(gameFilter.count<13||gameFilter.icons!==gameFilter.count||gameFilter.categories.some(x=>x!=='games'))failures++;
          await page.locator('#activitiesPanel .activity-library-filters button[data-activity-category="all"]').click();
          await page.locator('#toggleShortcutManagerBtn').click();
          const manager=await page.evaluate(()=>({
            open:document.querySelector('#activitiesPanel')?.classList.contains('shortcut-manager-view'),
            slots:document.querySelectorAll('#favoriteGrid .shortcut-manage-card').length,
            iconCount:document.querySelectorAll('#favoriteGrid .shortcut-manage-card:not(.empty) .shortcut-manage-icon :is(img,svg,.v562-art)').length,
            actions:document.querySelectorAll('#favoriteGrid [data-shortcut-replace]').length
          }));
          console.log(JSON.stringify({label,role:'activity-shortcut-manager-current',...manager}));
          if(!manager.open||manager.slots!==9||manager.iconCount<7||manager.actions!==9||errors.length)failures++;
          await page.locator('#toggleShortcutManagerBtn').click();
          await page.evaluate(()=>{state.screen='classroom';state.activeApp=null;state.activityRun=null;render()});
          // Test current alert triggers, not the deliberately hidden drawer panels.
          for(const width of [1920,1440,1280,768]){
            await page.setViewportSize({width,height:960});await page.waitForTimeout(120);
            const geometry=await page.evaluate(()=>{
              const rect=id=>{const r=document.querySelector(id).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width}};
              const buttons=[...document.querySelectorAll('#siV85AlertStack .review-alert-trigger')];
              const shortcuts=[...document.querySelectorAll('#homeAppGrid .app-shortcut')];
              return {home:rect('#teacherControlBar'),stack:rect('#siV85AlertStack'),roster:rect('#lobbyPanel'),preview:rect('.screen-dock'),
                triggers:buttons.map(b=>({id:b.getAttribute('aria-controls'),visible:b.getBoundingClientRect().width>0,expanded:b.getAttribute('aria-expanded')})),
                slots:shortcuts.length,shortcutsTop:rect('#appShortcutsPanel').top,
                overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
            });
            console.log(JSON.stringify({label,role:'teacher-geometry-current',viewport:width,...geometry}));
            if(geometry.slots!==9||geometry.overflow>4||geometry.shortcutsTop<geometry.home.bottom-2||
               geometry.triggers.length!==4||geometry.triggers.some(b=>!b.visible||b.expanded!=='false')||
               geometry.triggers.map(b=>b.id).join(',')!=='attentionSummary,buzzPanel,photoInboxPanel,helpInboxPanel'||
               (width>=1280&&(geometry.stack.top<geometry.home.bottom-3||geometry.roster.right>geometry.preview.right+4||geometry.stack.left<geometry.preview.right-4)))failures++;
          }
          await page.setViewportSize({width:1440,height:960});
          const populated=await page.evaluate(()=>{
            const fixtures=[
              ['buzzPanel','buzzRows','<div class="student-row inbox-student-row"><b>Test Buzz</b></div>','Test Buzz'],
              ['photoInboxPanel','photoRows','<div class="help-row photo-row"><b>Test Photo</b></div>','Test Photo'],
              ['helpInboxPanel','helpRows','<div class="help-message-row unread"><b>Test Help</b></div>','Test Help']
            ];
            return fixtures.map(([id,rows,markup,name])=>{
              const node=document.getElementById(rows),panel=document.getElementById(id);
              const button=document.querySelector('.review-alert-trigger[aria-controls="'+id+'"]');
              const saved=node.innerHTML,empty=panel.classList.contains('is-empty');
              panel.classList.remove('is-empty');node.innerHTML=markup;
              button.click();
              const visible=button.getAttribute('aria-expanded')==='true'&&panel.getBoundingClientRect().width>0&&node.textContent.includes(name);
              const bounds=panel.getBoundingClientRect();
              button.click();
              const closed=button.getAttribute('aria-expanded')==='false'&&getComputedStyle(panel).display==='none';
              node.innerHTML=saved;panel.classList.toggle('is-empty',empty);
              return {id,visible,closed,inBounds:bounds.left>=0&&bounds.right<=innerWidth+2&&bounds.top>=0&&bounds.bottom<=innerHeight+2};
            });
          });
          console.log(JSON.stringify({label,role:'populated-alert-drawers',populated}));
          if(populated.some(item=>!item.visible||!item.closed||!item.inBounds))failures++;
          await page.locator('#siQuickPollHomeBtn').click();
          const opened=await page.locator('#qpDialog').isVisible();
          console.log(JSON.stringify({label,role:'dashboard-quick-poll-launch',opened}));
          if(!opened||errors.length)failures++;
          // Quick Poll interaction test against isolated browser-mocked routes.
          // The production class and persistent database are never mutated.
          try{
            let simulated=null;
            let savedTemplates=[];
            let mockSid=await page.evaluate(()=>window.__SI_SESSION_ID__);
            let mockCode=await page.evaluate(()=>window.__SI_JOIN_CODE__);
            let stalePollRequests=0;
            await ctx.route('**/api/session/info',async route=>{
              await route.fulfill({status:200,contentType:'application/json',
                body:JSON.stringify({ok:true,session_id:mockSid,code:mockCode})});
            });
            await ctx.route('**/api/quick-poll/**',async route=>{
              const path=new URL(route.request().url()).pathname;
              const verb=route.request().method();
              const data=verb==='POST'?route.request().postDataJSON():{};
              const qs=new URL(route.request().url()).searchParams;
              if(path.endsWith('/state')&&qs.get('role')==='shared'&&qs.get('sid')!==mockSid){
                stalePollRequests++;
                await route.fulfill({status:403,contentType:'application/json',
                  body:JSON.stringify({error:'Invalid shared session'})});
                return;
              }
              let result={ok:true};
              if(path.endsWith('/state'))result={active:!!simulated,poll:simulated};
              else if(path.endsWith('/templates/delete')){
                savedTemplates=savedTemplates.filter(x=>x.id!==data.id);
              }
              else if(path.endsWith('/templates')){
                if(verb==='POST'){
                  const id='studio-saved-'+(savedTemplates.length+1);
                  savedTemplates.unshift({id,name:data.name,poll:data.poll});
                  result={ok:true,id};
                }else result={templates:savedTemplates};
              }
              else if(path.endsWith('/launch')){
                simulated={...data,id:'ui-regression-poll',phase:'open',round:1,
                  choices:data.choices.map((c,i)=>({...c,id:String(i)})),
                  counts:Object.fromEntries(data.choices.map((_,i)=>[String(i),0])),
                  voters:0,eligible:0,ownVote:null,endAt:null,sharedVisible:false};
              }else if(path.endsWith('/control')){
                if(data.action==='dismiss')simulated=null;
                else if(simulated){
                  if(data.action==='display')simulated.display=data.display;
                  else if(data.action==='share')simulated.sharedVisible=data.visible;
                  else simulated.phase=data.action==='close'?'closed':'open';
                }
              }
              await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
            });
            await page.reload({waitUntil:'domcontentloaded'});
            await page.waitForTimeout(450);
            // The isolated UI fixture mocks all poll API routes. Dismiss the
            // teacher login overlay visually so Playwright can exercise real
            // pointer interactions; no real API permissions are changed.
            await page.evaluate(()=>{
              document.getElementById('teacherLoginOverlay')?.classList.add('hidden');
              document.getElementById('teacher')?.classList.add('active');
            });
            await page.evaluate(()=>{
              const button=document.getElementById('siQuickPollHomeBtn');
              if(!button)throw Error('Quick Poll Home Row button missing');
              button.click();
            });
            const tabs=await page.locator('#qpDialog [role="tab"]').count();
            const initialTab=await page.locator('#qpDialog [role="tab"][aria-selected="true"]').getAttribute('data-qp-tab');
            const initialForm=await page.locator('#qpQuestion').count();
            console.log(JSON.stringify({label,role:'poll-studio-tabs',tabs,initialTab,initialForm}));
            if(tabs!==3||initialTab!=='create'||initialForm!==1)failures++;
            await page.locator('#qpDialog [data-qp-launch]').click();
            const warning=await page.locator('#qpTopError').textContent();
            const visible=await page.locator('#qpTopError').isVisible();
            console.log(JSON.stringify({label,role:'poll-form-validation',visible,warning}));
            if(!visible||!warning.includes('Enter your question'))failures++;
            await page.locator('#qpQuestion').fill('Choose our next classroom activity');
            await page.locator('#qpDialog [data-qp-tab="library"]').click();
            const starterCount=await page.locator('#qpDialog [data-qp-template]').count();
            await page.locator('#qpDialog .qp-studio-tab[data-qp-tab="create"]').click();
            const keptQuestion=await page.locator('#qpQuestion').inputValue();
            console.log(JSON.stringify({label,role:'poll-studio-navigation',starterCount,keptQuestion}));
            if(starterCount!==5||keptQuestion!=='Choose our next classroom activity')failures++;
            await page.locator('[data-qp-label="0"]').fill('Bingo');
            await page.locator('[data-qp-label="1"]').fill('Starwheel');
            page.once('dialog',prompt=>prompt.accept('Favorite Classroom Poll'));
            await page.locator('#qpDialog [data-qp-save]').click();
            await page.waitForFunction(()=>document.querySelector('#qpDialog [data-qp-save]')!==null,null,{timeout:9000});
            await page.locator('#qpDialog [data-qp-tab="library"]').click();
            await page.waitForFunction(()=>!!document.querySelector('#qpDialog [data-qp-load]'),null,{timeout:9000});
            const savedCount=await page.locator('#qpDialog [data-qp-load]').count();
            await page.locator('#qpDialog [data-qp-load]').click();
            const loadedQuestion=await page.locator('#qpQuestion').inputValue();
            console.log(JSON.stringify({label,role:'poll-studio-saved-library',savedCount,loadedQuestion}));
            if(savedCount!==1||loadedQuestion!=='Choose our next classroom activity')failures++;
            await page.locator('#qpDialog [data-qp-launch]').click();
            await page.waitForFunction(()=>document.querySelector('#qpTeacherLive')?.textContent?.includes('VOTING OPEN'),null,{timeout:8500});
            const currentTab=await page.locator('#qpDialog [role="tab"][aria-selected="true"]').getAttribute('data-qp-tab');
            const creationHidden=await page.locator('#qpQuestion').count()===0;
            console.log(JSON.stringify({label,role:'poll-launch-ui',
              currentTab,creationHidden,active:!!simulated,question:simulated?.question,choices:simulated?.choices?.map(x=>x.label)}));
            if(currentTab!=='live'||!creationHidden)failures++;
            if(!simulated||simulated.question!=='Choose our next classroom activity')failures++;
            const graphicStyleGallery=await page.evaluate(()=>({
              version:document.querySelector('#qpDialog .qp-v4-graphics-label strong')?.textContent||'',
              options:document.querySelectorAll('#qpDialog .qp-v4-display-tile').length,
              symbols:document.querySelectorAll('#qpDialog .qp-v4-display-tile .qp-style-art').length,
              selected:document.querySelectorAll('#qpDialog .qp-v4-display-tile.on').length
            }));
            console.log(JSON.stringify({label,role:'quick-poll-graphics-selector-v4',...graphicStyleGallery}));
            if(!graphicStyleGallery.version.includes('4.3')||graphicStyleGallery.options!==4||
              graphicStyleGallery.symbols!==4||graphicStyleGallery.selected!==1)failures++;

            // Teacher-only full-screen chart preview, with demo data strictly
            // local to this device; it MUST NOT send fake votes to students.
            const votesBeforePreview=JSON.stringify(simulated.counts);
            const pollShownBeforePreview=!!simulated.sharedVisible;
            const actualChoiceVotes=simulated.voters;
            await page.locator('#qpDialog [data-qp-preview-open]').click();
            await page.waitForFunction(()=>!!document.querySelector('#qpPublicOverlay.qp-v5-preview-mode .qp-v4-cards'),null,{timeout:8000});
            const previewDemo=await page.evaluate(()=>({
              header:document.querySelector('.qp-v5-preview-note')?.textContent||'',
              sampleVotes:[...document.querySelectorAll('#qpPublicOverlay .qp-v4-choice-numbers')]
                .map(node=>node.textContent.trim()),
              chartStyle:!!document.querySelector('#qpPublicOverlay .qp-v4-cards'),
              teacherOnly:!!document.querySelector('#qpPublicOverlay[aria-label*="Teacher-only"]'),
              showing:!!document.querySelector('#qpPublicOverlay .qp-v5-preview-modes button.active[data-qp-preview-mode="demo"]')
            }));
            console.log(JSON.stringify({label,role:'poll-teacher-only-fullscreen-demo',...previewDemo}));
            if(!previewDemo.header.includes('SAMPLE COUNTS')||!previewDemo.chartStyle||
              !previewDemo.teacherOnly||!previewDemo.showing||
              votesBeforePreview!==JSON.stringify(simulated.counts)||
              pollShownBeforePreview!==!!simulated.sharedVisible||simulated.voters!==actualChoiceVotes)failures++;
            await page.locator('#qpPublicOverlay [data-qp-preview-mode="live"]').click();
            const actualPreview=await page.evaluate(()=>({
              status:document.querySelector('.qp-v5-preview-note')?.textContent||'',
              votes:document.querySelector('.qp-v4-heading-totals')?.textContent||'',
              selected:document.querySelector('#qpPublicOverlay [data-qp-preview-mode="live"]')?.getAttribute('aria-pressed')
            }));
            if(!actualPreview.status.includes('LIVE CLASSROOM DATA')||
              !actualPreview.votes.includes('0')||actualPreview.selected!=='true')failures++;
            // Re-fetching unchanged poll data should preserve the DOM instance.
            await page.evaluate(()=>document.querySelector('#qpPublicOverlay .qp-v4-stage').dataset.stable='yes');
            await page.evaluate(()=>document.querySelector('#qpTeacherLive').dataset.stable='yes');
            await page.evaluate(()=>window.SIQuickPoll.refresh());
            if(await page.locator('#qpPublicOverlay .qp-v4-stage').getAttribute('data-stable')!=='yes'||
              await page.locator('#qpTeacherLive').getAttribute('data-stable')!=='yes')failures++;
            await page.keyboard.press('Escape');
            if(await page.locator('#qpPublicOverlay.qp-v5-preview-mode').count()!==0||
              !await page.locator('#qpDialog').isVisible())failures++;
            console.log(JSON.stringify({label,role:'poll-preview-close-no-side-effects',
              countsUnchanged:votesBeforePreview===JSON.stringify(simulated.counts),
              sharedUnchanged:pollShownBeforePreview===!!simulated.sharedVisible,
              actualPreview,pageErrors:errors.slice(-3)}));
            // The same chart must be visible in the teacher mirror and in the
            // independent second-screen role. The test's route interception
            // prevents any writes to Railway's real classroom.
            const sharedPage=await ctx.newPage();
            await sharedPage.goto(url+'/?role=shared',{waitUntil:'domcontentloaded'});
            await sharedPage.waitForTimeout(250);
            await sharedPage.evaluate(()=>window.SIQuickPoll.refresh(true));
            const initiallyHidden=await sharedPage.locator('#qpPublicOverlay').evaluate(el=>el.hidden);
            const initialMirrorHidden=await page.locator('#qpMirrorPreview').evaluate(el=>el.hidden);
            if(!initiallyHidden||!initialMirrorHidden)failures++;
            for(const [mode,chart] of [['bars','.qp-v4-bars'],['donut','.qp-v4-ring'],
                                       ['showdown','.qp-v4-versus'],['cards','.qp-v4-cards']]){
              await page.locator('#qpDialog [data-qp-display="'+mode+'"]').click();
              await page.waitForFunction(mode=>document.querySelector('#qpTeacherLive button.on[data-qp-display="'+mode+'"]'),mode,{timeout:8000});
              if(mode==='bars')await page.locator('#qpDialog [data-qp-share="show"]').click();
              await page.waitForFunction(()=>!document.getElementById('qpMirrorPreview')?.hidden,null,{timeout:8000});
              await sharedPage.evaluate(()=>window.SIQuickPoll.refresh(true));
              const projected=await sharedPage.locator('#qpPublicOverlay').evaluate(el=>!el.hidden);
              const rendered=await sharedPage.locator('#qpPublicOverlay '+chart).count();
              const miniSelector={bars:'.qp-mirror-bars',donut:'.qp-mirror-donut',
                showdown:'.qp-mirror-showdown',cards:'.qp-mirror-cards'}[mode];
              const mirrored=await page.locator('#qpMirrorPreview '+miniSelector).count();
              console.log(JSON.stringify({label,role:'poll-projector-mode',mode,projected,rendered,mirrored}));
              if(!projected||!rendered||!mirrored)failures++;
            }
            await page.locator('#qpDialog [data-qp-share="hide"]').click();
            await page.waitForFunction(()=>document.querySelector('#qpMirrorPreview')?.hidden,null,{timeout:8000});
            await sharedPage.evaluate(()=>window.SIQuickPoll.refresh(true));
            if(!await sharedPage.locator('#qpPublicOverlay').evaluate(el=>el.hidden))failures++;
            await page.locator('#qpDialog [data-qp-control="close"]').click();
            await page.waitForFunction(()=>document.querySelector('#qpTeacherLive')?.textContent?.includes('POLL CLOSED'),null,{timeout:8500});
            page.once('dialog',dialog=>dialog.accept());
            await page.locator('#qpDialog [data-qp-control="dismiss"]').click();
            await page.waitForFunction(()=>document.querySelector('#qpTeacherLive')?.textContent?.includes('Create and send'),null,{timeout:8500});
            console.log(JSON.stringify({label,role:'poll-dismiss-ui',cleaned:!simulated,pageErrors:errors.slice(-3)}));
            if(simulated||errors.length)failures++;

            // Reset Session rotates the server's session ID while the old
            // Shared Screen tab remains open; the next poll must reconnect.
            mockSid='ui-regression-session-after-reset';
            mockCode='N3W7';
            await page.locator('#qpDialog [data-qp-new]').click();
            await page.locator('#qpQuestion').fill('Second poll after session reset');
            await page.locator('[data-qp-label="0"]').fill('First');
            await page.locator('[data-qp-label="1"]').fill('Second');
            await page.locator('#qpDialog [data-qp-launch]').click();
            await page.waitForFunction(()=>document.querySelector('#qpTeacherLive')?.textContent?.includes('Second poll after session reset'),null,{timeout:9000});
            await page.locator('#qpDialog [data-qp-display="donut"]').click();
            await page.locator('#qpDialog [data-qp-share="show"]').click();
            await page.waitForFunction(()=>!document.getElementById('qpMirrorPreview')?.hidden,null,{timeout:8000});
            await sharedPage.evaluate(()=>window.SIQuickPoll.refresh(true));
            await sharedPage.waitForFunction(()=>{
              const root=document.querySelector('#qpPublicOverlay');
              return root&&!root.hidden&&root.textContent.includes('Second poll after session reset')&&
                !!root.querySelector('.qp-v4-ring');
            },null,{timeout:13000});
            const secondResult=await sharedPage.evaluate(()=>({
              currentSession:window.SIQuickPoll?.sessionId,
              visible:!document.getElementById('qpPublicOverlay').hidden,
              question:document.querySelector('#qpPublicOverlay h1')?.textContent,
              donut:!!document.querySelector('#qpPublicOverlay .qp-v4-ring')
            }));
            console.log(JSON.stringify({label,role:'quick-poll-after-reset',
              stalePollRequests,secondResult,projected:!!simulated?.sharedVisible,pageErrors:errors.slice(-3)}));
            if(stalePollRequests<1||!secondResult.visible||!secondResult.donut||
               !secondResult.question.includes('Second poll')||errors.length)failures++;
            await sharedPage.close();
          }catch(e){failures++;console.log(JSON.stringify({label,role:'quick-poll-ui-e2e',error:String(e.stack||e)}));}

          // SI+ persistence and stable YouTube media. Runs ONLY against local
          // isolated SQLite storage; never reset or save to live production.
          try{
            const siCtx=await browser.newContext({viewport:{width:1440,height:900}});
            await siCtx.route("**/*",route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
            try{
              const auth=await siCtx.request.post(url+'/api/teacher/login',{
                data:{key:'5030',remember:false}});
              if(auth.status()!==200)throw Error('SI+ local login failed '+auth.status());
              const si=await siCtx.newPage(),siErrors=[];
              si.on('pageerror',e=>siErrors.push(String(e.message||e)));
              await si.goto(url+'/?role=teacher',{waitUntil:'domcontentloaded'});
              await si.waitForFunction(()=>typeof openNewPresentation==='function'&&(!NETWORK_SYNC||networkHydrated),null,{timeout:15000});
              const deckId=await si.evaluate(()=>{
                if(typeof openNewPresentation!=='function')throw Error('SI+ builder unavailable');
                openNewPresentation();
                const ed=state.presentationEditor;
                ed.draft.deckTitle='SI+ Browser Persistence Regression';
                ed.draft.name=ed.draft.deckTitle;
                ed.draft.slides[0].title='YouTube Player Stability';
                ed.draft.slides[0].text='Text stays legible during updates';
                ed.draft.slides[0].youtube='https://youtu.be/QATestVid01';
                renderPresentationBuilder();
                return ed.draft.id;
              });
              await si.waitForFunction(()=>document.querySelector('#siPlusVideoPreview .si-plus-video-thumb img'),null,{timeout:10000});
              const videoPreview=await si.locator('#siPlusVideoPreview .si-plus-video-thumb img').count();
              if(videoPreview!==1)failures++;
              await si.locator('#savePresentationBtn').click();
              await si.waitForFunction(id=>{
                return !state.presentationEditor&&state.activities.some(a=>String(a.id)===String(id));
              },deckId,{timeout:12000});
              const key='siMothership.presentations.v1';
              const store=await (await siCtx.request.get(url+'/api/storage')).json();
              const persisted=JSON.parse(store.items?.[key]||'[]');
              const match=persisted.find(a=>String(a.id)===String(deckId));
              const saveVerified=!!match&&match.slides[0].youtube.includes('youtu.be');
              console.log(JSON.stringify({label,role:'si-plus-save-confirmed',
                saveVerified,remoteDeckCount:persisted.length,videoPreview,errors:siErrors.slice(-2)}));
              if(!saveVerified||siErrors.length)failures++;
              const previousSession=(await (await siCtx.request.get(url+'/api/session/info')).json()).session_id;
              const resetResponse=si.waitForResponse(response=>response.url().endsWith('/api/session/new')&&response.request().method()==='POST');
              await si.evaluate(()=>document.getElementById('resetBtn').click());
              const reset=await resetResponse;
              const nextSession=await reset.json();
              if(!reset.ok()||!previousSession||!nextSession.session_id||nextSession.session_id===previousSession)throw Error('Reset did not rotate the local classroom session');
              await si.waitForFunction(id=>
                !state.activityRun&&state.activities.some(a=>String(a.id)===String(id)),deckId,
                {timeout:12000});
              await si.reload({waitUntil:'domcontentloaded'});
              await si.waitForFunction(()=>!NETWORK_SYNC||networkHydrated,null,{timeout:15000});
              const recovery=await si.evaluate(id=>{
                return {deck:state.activities.find(a=>String(a.id)===String(id))?.deckTitle||'',
                  server:JSON.parse(window.__SI_STORAGE_SNAPSHOT__?.['siMothership.presentations.v1']||'[]').some(a=>String(a.id)===String(id))};
              },deckId);
              console.log(JSON.stringify({label,role:'si-plus-after-reset-reload',...recovery}));
              if(!recovery.deck.includes('Browser Persistence')||!recovery.server)failures++;
              // The projection is rendered without autoplay and without
              // navigating to YouTube; only verify DOM node stability.
              const stable=await si.evaluate(id=>{
                state.activityRun={activityId:id,phase:'running',runToken:'si-plus-test',slideIndex:0,responses:{},showResults:false};
                state.screen='activity';
                renderPublic();
                const old=document.querySelector('#sharedContent .si-plus-video-frame iframe');
                if(!old)return {present:false};
                state.students.push({n:'Test Student',offline:false});
                for(let i=0;i<6;i++)renderPublic();
                const current=document.querySelector('#sharedContent .si-plus-video-frame iframe');
                const fallback=document.querySelector('#sharedContent .si-plus-video-fallback');
                const videoBox=document.querySelector('#sharedContent .si-plus-video-frame');
                return {present:true,sameIframe:old===current,
                  fallback:!!fallback?.href?.includes('youtube.com/watch'),
                  playerOnly:!!videoBox.closest('.si-plus-video-only-content'),
                  api:!!current?.src.includes('enablejsapi=1')&&!!current?.src.includes('origin='),
                  aspect:getComputedStyle(videoBox).aspectRatio,
                  title:current?.title};
              },deckId);
              console.log(JSON.stringify({label,role:'si-plus-player-no-flicker',...stable,errors:siErrors.slice(-2)}));
              if(!stable.present||!stable.sameIframe||!stable.api||(!stable.playerOnly&&!stable.fallback)||siErrors.length)failures++;
            }finally{await siCtx.close();}
          }catch(e){failures++;console.log(JSON.stringify({label,role:'si-plus-persistence-e2e',error:String(e.stack||e)}));}

        }
      }
    }catch(e){failures++;console.log(JSON.stringify({label,role,error:String(e.stack||e)}));}
    await ctx.close();
   }
 }
 }finally{await browser.close();}
 if(failures){console.error("Browser startup failures:",failures);process.exitCode=1;}
 else console.log("Browser startup passed for teacher, student, shared roles on "+hosts.map(([label])=>label).join(", ")+".");
})().catch(e=>{console.error(e);process.exitCode=1;});
