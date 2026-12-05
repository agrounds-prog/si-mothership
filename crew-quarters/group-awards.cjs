'use strict';
const {createHash}=require('node:crypto');
const {createGiftService}=require('./gifts.cjs');
function createGroupAwards(store){
 const gifts=createGiftService(store);
 return {async present({id,profileIds,itemId,title='',message=''},actor){
 if(actor?.role!=='teacher'||!actor.id)throw Error('Forbidden');
 if(typeof id!=='string'||! /^[a-zA-Z0-9_-]{1,100}$/.test(id)||!Array.isArray(profileIds)||profileIds.length<1||profileIds.length>200||profileIds.some(p=>typeof p!=='string'))throw Error('Invalid group');
 const results=[];
 for(const profileId of new Set(profileIds)){
 const giftId=createHash('sha256').update(JSON.stringify([id,profileId])).digest('hex');
 try{const gift=await gifts.present({id:giftId,profileId,itemId,title,message},actor);results.push({profileId,status:'delivered',giftId:gift.id})}
 catch(e){results.push({profileId,status:'not-delivered',reason:e.message})}
 }
 return results;
 }};
}
module.exports={createGroupAwards};
