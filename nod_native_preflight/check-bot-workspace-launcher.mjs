import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {parseWorkspaceLaunch} from './workspace-launcher.mjs';
const program='print(42)';
const hash=createHash('sha256').update(program).digest('hex');
const id='cce87cc2-7b35-4823-bdce-772ab55356d3';
const thread='task-123';
const home=`/workspace/${thread}/bots/${id}/.home`;
const env=[
 `HOME=${home}`,`NPM_CONFIG_PREFIX=${home}/.local`,
 `PIPX_HOME=${home}/.local/pipx`,`PIPX_BIN_DIR=${home}/.local/bin`,
 `PATH=${home}/.local/bin:/opt/nod-artifacts/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`,
];
function args(bot=true,recover=false){
 return ['exec','-i','--user',bot?'100001:1003':'node',
  ...(bot?env.flatMap(x=>['--env',x]):[]),
  '--workdir',recover?'/var/tmp':`/workspace/${thread}`,
  'nod-workspace-unavailable','/usr/bin/python3','-I','-u','-c',program];
}
const options={shell:false};
const parse=(a)=>parseWorkspaceLaunch('docker',a,options,hash);
assert.deepEqual(parse(args(false)),{thread,bot:undefined});
assert.deepEqual(parse(args()),{thread,bot:{id,uid:100001}});
assert.deepEqual(parse(args(true,true)),{thread:'@recover',bot:{id,uid:100001}});
for(const bad of [
 (()=>{const a=args();a[3]='0:1003';return a;})(),
 (()=>{const a=args();a[3]='100001:0';return a;})(),
 (()=>{const a=args();a[5]='HOME=/etc';return a;})(),
 (()=>{const a=args();a[a.indexOf('--workdir')+1]='/workspace/other';return a;})(),
 (()=>{const a=args();a.push('extra');return a;})(),
 (()=>{const a=args();a[a.length-1]='print(43)';return a;})(),
 (()=>{const a=args();a[3]='100001:1003';a.splice(4,2);return a;})(),
]){
 assert.throws(()=>parse(bad),/Unsupported/);
}
assert.throws(()=>parseWorkspaceLaunch('sh',args(),options,hash));
assert.throws(()=>parseWorkspaceLaunch('docker',args(),{shell:true},hash));
console.log('NOD_BOT_LAUNCHER_STRICT_OK');
