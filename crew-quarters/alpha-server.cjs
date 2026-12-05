'use strict';
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {createUniverse}=require('./universe-service.cjs'),{createHttpHandler}=require('./http.cjs');
const origin=process.env.CREW_ORIGIN, password=process.env.CREW_TEACHER_PASSWORD;
if(!origin||!origin.startsWith('https://')||!password||password.length<16||!process.env.CREW_DATA_FILE)throw Error('Configure HTTPS origin, teacher password and persistent data file');
const hash=s=>crypto.createHash('sha256').update(s).digest();
const verifyTeacher=req=>{const expected='Basic '+Buffer.from('teacher:'+password).toString('base64');return crypto.timingSafeEqual(hash(req.headers.authorization||''),hash(expected))?{role:'teacher',id:'alpha-teacher'}:null};
const handle=createHttpHandler(createUniverse(process.env.CREW_DATA_FILE),{origin,verifyTeacher});
const assets=require('./assets.cjs').createAssets(process.env.CREW_ASSET_DIR||path.join(path.dirname(process.env.CREW_DATA_FILE),'crew-assets'));
http.createServer(async(req,res)=>{try{
 const pathname=new URL(req.url,origin).pathname;
 if(pathname==='/health'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(JSON.stringify({ok:true,service:'crew-universe-alpha'}))}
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
 if(url.pathname==='/teacher'&&!verifyTeacher(req)){res.writeHead(401,{'WWW-Authenticate':'Basic realm="Crew Alpha", charset="UTF-8"'});return res.end('Teacher login required')}
 const file=url.pathname==='/teacher'?'alpha-teacher.html':url.pathname==='/'?'alpha-student.html':url.pathname.slice(1);
 const data=await fs.readFile(path.join(__dirname,file));res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"});res.end(data);
 }catch{res.writeHead(500);res.end('Server error')}}).listen(Number(process.env.PORT||3000));
