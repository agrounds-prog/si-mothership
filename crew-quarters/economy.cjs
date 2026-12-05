'use strict';
// Pure domain logic. Caller must authenticate actors and atomically persist state.
function transact(state, command, catalog, actor) {
  const {id, type, profileId} = command;
  if(typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) throw Error('Invalid transaction ID');
  if(typeof profileId !== 'string' || !Object.hasOwn(state.profiles,profileId)) throw Error('Unknown profile');
  if(!actor || (type==='award' ? actor.role!=='teacher' : actor.role!=='student'||actor.profileId!==profileId)) throw Error('Forbidden');
  const p=state.profiles[profileId];
  if(p.guest) throw Error('Guest profile');
  if(!Number.isSafeInteger(p.balance)||p.balance<0||!Array.isArray(p.inventory)) throw Error('Invalid profile state');
  const prior=state.ledger.find(x=>x.id===id);
  if(prior){
    if(prior.profileId!==profileId||prior.type!==type||prior.actorId!==actor.id||prior.itemId!==(command.itemId??null)||prior.requestedAmount!==(command.amount??null)) throw Error('Transaction ID conflict');
    return state;
  }
  let delta, inventory=[...p.inventory];
  if(type==='award'){
    if(!Number.isSafeInteger(command.amount)||command.amount<1||command.amount>1000) throw Error('Invalid award');
    delta=command.amount;
  }else if(type==='purchase'){
    const item=Object.hasOwn(catalog,command.itemId)?catalog[command.itemId]:null;
    if(!item||!item.enabled||!Number.isSafeInteger(item.price)||item.price<0) throw Error('Unavailable item');
    if(inventory.includes(command.itemId)) throw Error('Already owned');
    delta=-item.price;
    inventory.push(command.itemId);
  }else throw Error('Unknown transaction type');
  const balance=p.balance+delta;
  if(!Number.isSafeInteger(balance)||balance<0) throw Error('Insufficient credits or balance overflow');
  return {...state,profiles:{...state.profiles,[profileId]:{...p,balance,inventory}},ledger:[...state.ledger,{id,type,profileId,actorId:actor.id,itemId:command.itemId??null,requestedAmount:command.amount??null,delta,balance}]};
}
module.exports={transact};
