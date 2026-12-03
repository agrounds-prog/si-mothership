const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const BASE=process.env.LOCAL_URL||"http://127.0.0.1:8887";
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:900}});
  const errors=[];page.on("pageerror",e=>errors.push(String(e)));
  await page.request.post(BASE+"/api/teacher/login",{data:{key:"5030"}});
  await page.goto(BASE+"/?role=teacher",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>networkHydrated);
  await page.evaluate(()=>{state.activityRun=null;openApp("pixel")});
  await page.locator('[data-pixel-style="focus"]').click();
  const picker=page.locator("#pixelDistortionStyle");
  await picker.waitFor();assert.equal(await picker.isEnabled(),true);
  const modes=["mosaic","blur","glitch","shuffle","mixed","random"];
  assert.deepEqual(await picker.locator("option").evaluateAll(options=>options.map(o=>o.value)),modes);
  for(const mode of modes){
   await picker.selectOption(mode);
   assert.equal(await page.evaluate(()=>ensurePixelDraft().distortionStyle),mode);
   await page.locator("#launchPixelBtn").click();
   await page.waitForFunction(()=>state.activityRun?.activityId==="pixel-game");
   const actual=await page.evaluate(()=>state.activityRun.pixelConfig.distortionStyle);
   if(mode==="random")assert.ok(modes.slice(0,5).includes(actual));else assert.equal(actual,mode);
   await page.locator("#startActivityBtn").click();
   await page.waitForFunction(effect=>Array.from(document.querySelectorAll("[data-pixel-focus-canvas]")).some(c=>c.__pixelFocusKey?.endsWith("|"+effect+"|0")),actual);
   await page.locator("#pixelRevealAllBtn").click();
   await page.waitForFunction(()=>state.activityRun.pixelRevealAll&&Array.from(document.querySelectorAll("[data-pixel-focus-canvas]")).some(c=>c.__pixelFocusKey?.endsWith("|10")));
   await page.evaluate(()=>{state.activityRun=null;openApp("pixel")});
   await picker.waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log("Pixel Reveal distortion selector and all six launches passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
