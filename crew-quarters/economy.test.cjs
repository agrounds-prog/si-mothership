const {test}=require('node:test');const assert=require('node:assert/strict');const {transact}=require('./economy.cjs');
const state={profiles:{a:{balance:100,inventory:[]},g:{balance:0,inventory:[],guest:true}},ledger:[]};
const catalog={lamp:{price:75,enabled:true},expensive:{price:200,enabled:true},old:{price:0,enabled:false}};
const student={role:'student',profileId:'a',id:'a'},teacher={role:'teacher',id:'t'};
const buy={id:'1',type:'purchase',profileId:'a',itemId:'lamp'};
test('purchase and replay',()=>{const next=transact(state,buy,catalog,student);assert.equal(next.profiles.a.balance,25);assert.deepEqual(next.profiles.a.inventory,['lamp']);assert.equal(transact(next,buy,catalog,student),next);assert.equal(state.profiles.a.balance,100);assert.throws(()=>transact(next,{...buy,id:'2'},catalog,student));assert.throws(()=>transact(next,{...buy,itemId:'old'},catalog,student));});
test('reject insufficient funds and retired items',()=>{for(const itemId of ['expensive','old','missing'])assert.throws(()=>transact(state,{...buy,itemId},catalog,student));});
test('teacher award only',()=>{const award={id:'2',type:'award',profileId:'a',amount:25};assert.throws(()=>transact(state,award,catalog,student));assert.equal(transact(state,award,catalog,teacher).profiles.a.balance,125);assert.throws(()=>transact(state,{...award,amount:-5},catalog,teacher));assert.throws(()=>transact(state,{...award,profileId:'g'},catalog,teacher));});
test('profile isolation',()=>assert.throws(()=>transact(state,buy,catalog,{...student,profileId:'b'})));
