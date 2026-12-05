'use strict';
const choices=new Set(['starter','layered','custom']);
function createCharacter(){return {version:1,mode:'starter',appearance:{},customAssetId:null,pendingAssetId:null,wardrobe:[]}}
function changeCharacter(character,choice,actor,profileId){
 if(!actor||actor.role!=='student'||actor.profileId!==profileId)throw Error('Unauthorized');
 if(!choice||!choices.has(choice.mode))throw Error('Invalid mode');
 if(choice.mode==='custom'&&!character.customAssetId)throw Error('Approved artwork required');
 return {...character,mode:choice.mode};
}
function submitArtwork(character,assetId,actor,profileId){
 if(!actor||actor.role!=='student'||actor.profileId!==profileId)throw Error('Unauthorized');
 if(typeof assetId!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(assetId))throw Error('Invalid asset');
 return {...character,pendingAssetId:assetId};
}
function moderateArtwork(character,assetId,approve,actor){
 if(!actor||actor.role!=='teacher')throw Error('Unauthorized');
 if(!assetId||character.pendingAssetId!==assetId)throw Error('Submission changed');
 return {...character,pendingAssetId:null,...(approve?{customAssetId:assetId,mode:'custom'}:{})};
}
function avatarDescriptor(character){return character.mode==='custom'&&character.customAssetId?{kind:'custom',assetId:character.customAssetId}:{kind:character.mode==='layered'?'layered':'starter',appearance:{...character.appearance}}}
module.exports={createCharacter,changeCharacter,submitArtwork,moderateArtwork,avatarDescriptor};
