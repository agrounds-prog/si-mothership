'use strict';
// Pure navigation model; integrate with authenticated session and existing lobby events later.
const destinations=Object.freeze({laptop:'activity',mirror:'avatar',wardrobe:'avatar',chest:'inventory',terminal:'shop',trophies:'goals',pet:'pets',decorate:'decorate'});
function initialHome({guest=false,needsAvatar=false}={}){return {screen:needsAvatar&&!guest?'avatar':'room',guest,activeActivity:null,autoLaunch:false,locked:false}}
function transition(s,e){
 switch(e.type){
 case 'avatarSaved':return {...s,screen:'room'};
 case 'teacherActivity':{if(typeof e.activityId!=='string'||!e.activityId)return s;return {...s,activeActivity:e.activityId,screen:s.autoLaunch||s.screen==='activity'?'activity':s.screen}}
 case 'teacherEnd':return {...s,activeActivity:null,screen:'room'};
 case 'teacherSettings':return {...s,autoLaunch:!!e.autoLaunch,locked:!!e.locked,screen:e.locked&&s.screen!=='activity'?'room':s.screen};
 case 'home':return {...s,screen:'room'};
 case 'object':{if(!Object.hasOwn(destinations,e.object))return s;const screen=destinations[e.object];if(screen==='activity')return s.activeActivity?{...s,screen}:s;if(s.locked||s.guest&&['shop','inventory','decorate','goals','pets'].includes(screen))return s;return {...s,screen}}
 default:return s;
 }
}
module.exports={initialHome,transition,destinations};
