'use strict';
// Transport must supply a verified teacher actor and trusted device cookie.
// Never accept actor or device identity from JSON request bodies.
function createDispatcher(u){
 const routes={
 'teacher/list':(b,a)=>u.management.list(a),
 'teacher/create':(b,a)=>u.management.create(b.name,a),
 'teacher/activation':(b,a)=>u.management.activation(b.profileId,a),
 'teacher/revoke':(b,a)=>u.management.revoke(b.profileId,a),
 'teacher/award':(b,a)=>u.management.award(b.profileId,b.amount,b.id,a),
 'teacher/catalog':(b,a)=>u.catalog.list(a),
 'teacher/publish':(b,a)=>u.catalog.save(b.itemId,b.metadata,b.limit,a),
 'teacher/gift':(b,a)=>u.gifts.present(b,a),
 'teacher/group-award':(b,a)=>u.groupAwards.present(b,a),
 'student/me':(b,a,d)=>u.accounts.me(d),
 'student/avatar':(b,a,d)=>u.accounts.saveAppearance(d,b.avatar),
 'student/market':(b,a,d)=>u.market.browse(d),
 'student/purchase':(b,a,d)=>u.market.purchase(d,b.itemId,b.id),
 'student/room':(b,a,d)=>u.room.save(d,b.items),
 'student/wardrobe':(b,a,d)=>u.wardrobe.list(d),
 'student/equip':(b,a,d)=>u.wardrobe.equip(d,b.slot,b.itemId),
 'student/inbox':(b,a,d)=>u.gifts.inbox(d),
 'student/acknowledge':(b,a,d)=>u.gifts.acknowledge(d,b.id)
 };
 return async function dispatch(route,body={},context={}){
 if(!Object.hasOwn(routes,route))throw Error('Unknown route');
 if(route.startsWith('teacher/')&&(context.teacher?.role!=='teacher'||!context.teacher.id))throw Error('Forbidden');
 if(route.startsWith('student/')&&typeof context.device!=='string')throw Error('Unauthorized');
 return routes[route](body,context.teacher,context.device);
 };
}
module.exports={createDispatcher};
