/* Scenario Builder release acceptance. All data and microphone are synthetic.
   Run only against a local copy of the exact deployed scenario source. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const BASE=process.env.SCENARIO_QA_URL||'http://127.0.0.1:8918';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE))throw Error('Local scenario QA only');
const OUT=process.env.QA_OUT||'/tmp/scenario-builder-qa';
fs.mkdirSync(OUT,{recursive:true});
function wav(freq,seconds){
 const sr=22050,n=Math.round(sr*seconds),b=Buffer.alloc(44+n*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(i*freq*2*Math.PI/sr)*6000),44+i*2);return b;
}
async function waitText(loc,re){await loc.page().waitForFunction(({selector,pattern})=>new RegExp(pattern,'i').test(document.querySelector(selector)?.textContent||''),{selector:'#status',pattern:re.source},{timeout:20000})}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,permissions:['microphone']});
 const fixture=await context.newPage();
 await fixture.setViewportSize({width:1280,height:720});
 await fixture.setContent('<body style="margin:0;background:#1e345a"><div style="position:absolute;left:10%;top:13%;width:33%;height:22%;border-radius:35px;background:white;display:grid;place-items:center;font:28px sans-serif">QA dialogue A</div><div style="position:absolute;left:57%;top:38%;width:33%;height:21%;border-radius:35px;background:white;display:grid;place-items:center;font:28px sans-serif">QA dialogue B</div></body>');
 const image=await fixture.screenshot();await fixture.close();
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.goto(BASE);await p.locator('#imageUpload').setInputFiles({name:'qa-comic.png',mimeType:'image/png',buffer:image});
  await waitText(p.locator('#status'),/Comic loaded/);
  async function mark(a,b){
   await p.locator('#mark').click();await p.locator('#teacherStage').scrollIntoViewIfNeeded();const r=await p.locator('#teacherStage').boundingBox();
   await p.mouse.move(r.x+r.width*a[0],r.y+r.height*a[1]);await p.mouse.down();await p.mouse.move(r.x+r.width*b[0],r.y+r.height*b[1],{steps:10});await p.mouse.up();
  }
  await mark([.10,.13],[.43,.35]);await p.locator('#bubbleLabel').fill('QA A');await p.locator('#bubblePrompt').fill('What would you do next?');
  await p.locator('#audioUpload').setInputFiles({name:'line-a.wav',mimeType:'audio/wav',buffer:wav(440,1.4)});await waitText(p.locator('#status'),/Recording attached to bubble 1/);
  await mark([.57,.38],[.90,.59]);await p.locator('#bubbleLabel').fill('QA B');
  await p.locator('#audioUpload').setInputFiles({name:'line-b.wav',mimeType:'audio/wav',buffer:wav(660,1.1)});await waitText(p.locator('#status'),/Recording attached to bubble 2/);
  assert.equal(await p.locator('#bubbleList .item').count(),2);
  // Record using a synthetic microphone, not a physical student's microphone.
  await p.locator('#startRecord').click();await p.waitForFunction(()=>!document.querySelector('#stopRecord').disabled);
  await p.waitForTimeout(1100);await p.locator('#stopRecord').click();
  await p.waitForFunction(()=>/Recording saved/.test(document.querySelector('#recordStatus').textContent));
  await p.locator('#audioUpload').setInputFiles({name:'line-b.wav',mimeType:'audio/wav',buffer:wav(660,1.1)});await waitText(p.locator('#status'),/Recording attached to bubble 2/);
  await p.locator('#scenarioTitle').fill('QA Release Scenario');await p.locator('#dialogueGap').fill('0.5');await p.locator('#dialogueGap').blur();
  await p.locator('#moveUp').click();assert.match(await p.locator('#bubbleList .item').first().textContent(),/QA B/);await p.locator('#moveDown').click();
  await p.locator('#saveProject').click();await waitText(p.locator('#status'),/Saved on this device/);
  const saved=await Promise.all([p.waitForEvent('download'),p.locator('#exportProject').click()]);const jsonFile=path.join(OUT,'qa.scenario.json');await saved[0].saveAs(jsonFile);
  const project=JSON.parse(fs.readFileSync(jsonFile));assert.equal(project.title,'QA Release Scenario');assert.equal(project.bubbles.length,2);assert.equal(project.gapSeconds,.5);assert.ok(project.bubbles.every(b=>b.audio.startsWith('data:audio/wav;base64,')));
  await p.reload();await p.waitForFunction(()=>document.querySelectorAll('#bubbleList .item').length===2);assert.equal(await p.locator('#scenarioTitle').inputValue(),'QA Release Scenario');
  await p.locator('#bubbleList .item').first().click();await p.locator('#presentTab').click();
  await p.locator('#play').click();await p.locator('#presentStage .bubble.playing').first().waitFor({state:'visible'});assert.match(await p.locator('#progress').textContent(),/1 \/ 2/);
  await p.screenshot({path:path.join(OUT,'preview-dialogue-a.png')});
  await p.waitForFunction(()=>document.querySelector('#progress').textContent==='2 / 2'&&document.querySelectorAll('#presentStage .bubble.playing').length===1,{},{timeout:8000});
  await p.screenshot({path:path.join(OUT,'preview-dialogue-b.png')});
  await p.waitForFunction(()=>document.querySelectorAll('#presentStage .bubble.playing').length===0,{},{timeout:8000});
  await p.locator('#focusMode').click();assert.equal(await p.locator('#presentStage.focused').count(),1);
  await p.waitForTimeout(600);
  await p.screenshot({path:path.join(OUT,'preview-focus.png')});
  const focused=await p.evaluate(()=>{
   const stage=document.querySelector('#presentStage').getBoundingClientRect(),layer=document.querySelector('#presentStage .stage-layer').getBoundingClientRect(),bubble=document.querySelector('#presentStage .bubble.selected');
   const r=bubble.getBoundingClientRect();
   return {stage:{w:stage.width,h:stage.height,left:stage.left,right:stage.right,top:stage.top,bottom:stage.bottom},layer:{w:layer.width,h:layer.height,left:layer.left,top:layer.top},bubble:{w:r.width,h:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom},style:{x:parseFloat(bubble.style.left)/100,y:parseFloat(bubble.style.top)/100,w:parseFloat(bubble.style.width)/100,h:parseFloat(bubble.style.height)/100}};
  });
  assert.ok(Math.abs(focused.stage.w/focused.stage.h-16/9)<.03,JSON.stringify(focused));
  assert.ok(focused.layer.w>focused.stage.w*1.5&&focused.layer.h>focused.stage.h*1.5,'Whole artwork layer zooms');
  assert.ok(Math.abs(focused.bubble.left-(focused.layer.left+focused.style.x*focused.layer.w))<3&&Math.abs(focused.bubble.top-(focused.layer.top+focused.style.y*focused.layer.h))<3&&Math.abs(focused.bubble.w-focused.style.w*focused.layer.w)<3,'Bubble follows actual artwork transform');
  assert.ok(focused.bubble.left>=focused.stage.left-2&&focused.bubble.right<=focused.stage.right+2&&focused.bubble.top>=focused.stage.top-2&&focused.bubble.bottom<=focused.stage.bottom+2,'Focused dialogue stays visible');
  console.log('SCENARIO_FOCUS_PASS aligned overlay and 16:9 stage');
  await p.locator('#teacherTab').click();
  for(const mode of ['full','cinematic']){
   await p.locator('#cameraMode').selectOption(mode);
   const download=p.waitForEvent('download',{timeout:120000});await p.locator('#exportMP4').click();const item=await download;const dest=path.join(OUT,mode+'.mp4');await item.saveAs(dest);
   const report=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,codec_type,width,height,duration:format=duration','-of','json',dest],{encoding:'utf8'}));
   const v=report.streams.find(s=>s.codec_type==='video'),a=report.streams.find(s=>s.codec_type==='audio');
   assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');assert.equal(v.width,1280);assert.equal(v.height,720);assert.ok(Math.abs(Number(report.format.duration)-3)<.18,JSON.stringify(report));
   console.log('SCENARIO_MP4_PASS',mode,report.format.duration);
  }
  const fresh=await browser.newContext({viewport:{width:390,height:844}});
  const q=await fresh.newPage();await q.goto(BASE);await q.locator('#importProject').setInputFiles(jsonFile);await waitText(q.locator('#status'),/Scenario imported/);
  assert.equal(await q.locator('#bubbleList .item').count(),2);assert.equal(await q.locator('#scenarioTitle').inputValue(),'QA Release Scenario');
  await q.locator('#bubbleList .item').first().click();
  await q.screenshot({path:path.join(OUT,'mobile-editor.png'),fullPage:true});
  const mobile=await q.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth,stage:document.querySelector('#teacherStage').getBoundingClientRect().toJSON()}));
  assert.ok(mobile.scroll<=mobile.viewport+2,'Mobile editor horizontal overflow '+JSON.stringify(mobile));
  assert.ok(Math.abs(mobile.stage.width/mobile.stage.height-16/9)<.03,'Mobile canvas remains 16:9');
  await q.locator('#presentTab').click();await q.locator('#focusMode').click();
  await q.screenshot({path:path.join(OUT,'mobile-focus.png'),fullPage:true});
  assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile preview horizontal overflow');
  await fresh.close();
  assert.deepEqual(errors,[]);console.log('SCENARIO_EDITOR_PASS image marking, WAV uploads, fake mic recording, reorder, save/reload, preview, export/import, full and cinematic MP4');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
