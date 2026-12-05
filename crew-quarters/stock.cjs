'use strict';
function availability(state,id){const limit=state.stockLimits?.[id]??null;const sold=state.ledger.filter(x=>x.type==='purchase'&&x.itemId===id).length+(state.gifts||[]).filter(g=>g.itemId===id).length;return {limit,sold,remaining:limit===null?null:Math.max(0,limit-sold)}}
function setLimit(state,id,limit,catalog,actor){
 if(actor?.role!=='teacher'||!actor.id)throw Error('Forbidden');
 if(!Object.hasOwn(catalog,id))throw Error('Unknown item');
 if(limit!==null&&(!Number.isSafeInteger(limit)||limit<0))throw Error('Invalid limit');
 if(limit!==null&&limit<availability(state,id).sold)throw Error('Limit below existing sales');
 state.stockLimits??={};state.stockLimits[id]=limit;return state;
}
function requireStock(state,id,transactionId){if(state.ledger.some(x=>x.id===transactionId))return;if(availability(state,id).remaining===0)throw Error('Sold out')}
module.exports={availability,setLimit,requireStock};
