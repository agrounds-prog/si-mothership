'use strict';
const {createDispatcher}=require('./api.cjs');
function createHttpHandler(u,{origin,verifyTeacher}){
 if(!origin||typeof verifyTeacher!=='function')throw Error('Missing transport configuration');
 const dispatch=createDispatcher(u);
 return async function handle(req,res){
 const url=new URL(req.url,origin);
 if(!url.pathname.startsWith('/crew-api/'))return false;
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');res.setHeader('X-Content-Type-Options','nosniff');
 const send=(status,value)=>{res.statusCode=status;res.end(JSON.stringify(value));return true};
 if(req.method!=='POST')return send(405,{error:'Method not allowed'});
 if(req.headers.origin!==origin)return send(403,{error:'Forbidden origin'});
 try{
 let size=0,chunks=[];for await(const chunk of req){size+=Buffer.byteLength(chunk);if(size>65536)return send(413,{error:'Request too large'});chunks.push(Buffer.from(chunk))}
 const body=JSON.parse(Buffer.concat(chunks).toString()||'{}');
 if(!body||typeof body!=='object'||Array.isArray(body))return send(400,{error:'Invalid request'});
 const route=url.pathname.slice('/crew-api/'.length);
 if(route==='activate'){
 const secret=await u.accounts.activate(body.token);
 res.setHeader('Set-Cookie','__Host-crew_device='+secret+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=2592000');
 return send(200,{ok:true});
 }
 const device=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-crew_device='))?.slice('__Host-crew_device='.length);
 const teacher=route.startsWith('teacher/')?await verifyTeacher(req):undefined;
 const result=await dispatch(route,body,{teacher,device});
 return send(200,{ok:true,result:result??null});
 }catch(e){return send(400,{error:'Request could not be completed'})}
 };
}
module.exports={createHttpHandler};
