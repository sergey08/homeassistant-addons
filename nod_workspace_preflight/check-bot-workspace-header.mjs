import assert from 'node:assert/strict';
import {validateWorkspaceHeader,isRetireNoteCommand} from './command-session.mjs';
const id='cce87cc2-7b35-4823-bdce-772ab55356d3';
const bot={id,uid:100001};
const validate=h=>validateWorkspaceHeader(h,'fixture-program');
const main={type:'command',threadId:'task-123',program:'fixture-program'};
assert.deepEqual(validate(main),{recover:false,bot:undefined});
assert.deepEqual(validate({...main,bot}),{recover:false,bot});
assert.deepEqual(validate({type:'recover',program:'fixture-program',bot}),{recover:true,bot});
for(const invalid of [
 {...main,bot:{id,uid:0}},
 {...main,bot:{id,uid:61043}},
 {...main,bot:{id,uid:'100001'}},
 {...main,bot:{id,uid:100001,root:true}},
 {...main,bot:{id:'../../root',uid:100001}},
 {...main,threadId:'../../root'},
 {...main,program:'attacker'},
 {...main,evil:'test'},
 {type:'recover',threadId:'task-123',program:'fixture-program'},
]){
 assert.throws(()=>validate(invalid),/Invalid Workspace identity or protocol/);
}
const retirement=['/bin/rm','-f','--','/workspace/task-123/team/'+id+'.md'];
assert.equal(isRetireNoteCommand(retirement,undefined),true);
assert.equal(isRetireNoteCommand(retirement,bot),false);
for(const value of [
 ['/bin/rm','-rf','--',retirement[3]],
 ['/bin/rm','-f','--','/etc/passwd'],
 ['/bin/rm','-f','--','/workspace/task-123/team/../../secret'],
 ['/bin/rm','-f','--','/workspace/task-123/team/'+id+'.md/anything'],
 ['/bin/sh','-c','--',retirement[3]],
 [...retirement,'extra'],
]){
 assert.equal(isRetireNoteCommand(value,undefined),false);
}
console.log('NOD_BOT_RETIRE_CLEANUP_STRICT_OK');
console.log('NOD_BOT_HEADER_STRICT_OK');
