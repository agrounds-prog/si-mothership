const {test}=require('node:test'),assert=require('node:assert/strict');
const {createDispatcher}=require('./api.cjs');
test('dispatcher uses trusted context only',async()=>{
 const calls=[],dispatch=createDispatcher({management:{list:a=>{calls.push(a);return []}},accounts:{me:d=>d}});
 await assert.rejects(dispatch('teacher/list',{teacher:{role:'teacher',id:'fake'}}));
 await assert.rejects(dispatch('student/me',{device:'fake'}));
 await assert.rejects(dispatch('constructor',{}));
 const teacher={role:'teacher',id:'real'};
 assert.deepEqual(await dispatch('teacher/list',{}, {teacher}),[]);
 assert.deepEqual(calls,[teacher]);
 assert.equal(await dispatch('student/me',{device:'fake'},{device:'real'}),'real');
});
