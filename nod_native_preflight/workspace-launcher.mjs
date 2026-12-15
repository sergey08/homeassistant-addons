// Strict adapter for the upstream Docker CLI, mapped onto authenticated HA Workspace.
// No arbitrary docker flags, environment, paths, command programs or escalation.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync('/app/workspace-programs/manifest.json','utf8'));
const idPattern=/^[a-zA-Z0-9_-]{1,100}$/;
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const botGroup=1003;
const botValues=(thread,bot)=> {
  const home=`/workspace/${thread}/bots/${bot}/.home`;
  return [
    `HOME=${home}`,
    `NPM_CONFIG_PREFIX=${home}/.local`,
    `PIPX_HOME=${home}/.local/pipx`,
    `PIPX_BIN_DIR=${home}/.local/bin`,
    `PATH=${home}/.local/bin:/opt/nod-artifacts/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`,
  ];
};
export function parseWorkspaceLaunch(command,args,options,expectedProgram=manifest.command){
  if(command!=='docker'||options?.shell!==false||!Array.isArray(args)||
     JSON.stringify(args.slice(0,3))!==JSON.stringify(['exec','-i','--user']))
    throw Error('Unsupported workspace launch');
  let at=3, bot;
  const identity=args[at++];
  if(identity==='node'){
    if(args[at]!=='--workdir')throw Error('Unsupported workspace launch');
  }else{
    const match=/^([0-9]+):1003$/.exec(identity??'');
    const uid=match&&Number(match[1]);
    if(!Number.isSafeInteger(uid)||uid<100000||uid>1000000000||String(uid)!==match[1])
      throw Error('Unsupported workspace bot identity');
    const entries=[];
    for(let i=0;i<5;i++){
      if(args[at++]!=='--env'||typeof args[at]!=='string')throw Error('Unsupported workspace environment');
      entries.push(args[at++]);
    }
    const home=/^HOME=\/workspace\/([a-zA-Z0-9_-]{1,100})\/bots\/([0-9a-f-]{36})\/\.home$/.exec(entries[0]);
    if(!home||!uuidPattern.test(home[2])||
       JSON.stringify(entries)!==JSON.stringify(botValues(home[1],home[2])))
      throw Error('Unsupported workspace bot environment');
    bot={id:home[2],uid,thread:home[1]};
  }
  if(args[at++]!=='--workdir')throw Error('Unsupported workspace launch');
  const cwd=args[at++];
  const thread=cwd==='/var/tmp'?'@recover':/^\/workspace\/([a-zA-Z0-9_-]{1,100})$/.exec(cwd)?.[1];
  if(!thread||bot&&thread!=='@recover'&&bot.thread!==thread)
    throw Error('Unsupported workspace directory');
  if(args.length!==at+6||args[at++]!=='nod-workspace-unavailable'||
      JSON.stringify(args.slice(at,at+4))!==JSON.stringify(['/usr/bin/python3','-I','-u','-c'])||
      createHash('sha256').update(args[at+4]??'').digest('hex')!==expectedProgram)
    throw Error('Unsupported workspace program');
  return {thread,bot:bot&&{id:bot.id,uid:bot.uid}};
}
export function createRemoteWorkspaceLauncher(){
  return (command,args,options)=>{
    const {thread,bot}=parseWorkspaceLaunch(command,args,options);
    const diagnostic=process.env.NOD_HA_BOT_DIAGNOSTICS==='1'&&Boolean(bot);
    if(diagnostic)console.warn('NOD_BOT_REMOTE_LAUNCH_STARTED');
    const child=spawn(process.execPath,['/app/workspace-command-client.mjs',thread,...(bot?[bot.id,String(bot.uid)]:[])],{
      shell:false,env:{PATH:'/usr/local/bin:/usr/bin:/bin',LANG:'C.UTF-8',
        ...(diagnostic?{NOD_HA_BOT_DIAGNOSTICS:'1'}:{})},stdio:['pipe','pipe','pipe']});
    if(diagnostic)child.stderr.on('data',bytes=>{
      const output=bytes.toString('utf8');
      for(const marker of ['NOD_BOT_CLIENT_ARGS_VALID','NOD_BOT_CLIENT_TLS_CONNECTED','NOD_BOT_CLIENT_SOCKET_CLOSED','NOD_BOT_CLIENT_CONNECT_FAILED'])
        if(output.includes(marker))console.warn(marker);
    });
    return child;
  };
}
