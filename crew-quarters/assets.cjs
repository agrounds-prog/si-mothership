'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
function crc32(bytes){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0}
function createAssets(dir){
 return {
 async save(data,actor){
 if(actor?.role!=='teacher'||!actor.id)throw Error('Forbidden');
 if(!Buffer.isBuffer(data)||data.length<45||data.length>4*1024*1024||!data.subarray(0,8).equals(signature)||data.toString('ascii',12,16)!=='IHDR'||data.readUInt32BE(8)!==13)throw Error('Invalid PNG');
 const w=data.readUInt32BE(16),h=data.readUInt32BE(20);
 if(!w||!h||w>2048||h>2048)throw Error('Invalid dimensions');
 let offset=8,parts=[signature],ended=false,hasData=false,first=true;
 while(offset+12<=data.length){
 const len=data.readUInt32BE(offset),end=offset+12+len;if(end>data.length)throw Error('Truncated PNG');
 if(crc32(data.subarray(offset+4,end-4))!==data.readUInt32BE(end-4))throw Error('PNG checksum mismatch');
 const type=data.toString('ascii',offset+4,offset+8);
 if(first&&type!=='IHDR')throw Error('Invalid PNG header');first=false;
 if(type==='IHDR'&&offset!==8)throw Error('Duplicate header');
 if(['IHDR','PLTE','IDAT','IEND','tRNS'].includes(type))parts.push(data.subarray(offset,end));
 else if(type.charCodeAt(0)<97)throw Error('Unknown critical chunk');
 if(type==='IDAT')hasData=true;
 if(type==='IHDR'&&(![0,2,3,4,6].includes(data[25])||![1,2,4,8,16].includes(data[24])||data[26]!==0||data[27]!==0||data[28]>1))throw Error('Unsupported PNG format');
 offset=end;if(type==='IEND'){if(len!==0)throw Error('Invalid end');ended=true;break}
 }
 if(!ended||!hasData||offset!==data.length)throw Error('Incomplete PNG');
 const clean=Buffer.concat(parts),id=crypto.createHash('sha256').update(clean).digest('hex');
 await fs.mkdir(dir,{recursive:true});try{await fs.writeFile(path.join(dir,id+'.png'),clean,{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
 return {id,width:w,height:h};
 },
 async read(id){if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))throw Error('Invalid asset');return fs.readFile(path.join(dir,id+'.png'))}
 };
}
module.exports={createAssets};
