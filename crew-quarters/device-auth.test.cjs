const {test}=require('node:test'),assert=require('node:assert/strict'),a=require('./device-auth.cjs');
test('activation is single use and remembered device can be revoked',()=>{
 const s={profiles:{one:{},two:{}}},teacher={role:'teacher'};
 assert.throws(()=>a.issue(s,'one',{role:'student'},0));
 const t=a.issue(s,'one',teacher,0);
 assert.ok(!JSON.stringify(s).includes(t));
 const d=a.redeem(s,t,1);
 assert.throws(()=>a.redeem(s,t,2));
 assert.deepEqual(a.authenticate(s,d,3),{role:'student',profileId:'one'});
 assert.equal(a.authenticate(s,d,31*86400000),null);
 s.profiles.one.disabled=true;assert.equal(a.authenticate(s,d,3),null);s.profiles.one.disabled=false;
 a.revokeAll(s,'one',teacher);assert.equal(a.authenticate(s,d,3),null);
 const expired=a.issue(s,'two',teacher,0);assert.throws(()=>a.redeem(s,expired,86400000));
});
