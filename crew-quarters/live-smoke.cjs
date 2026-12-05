'use strict';
const assert=require('node:assert/strict');
const origin=process.env.CREW_LIVE_ORIGIN;
if(!origin||!/^https:\/\/[^/]+$/.test(origin))throw Error('CREW_LIVE_ORIGIN must be an HTTPS origin without path');
async function check(path,expected){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{const response=await fetch(origin+path,{redirect:'manual',signal:controller.signal,headers:{'Cache-Control':'no-cache'}});
 assert.equal(response.status,expected,path+' status');
 return response;
 }finally{clearTimeout(timer)}
}
(async()=>{
 const health=await check('/health',200);
 assert.deepEqual(await health.json(),{ok:true,service:'crew-universe-alpha'});
 assert.equal(health.headers.get('cache-control'),'no-store');
 const student=await check('/',200);
 assert.match(await student.text(),/alpha\.js/);
 const teacher=await check('/teacher',401);
 assert.match(teacher.headers.get('www-authenticate')||'',/Basic/);
 const script=await check('/alpha.js',200);
 assert.match(script.headers.get('content-type')||'',/javascript/);
 const stylesheet=await check('/universe.css',200);
 assert.match(stylesheet.headers.get('content-type')||'',/css/);
 console.log('Live Alpha HTTPS smoke passed: health, student page, protected teacher page, JS, CSS');
})().catch(error=>{console.error(error);process.exitCode=1});
