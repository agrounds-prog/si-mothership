'use strict';
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {createUniverse}=require('./universe-service.cjs'),{createHttpHandler}=require('./http.cjs');
const origin=process.env.CREW_ORIGIN, password=process.env.CREW_TEACHER_PASSWORD;
if(!origin||!origin.startsWith('https://')||!password||password.length<16||!process.env.CREW_DATA_FILE)throw Error('Configure HTTPS origin, teacher password and persistent data file');
const hash=s=>crypto.createHash('sha256').update(s).digest();
const verifyTeacher=req=>{if(teacherSession(req))return {role:'teacher',id:'alpha-teacher'};const expected='Basic '+Buffer.from('teacher:'+password).toString('base64');return crypto.timingSafeEqual(hash(req.headers.authorization||''),hash(expected))?{role:'teacher',id:'alpha-teacher'}:null};
const teacherPin=process.env.CREW_TEACHER_PIN;
const pinAttempts=new Map();
const pinKey=crypto.createHmac('sha256',password).update('teacher-session').digest();
function teacherSession(req){
 const value=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('__Host-crew_teacher='))?.slice('__Host-crew_teacher='.length);
 if(!value)return false;
 const [exp,sig]=value.split('.');
 if(!/^\\d{13}$/.test(exp||'')||Number(exp)<Date.now()||!/^[a-f0-9]{64}$/.test(sig||''))return false;
 const expected=crypto.createHmac('sha256',pinKey).update(exp).digest('hex');
 return crypto.timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(expected,'hex'));
}
function checkPin(req,value){
 const key=req.socket.remoteAddress||'unknown',now=Date.now();
 let record=pinAttempts.get(key);
 if(!record||record.until<now)record={count:0,until:now+900000};
 record.count++;pinAttempts.set(key,record);
 if(pinAttempts.size>1000)pinAttempts.clear();
 if(record.count>5||!teacherPin||!/^\\d{4,8}$/.test(teacherPin))return false;
 return typeof value==='string'&&crypto.timingSafeEqual(crypto.createHash('sha256').update(value).digest(),crypto.createHash('sha256').update(teacherPin).digest());
}
const handle=createHttpHandler(createUniverse(process.env.CREW_DATA_FILE),{origin,verifyTeacher});
const assets=require('./assets.cjs').createAssets(process.env.CREW_ASSET_DIR||path.join(path.dirname(process.env.CREW_DATA_FILE),'crew-assets'));
http.createServer(async(req,res)=>{try{
 const pathname=new URL(req.url,origin).pathname;
 if(pathname==='/health'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(JSON.stringify({ok:true,service:'crew-universe-alpha'}))}
 if(pathname==='/crew-login'&&req.method==='POST'){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');if(req.headers.origin!==origin){res.writeHead(403);return res.end(JSON.stringify({ok:false}))}let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>1024){res.writeHead(413);return res.end(JSON.stringify({ok:false}))}chunks.push(chunk)}let supplied;try{supplied=JSON.parse(Buffer.concat(chunks).toString()).pin}catch{}if(!checkPin(req,supplied)){res.writeHead(401);return res.end(JSON.stringify({ok:false,error:'Incorrect PIN or too many attempts. Try again later.'}))}const exp=String(Date.now()+28800000),sig=crypto.createHmac('sha256',pinKey).update(exp).digest('hex');res.setHeader('Set-Cookie','__Host-crew_teacher='+exp+'.'+sig+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800');return res.end(JSON.stringify({ok:true}))}
 if(pathname==='/crew-upload'&&req.method==='POST'){
  res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
  if(req.headers.origin!==origin||!verifyTeacher(req)){res.writeHead(403);return res.end(JSON.stringify({error:'Forbidden'}))}
  let total=0,chunks=[];for await(const chunk of req){total+=chunk.length;if(total>4*1024*1024){res.writeHead(413);return res.end(JSON.stringify({error:'Too large'}))}chunks.push(chunk)}
  try{const asset=await assets.save(Buffer.concat(chunks),{role:'teacher',id:'alpha-teacher'});return res.end(JSON.stringify({ok:true,result:asset}))}catch{res.writeHead(400);return res.end(JSON.stringify({error:'Invalid PNG'}))}
 }
 if(pathname.startsWith('/crew-assets/')){
  const id=pathname.slice('/crew-assets/'.length);try{const bytes=await assets.read(id);res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=86400','X-Content-Type-Options':'nosniff'});return res.end(bytes)}catch{res.writeHead(404);return res.end()}
 }
 if(await handle(req,res))return;
 const url=new URL(req.url,origin);
 if(req.method!=='GET'||!['/','/teacher','/alpha.js','/universe.css'].includes(url.pathname)){res.writeHead(404);return res.end()}

 const file=url.pathname==='/teacher'?'alpha-teacher.html':url.pathname==='/'?'alpha-student.html':url.pathname.slice(1);
 const data=await fs.readFile(path.join(__dirname,file));res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"});res.end(data);
 }catch{res.writeHead(500);res.end('Server error')}}).listen(Number(process.env.PORT||3000));
