'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const {transact}=require('./economy.cjs');
// Single-process store. Authentication and classroom authorization belong to the API layer.
function createStore(filename){
 let queue=Promise.resolve();
 async function read(){try{return JSON.parse(await fs.readFile(filename,'utf8'))}catch(e){if(e.code==='ENOENT')return {profiles:{},ledger:[]};throw e}}
 function update(fn){const job=queue.then(async()=>{const old=await read();const next=await fn(old);await fs.mkdir(path.dirname(filename),{recursive:true});const tmp=filename+'.'+crypto.randomUUID()+'.tmp';try{await fs.writeFile(tmp,JSON.stringify(next),{mode:0o600,flag:'wx'});await fs.rename(tmp,filename)}finally{await fs.rm(tmp,{force:true})}return next});queue=job.catch(()=>{});return job}
 return {read,update,awardOrPurchase:(command,catalog,actor)=>update(s=>transact(s,command,catalog,actor))};
}
function enroll(state,name,actor){
 if(actor?.role!=='teacher')throw Error('Forbidden');
 if(typeof name!=='string'||!name.trim()||name.trim().length>60)throw Error('Invalid display name');
 const id=crypto.randomUUID();
 return {...state,profiles:{...state.profiles,[id]:{id,name:name.trim(),balance:0,inventory:[],avatar:{style:'0',skin:'#e8ad78',hc:'#63351d',ec:'#49311f',sc:'#246de0',gc:false},room:{items:[]}}}};
}
function saveAvatar(state,id,avatar,actor){
 if(actor?.role!=='student'||actor.profileId!==id||!Object.hasOwn(state.profiles,id))throw Error('Forbidden');
 if(!avatar||!['0','1','2','3'].includes(avatar.style)||typeof avatar.gc!=='boolean')throw Error('Invalid avatar');
 for(const k of ['skin','hc','ec','sc'])if(typeof avatar[k]!=='string'||!/^#[0-9a-f]{6}$/i.test(avatar[k]))throw Error('Invalid color');
 const clean={style:avatar.style,gc:avatar.gc,skin:avatar.skin,hc:avatar.hc,ec:avatar.ec,sc:avatar.sc};
 return {...state,profiles:{...state.profiles,[id]:{...state.profiles[id],avatar:clean}}};
}
module.exports={createStore,enroll,saveAvatar};
