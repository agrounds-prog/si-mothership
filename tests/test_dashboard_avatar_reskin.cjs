/* Command Deck regression: verify the approved consolidated controls, raster
 * artwork, responsive geometry and real Activity Library launch controls.
 */
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const base=process.env.LOCAL_URL||"http://127.0.0.1:8877";
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
 page.on("pageerror",e=>errors.push(String(e.message||e)));
 try{
  const auth=await page.request.post(base+"/api/teacher/login",{data:{key:"5030"}});
  assert.equal(auth.status(),200,"Teacher test login is available");
  const response=await page.goto(base+"/?role=teacher",{waitUntil:"domcontentloaded",timeout:40000});
  assert.equal(response.status(),200);
  await page.waitForFunction(()=>document.body.classList.contains("si-v80-dashboard")&&
    !!document.querySelector("#homeAppGrid")&&
    !!document.querySelector("#reviewStudentControlsPanel"),{timeout:15000});
  for(const width of [1920,1440,1280,768]){
   await page.setViewportSize({width,height:1080});await page.waitForTimeout(120);
   const v=await page.evaluate(()=>{
    const find=x=>document.querySelector(x),rect=x=>x?.getBoundingClientRect();
    const top=rect(find("header.topbar")),home=rect(find("#teacherControlBar")),
     roster=rect(find("#lobbyPanel")),screen=rect(find(".screen-dock")),
     stack=rect(find("#siV85AlertStack")),shortcuts=rect(find("#appShortcutsPanel")),
     bar=find("#teacherControlBar .single-mission-controls"),
     controls=[...bar.querySelectorAll(".control")].filter(el=>el.getBoundingClientRect().width>0&&getComputedStyle(el).visibility!=="hidden"),
     tiles=[...find("#homeAppGrid").querySelectorAll(".app-shortcut")];
    const current=find("header.topbar .si-v80-end-session"),
     bg=x=>getComputedStyle(x).backgroundImage,
     background=bg(find("#teacher .mission-grid")),chassis=getComputedStyle(find("#lobbyPanel")).borderImageSource;
    return {top:top?.bottom,home:home?.bottom,roster:roster?.top,
     screen:screen?.top,stack:stack?.top,shortcuts:shortcuts?.top,
     controls:controls.map(c=>c.id||c.dataset.control),shortcutsCount:tiles.length,
     background,chassis,
     homeButtonMatches:controls.every(c=>c.textContent.trim().length>0&&c.querySelector(".ico")),
     right:screen?.right,rosterRight:roster?.right,
     alertLeft:stack?.left,
     horizontalOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
     endVisible:!!current&&getComputedStyle(current).display!=="none"
    };
   });
   console.log(JSON.stringify({test:"Avatar polish Home geometry and art",width,...v}));
   assert.ok(v.controls.includes("lobby")&&v.controls.includes("activities")&&v.controls.includes("reviewStudentControls"),"Primary navigation and consolidated Student Controls remain visible");
   assert.equal(v.shortcutsCount,9,"Nine original favorite slots preserved");
   assert.ok(v.homeButtonMatches,"Visible Home buttons have labels and icons");
   assert.ok(v.endVisible,"End Session remains available");
   assert.ok(v.background.includes("mission-review-art/bridge.webp"),"Approved dashboard bridge art applied");
   assert.ok(v.chassis.includes("mission-review-art/chassis.png"),"Approved raster panel artwork applied");
   assert.ok(v.horizontalOverflow<=4,"No horizontal dashboard stretching");
   assert.ok(v.shortcuts>=v.home-2,"Shortcuts remain below Home row");
   if(width>=1280){
    assert.ok(v.roster>=v.home-3,"Roster stays below Home row");
    assert.ok(v.screen>=v.home-3,"Shared preview stays below Home row");
    assert.ok(v.stack>=v.home-3,"Alert stack stays below Home row");
    assert.ok(v.rosterRight<=v.right+4,"Roster stays left of shared preview");
    assert.ok(v.alertLeft>=v.right-4,"Alerts stay right of shared preview");
   }
  }
  // Activity Library decorative changes must not interfere with button click path.
  await page.setViewportSize({width:1440,height:960});
  const toggle=page.locator("#reviewStudentControls");
  await toggle.click();
  const menu=page.locator("#reviewStudentControlsPanel");
  assert.equal(await toggle.getAttribute("aria-expanded"),"true");
  for(const selector of ['[data-control="ready"]','[data-toggle="hand"]','[data-toggle="buzz"]','[data-toggle="help"]','[data-toggle="picture"]','[data-send="emotion"]','[data-send="understanding"]']){
   assert.equal(await menu.locator(selector).count(),1,"Each original student control is retained in the menu");
   assert.ok(await menu.locator(selector).isVisible(),selector+" is visible when menu opens");
  }
  await page.keyboard.press("Escape");
  assert.equal(await toggle.getAttribute("aria-expanded"),"false");
  assert.equal(await menu.isVisible(),false);
  for(const name of ["attentionSummary","buzzPanel","photoInboxPanel","helpInboxPanel"]){
   const trigger=page.locator('.review-alert-trigger[aria-controls="'+name+'"]');
   assert.equal(await trigger.count(),1);
   await trigger.click();
   assert.equal(await trigger.getAttribute("aria-expanded"),"true");
   assert.ok(await page.locator("#"+name).isVisible());
   await page.keyboard.press("Escape");
   assert.equal(await trigger.getAttribute("aria-expanded"),"false");
  }
  for(const src of ["/mission-review-art/bridge.webp","/mission-review-art/chassis.png"]){
   assert.ok(await page.evaluate(src=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img.naturalWidth>0);img.onerror=()=>resolve(false);img.src=src}),src),"Approved artwork decodes: "+src);
  }
  // Open the workspace with the actual navigation button, not an internal
  // renderer call that can leave the library attached but hidden.
  await page.locator('#teacherControlBar [data-control="activities"]').click();
  await page.locator('#activitiesPanel [data-activity-category="all"]').click();
  await page.locator('#activitiesPanel .activity-catalog-grid .real-app-card').first().waitFor({state:"visible",timeout:10000});
  // The final art pass replaces the chassis border on image-ready cards.
  // Verify the actual decoded raster asset instead of the superseded frame CSS.
  // The catalog is paginated: search each illustration to bring its card
  // onto the visible page before measuring it. Off-page cards are inert.
  for(const [id,query] of [["si-plus","SI+"],["four-in-line","Four In Line"],["signal-sequence","Signal Sequence"]]){
   await page.locator("#activityLibrarySearch").fill(query);
   const card=page.locator('#activitiesPanel .activity-catalog-grid .real-app-card:has([data-open-app="'+id+'"])');
   await card.waitFor({state:"visible",timeout:10000});
   await page.waitForFunction(id=>{
    const card=document.querySelector('#activitiesPanel .activity-catalog-grid .real-app-card:has([data-open-app="'+id+'"])');
    const img=card?.querySelector(".act-icon img.si-r28-image");
    return !!img&&img.complete&&img.naturalWidth>0&&img.getBoundingClientRect().width>0;
   },id,{timeout:15000});
   assert.ok(await card.locator('[data-open-app="'+id+'"]').isVisible(),"Launch button remains visible alongside the artwork");
   console.log("CATALOG ART",id,"decoded and visible");
  }
  await page.locator("#activityLibrarySearch").fill("");
  await page.waitForFunction(()=>{
   const root=document.querySelector("#activitiesPanel .activity-catalog-grid");
   const img=root?.querySelector(".real-app-card:has([data-open-app='si-plus']) .act-icon img.si-r28-image");
   return root?.querySelectorAll(".real-app-card").length>=16&&img?.naturalWidth>0;
  });
  const lib=await page.evaluate(()=>{
   const root=document.querySelector("#activitiesPanel"),card=root?.querySelector(".activity-catalog-grid .real-app-card:has([data-open-app='si-plus'])"),
      icon=card?.querySelector(".act-icon"),cta=card?.querySelector(".real-app-actions [data-open-app='si-plus']");
   return {classes:root.className,cards:root.querySelectorAll(".real-app-card").length,
     gradient:card?getComputedStyle(card).backgroundImage:"",
     decodedIcon:icon?.querySelector("img.si-r28-image")?.naturalWidth||0,
     ctaReady:!!cta&&!cta.disabled&&cta.tagName==="BUTTON"};
  });
  assert.ok(lib.cards>=16,"Activity Library still shows complete app set");
  assert.ok(lib.gradient.includes("gradient")&&lib.decodedIcon>0,"Final catalog styling and decoded raster illustration loaded");
  assert.ok(lib.ctaReady,"Original Activity Library launch control remains available");
  assert.deepEqual(errors,[],"No runtime errors");
  console.log(JSON.stringify({test:"Avatar reskin Activities card decoration",...lib}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
