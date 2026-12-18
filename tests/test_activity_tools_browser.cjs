const assert=require("node:assert/strict");
const fs=require("node:fs");
const {chromium}=require("playwright");
const BASE=process.env.LOCAL_URL||"http://127.0.0.1:8877";
(async()=>{
 fs.mkdirSync("/tmp/aac-v4-screens",{recursive:true});
 const browser=await chromium.launch({headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 const context=await browser.newContext({viewport:{width:1440,height:960}});
 const page=await context.newPage();
 const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 try{
  assert.equal((await page.request.post(BASE+"/api/teacher/login",{data:{key:"5030"}})).status(),200);
  await page.goto(BASE+"/?role=teacher",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__siV80ClassroomTools===true&&typeof render==="function",null,{timeout:25000});
  const registry=await page.evaluate(()=>APP_REGISTRY.filter(a=>["aac-plus","randomizer"].includes(a.id)));
  assert.deepEqual(registry.map(a=>a.id).sort(),["aac-plus","randomizer"]);
  assert.equal(await page.locator(".aac-plus-launch,.si-randomizer-launch").count(),0,"No special header shortcuts remain");
  const originals=await page.evaluate(()=>state.favoriteSlots.slice());
  await page.evaluate(()=>{state.screen="activities";state.activeApp=null;state.assigningSlot=null;render()});
  await page.waitForSelector('#activityGrid [data-open-app="randomizer"]',{state:"attached"});

  const review=await page.evaluate(()=>document.body.classList.contains("mission-review-console"));
  if(review){
   // The review deliberately replaces legacy graphic nodes with actual WebP
   // images and paginates the catalog. Search each app to measure only the
   // visible, loaded review artwork rather than hidden legacy decorations.
   // Four In Line and Signal Sequence are decorator-added cards rather than
   // APP_REGISTRY entries. Verify the actual catalog, including both.
   const required=["dominoes","word-grid","si-plus","cosmic-cards","minefield","vector","board","sketch","orbit","pixel","starwheel","crew-survey","million","match","scenario-builder","spotlight","bingo","scientific-calculator","aac-plus","randomizer","four-in-line","signal-sequence"];
   await page.waitForFunction(ids=>ids.every(id=>document.querySelector('#activityGrid .real-app-card [data-open-app="'+id+'"]')),required,{timeout:15000});
   await page.waitForSelector(".si-v2-page-label",{state:"attached"});
   const seen=new Set();
   for(let i=0;i<5;i++){
    const cards=page.locator("#activityGrid .activity-catalog-grid .real-app-card:visible");
    const ids=await cards.locator("[data-open-app]").evaluateAll(nodes=>nodes.map(n=>n.dataset.openApp));
    assert.ok(ids.length>0,"Catalog page contains activities");
    for(const id of ids){
     assert.ok(!seen.has(id),"Activity appears only once: "+id);seen.add(id);
     const card=cards.filter({has:page.locator('[data-open-app="'+id+'"]')});
     await page.waitForFunction(id=>{
      const card=[...document.querySelectorAll("#activityGrid .real-app-card")].find(c=>c.querySelector("[data-open-app]")?.dataset.openApp===id);
      return [...(card?.querySelectorAll(".act-icon img")||[])].some(img=>img.complete&&img.naturalWidth>0&&img.getBoundingClientRect().width>0&&getComputedStyle(img).visibility==="visible"&&getComputedStyle(img).opacity!=="0");
     },id,{timeout:15000});
     const geometry=await card.evaluate(el=>{
      const slot=el.querySelector(".act-icon").getBoundingClientRect();
      const images=[...el.querySelectorAll(".act-icon img")].filter(img=>img.complete&&img.naturalWidth>0&&getComputedStyle(img).visibility==="visible"&&getComputedStyle(img).opacity!=="0"&&img.getBoundingClientRect().width>0);
      return {width:slot.width,height:slot.height,images:images.map(img=>{const r=img.getBoundingClientRect();return {width:r.width,height:r.height,left:r.left,top:r.top,src:img.className}}),left:slot.left,top:slot.top};
     });
     assert.ok(geometry.images.some(a=>geometry.width>0&&geometry.height>0&&Math.abs(geometry.width-a.width)<4&&Math.abs(geometry.height-a.height)<4),id+" "+JSON.stringify(geometry));
    }
    const next=page.locator(".si-v2-next");
    if(!await next.isVisible()||!await next.isEnabled())break;
    await next.click();
   }
   assert.deepEqual([...seen].sort(),required.slice().sort(),"All 22 activities are reachable through pagination");
   console.log("PASS: all "+seen.size+" catalog illustrations and pagination");
   // Scenario Builder is hosted separately: mock its iframe so the review
   // test checks the actual Mothership wrapper without contacting production.
   await page.route("https://scenario-builder-web-production.up.railway.app/**",route=>route.fulfill({status:200,contentType:"text/html",body:"<main>Isolated Scenario Builder fixture</main>"}));
   await page.locator("#activityLibrarySearch").fill("Scenario Builder");
   await page.locator('#activityGrid [data-open-app="scenario-builder"]').click();
   const scenario=page.locator("#scenarioBuilderWorkspace");
   await scenario.waitFor({state:"visible"});
   await scenario.frameLocator("iframe").getByText("Isolated Scenario Builder fixture").waitFor();
   await scenario.getByRole("button",{name:"Maximize workspace"}).click();
   assert.equal(await scenario.evaluate(el=>el.classList.contains("sb-max")),true);
   await scenario.getByRole("button",{name:"Return to Activity Library",exact:true}).click();
   await scenario.waitFor({state:"hidden"});
   // Return to Activity Library must reset the stale search and category.
   await page.locator("#activityLibrarySearch").waitFor({state:"visible"});
   await page.waitForFunction(()=>activityLibraryQuery===""&&activityLibraryCategory==="all"&&document.querySelector('#activityGrid [data-open-app="aac-plus"]'),null,{timeout:15000});
   assert.equal(await page.locator("#activityLibrarySearch").inputValue(),"");
   // Separately exercise the library's visible search / clear controls.
   await page.locator("#activityLibrarySearch").fill("Scenario Builder");
   await page.waitForFunction(()=>activityLibraryQuery==="Scenario Builder"&&document.querySelector('#activityGrid [data-open-app="scenario-builder"]'));
   await page.locator("#activityLibrarySearchClear").click();
   await page.waitForFunction(()=>activityLibraryQuery===""&&document.querySelector('#activityGrid [data-open-app="aac-plus"]'),null,{timeout:15000});
   console.log("PASS: Scenario Builder wrapper return restores full catalog; native clear works");
  }else{
   // Every formerly plain-symbol activity uses the same full-bleed illustrated
   // card surface; legacy illustrated games retain their approved artwork.
   const unfinished=["DOMINOES","WORD GRID","MINEFIELD","VECTOR","ORBIT",
    "MILLION","SPOTLIGHT","SCIENTIFIC CALCULATOR","AAC+","RANDOMIZER"];
   await page.waitForFunction(names=>{
    const cards=[...document.querySelectorAll("#activityGrid .real-app-card")];
    return names.every(name=>cards.some(card=>card.querySelector("h3")?.textContent?.trim()===name
     &&card.querySelector(".act-icon .si-v90-graphic")));
   },unfinished,{timeout:12000});
   const artGeometry=await page.evaluate(names=>{
    return names.map(name=>{
     const card=[...document.querySelectorAll("#activityGrid .real-app-card")].find(c=>c.querySelector("h3")?.textContent?.trim()===name);
     const slot=card.querySelector(".act-icon").getBoundingClientRect();
     const art=card.querySelector(".act-icon .si-v90-graphic").getBoundingClientRect();
     return {name,slotWidth:slot.width,artWidth:art.width,slotHeight:slot.height,artHeight:art.height};
    });
   },unfinished);
   for(const art of artGeometry){
    assert.ok(Math.abs(art.artWidth-art.slotWidth)<4,JSON.stringify(art));
    assert.ok(Math.abs(art.artHeight-art.slotHeight)<4,JSON.stringify(art));
   }
 
   }

  await page.locator('#activityGrid [data-open-app="aac-plus"]').waitFor({state:"attached"});
  assert.equal(await page.locator('#activityGrid [data-open-app="aac-plus"]').count(),1);
  await page.locator('[data-activity-category="tools"]:visible').first().click();
  await page.locator('#activityGrid [data-open-app="randomizer"]').waitFor({state:"visible"});
  assert.equal(await page.locator('#activityGrid [data-open-app="randomizer"]').isVisible(),true);
  assert.equal(await page.locator('#activityGrid [data-open-app="aac-plus"]').isVisible(),true);
  // AAC+ opens a reusable floating teacher Studio, leaving Mothership untouched.
  const aacPopupPromise=page.waitForEvent("popup");
  await page.locator('#activityGrid [data-open-app="aac-plus"]').click();
  const aacPopup=await aacPopupPromise;
  await aacPopup.waitForLoadState("domcontentloaded");
  assert.ok(new URL(aacPopup.url()).pathname.startsWith("/aac"),"AAC+ studio route");
  await aacPopup.waitForFunction(()=>!!document.querySelector("#newBoard")?.onclick);
  assert.equal(await aacPopup.evaluate(()=>window.name),"siMothershipAACPlusStudio");
  assert.equal(await aacPopup.locator("#aacCloseWindow").count(),1);
  await aacPopup.waitForFunction(()=>document.querySelector(".aac-studio-hero-art img")?.naturalWidth>0);
  assert.equal(await aacPopup.locator("#libraryScreen").isVisible(),true);
  assert.equal(await aacPopup.locator("body.aac-art-v3").count(),1);
  for(const asset of ["header.png","hero.png","create-button.png","search-blank.png","board-shell.png","edit-button.png","secondary-button.png","footer.png","hologram.png"]){
   const response=await aacPopup.request.get(BASE+"/aac-plus-art/"+asset);
   assert.equal(response.status(),200,"Illustration missing: "+asset);
   assert.ok((await response.body()).length>1000,"Illustration empty: "+asset);
  }

  const qaTiles=Array.from({length:16},(_,i)=>({label:i===0?"More":"",symbol:"",color:"#075aa0",audio:null,image:null}));
  const created=await aacPopup.request.post(BASE+"/api/aac/boards",{
   data:{title:"Illustrated Layout QA",layout:"4x4",tiles:qaTiles}
  });
  assert.equal(created.status(),201,"Create a 4x4 test board");
  await aacPopup.reload({waitUntil:"domcontentloaded"});
  const card=aacPopup.locator(".aac-board-card").filter({hasText:"Illustrated Layout QA"});
  await card.waitFor({state:"visible"});
  assert.equal(await card.locator(".aac-board-thumbnail>div").count(),16);
  await aacPopup.locator("#boardSearch").fill("Illustrated Layout QA");
  assert.equal(await card.isVisible(),true,"Illustrated search retains real filtering");
  await aacPopup.locator("#boardSearch").fill("");
  await card.getByRole("button",{name:"Edit"}).click();
  await aacPopup.waitForFunction("document.getElementById(\"boardTitle\").value === \"Illustrated Layout QA\"");
  assert.equal(await aacPopup.locator("body.aac-art-v4").count(),1);
  await aacPopup.screenshot({path:"/tmp/aac-v4-screens/editor.png",fullPage:true});
  await aacPopup.locator("#backLibrary").click();
  const sharedCard=aacPopup.locator(".aac-board-card").filter({hasText:"Illustrated Layout QA"});
  aacPopup.once("dialog",dialog=>dialog.accept());
  await sharedCard.getByRole("button",{name:"Share"}).click();
  await aacPopup.locator("#shareScreen").waitFor({state:"visible"});
  assert.equal(await aacPopup.locator(".aac-share-qr img").count(),1);
  await aacPopup.waitForFunction(()=>document.querySelector("#shareQr")?.naturalWidth>0);
  assert.ok((await aacPopup.locator("#shareLink").inputValue()).includes("/aac/s/"));
  await aacPopup.screenshot({path:"/tmp/aac-v4-screens/share.png",fullPage:true});
  const sharedPath=new URL(await aacPopup.locator("#shareLink").inputValue()).pathname;
  const anonymous=await browser.newContext({viewport:{width:440,height:780}});
  const studentPage=await anonymous.newPage();
  await studentPage.goto(BASE+sharedPath,{waitUntil:"domcontentloaded"});
  await studentPage.waitForFunction(()=>document.querySelector("#studentTitle")?.textContent==="Illustrated Layout QA");
  assert.equal(await studentPage.locator("body.aac-art-v4").count(),1);
  assert.equal(await studentPage.locator('#studentTiles[data-layout="4x4"] .aac-tile').count(),16);
  assert.equal(await studentPage.locator("#studentTiles .aac-tile:disabled").count(),15);
  assert.equal(await studentPage.locator("#studentTiles .aac-tile.aac-text-only").count(),1);
  assert.ok(await studentPage.locator("#studentTiles .aac-tile").first().isEnabled());
  assert.ok(await studentPage.evaluate(()=>getComputedStyle(document.querySelector(".aac-student-console")).backgroundImage.includes("student-console.svg")));
  assert.ok(await studentPage.evaluate(()=>getComputedStyle(document.querySelector(".aac-tile:not(.aac-blank)")).backgroundImage.includes("communication-tile.svg")));
  await studentPage.screenshot({path:"/tmp/aac-v4-screens/student-mobile.png",fullPage:true});
  await anonymous.close();
  await aacPopup.locator("#shareBack").click();
  await aacPopup.locator("#newBoard").click();
  assert.equal(await aacPopup.locator("#editorScreen").isVisible(),true);
  await aacPopup.locator("#backLibrary").click();
  assert.equal(await aacPopup.locator("#libraryScreen").isVisible(),true);
  const closePromise=aacPopup.waitForEvent("close");
  aacPopup.once("dialog",async dialog=>{
   assert.match(dialog.message(),/Return to Activity Library/,"Warn before closing the studio");
   await dialog.accept();
  });
  await aacPopup.locator("#aacCloseWindow").click();
  await closePromise;
  assert.equal(page.isClosed(),false,"Mothership must remain open after AAC+ closes");
  assert.ok(page.url().includes("role=teacher"),"Main teacher deck stays available");

  const popupPromise=page.waitForEvent("popup");
  await page.locator('#activityGrid [data-open-app="randomizer"]').click();
  const popup=await popupPromise;
  await popup.waitForLoadState("domcontentloaded");
  assert.ok(popup.url().includes("/randomizer"));
  await popup.close();
  assert.deepEqual(await page.evaluate(()=>state.favoriteSlots.slice()),originals,"Browsing apps does not change shortcuts");
  const slot=await page.evaluate(()=>state.favoriteSlots.findIndex(x=>!x));
  if(slot<0){
   await page.evaluate(()=>{state.favoriteSlots[8]=null;render()});
  }
  await page.locator('#activityGrid [data-add-app="randomizer"]').click();
  const current=await page.evaluate(()=>state.favoriteSlots.slice());
  assert.ok(current.includes("randomizer"),"Randomizer should be assignable to a home shortcut");
  await page.evaluate(()=>{state.screen="classroom";render()});
  const button=page.locator('#homeAppGrid .app-shortcut').filter({hasText:"RANDOMIZER"});
  assert.equal(await button.count(),1);
  const secondPopup=page.waitForEvent("popup");
  await button.click();
  const opened=await secondPopup;
  assert.ok(opened.url().includes("/randomizer"));
  await opened.close();
  assert.deepEqual(errors,[]);
  console.log("PASS AAC+ and Randomizer Activities catalog, Tools filter, launch and native home shortcuts");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
