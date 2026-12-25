// Carries upstream request/output/cancellation frames unchanged. No program upload.
import {spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {checkWorkspaceResources,resourceRefusalFrames} from './resource-policy.mjs';
const manifest=JSON.parse(readFileSync('/opt/nod-workspace-programs/manifest.json','utf8'));
const stopProgram=readFileSync('/opt/nod-workspace-programs/stop.py','utf8');
const active=new Set();
let uncertain=false,recovering=false;
export function isRetireNoteCommand(args,bot){
  if(bot||!Array.isArray(args)||args.length!==4||
     args[0]!=='/bin/rm'||args[1]!=='-f'||args[2]!=='--'||typeof args[3]!=='string')
    return false;
  return /^\/workspace\/[a-zA-Z0-9_-]{1,100}\/team\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.md$/.test(args[3]);
}
export function validateWorkspaceHeader(header,expectedProgram=manifest.command){
  const recover=header?.type==='recover';
  const bot=header?.bot;
  const hasBot=bot!==undefined;
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  if(!header||typeof header!=='object'||Array.isArray(header)||header.program!==expectedProgram||
    Object.keys(header).sort().join(',')!==(recover?(hasBot?'bot,program,type':'program,type'):(hasBot?'bot,program,threadId,type':'program,threadId,type'))||
    (hasBot&&(!bot||typeof bot!=='object'||Array.isArray(bot)||Object.keys(bot).sort().join(',')!=='id,uid'||
      !uuid.test(bot.id)||!Number.isSafeInteger(bot.uid)||bot.uid<100000||bot.uid>1000000000))||
    (!recover&&(header.type!=='command'||typeof header.threadId!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(header.threadId))))
    throw Error('Invalid Workspace identity or protocol');
  return {recover,bot};
}
export function openCommandSession(socket,header){
  const {recover,bot}=validateWorkspaceHeader(header);
  // Only this narrow session broker may launch a bot with a different Linux UID.
  if(process.getuid()!==0)throw Error('Workspace identity broker unavailable');
  let pending=Buffer.alloc(0),child,started=false,closed=false,confirmed=false,stdoutPending='',timer,finished=false,childErrorKind='none';
  const initial=setTimeout(()=>socket.destroy(),5000);
  socket.setTimeout(0);
  function stop(){
    if(finished)return;
    child?.stdin.end();
    clearTimeout(timer);
    timer=setTimeout(()=>{
      uncertain=true;
      child?.kill('SIGKILL');
      socket.destroy();
    },7500);
    timer.unref();
  }
  socket.once('close',()=>{closed=true;clearTimeout(initial);if(child)stop();});
  function append(chunk){
    if(closed||finished)return;
    pending=Buffer.concat([pending,chunk]);
    const limit=started?1024:1024*1024;
    const first=pending.indexOf(10);
    if((first<0&&pending.length>limit)||first>limit){socket.destroy();return;}
    let index;
    while((index=pending.indexOf(10))>=0){
      const line=pending.subarray(0,index);
      pending=pending.subarray(index+1);
      if(started){
        if(line.toString('utf8')!=='{"type":"cancel"}'){socket.destroy();return;}
        child.stdin.write(Buffer.concat([line,Buffer.from('\n')]));
        continue;
      }
      let request;
      try{
        request=JSON.parse(line);
        if(!request||typeof request!=='object'||Array.isArray(request)||
          Object.keys(request).some(k=>!['args','input','environment','timeoutMs','maxBytes'].includes(k))||
          !Array.isArray(request.args)||request.args.length<1||request.args.length>128||
          !request.args.every(v=>typeof v==='string'&&!v.includes('\0'))||
          typeof request.input!=='string'||!request.environment||Array.isArray(request.environment)||
          Object.keys(request.environment).length||
          !Number.isInteger(request.timeoutMs)||request.timeoutMs<1||request.timeoutMs>600000||
          !Number.isInteger(request.maxBytes)||request.maxBytes<1||request.maxBytes>16*1024*1024)throw Error();
        if(recover){
          if(recovering)throw Error();
          const stopProcess=JSON.stringify(request.args)===JSON.stringify(['/usr/bin/python3','-I','-c',stopProgram,'/proc']);
          // Upstream retires a bot with a process sweep followed by exactly
          // this narrow unlink. Both use a /var/tmp launcher; the latter is
          // NOT a second process sweep. Never allow arbitrary recover commands.
          const retireNote=isRetireNoteCommand(request.args,bot);
          if((!stopProcess&&!retireNote)||request.timeoutMs>30000||
             request.maxBytes>4096||request.input)throw Error();
        }else if(uncertain||recovering||active.size>=2)throw Error();
      }catch{
        if(bot||recover)console.warn('NOD_WORKSPACE_BOT_REQUEST_REJECTED',JSON.stringify({
          recover,hasBot:Boolean(bot),inputKind:typeof request?.input,
          argsCount:Array.isArray(request?.args)?request.args.length:-1,
          stopProgramMatch:recover&&JSON.stringify(request?.args)===JSON.stringify(['/usr/bin/python3','-I','-c',stopProgram,'/proc']),
          inputEmpty:request?.input==='',
          timeoutValid:Number.isInteger(request?.timeoutMs)&&request.timeoutMs<=30000,
          maxBytesValid:Number.isInteger(request?.maxBytes)&&request.maxBytes<=4096,
          // No commands, arguments, file paths, keys or content logged.
        }));
        socket.destroy();return;
      }
      started=true;clearTimeout(initial);
      if(!recover){
        const refusal=checkWorkspaceResources();
        if(refusal){
          finished=true;
          console.warn('NOD_WORKSPACE_RESOURCE_REFUSED',refusal);
          socket.end(resourceRefusalFrames(refusal));
          return;
        }
      }
      const home=bot&&header.type==='command'
        ? `/workspace/${header.threadId}/bots/${bot.id}/.home`
        : '/data/workspace-home';
      child=spawn('/usr/bin/setpriv',[
        '--reuid',String(bot?.uid??61043),'--regid',String(bot?1003:1000),
        '--clear-groups','--no-new-privs','--bounding-set=-all',
        '--inh-caps=-all','--ambient-caps=-all',
        '/usr/bin/python3','-I','-u','/app/command-entry.py',
        recover?'@recover':header.threadId,
      ],{
        cwd:'/var/tmp',shell:false,
        env:{PATH:bot?`${home}/.local/bin:/opt/nod-artifacts/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`:'/opt/nod-artifacts/bin:/usr/local/bin:/usr/bin:/bin',
          HOME:home,NPM_CONFIG_PREFIX:bot?`${home}/.local`:'/data/workspace-home/.local',
          PIPX_HOME:bot?`${home}/.local/pipx`:'/data/workspace-home/.local/pipx',
          PIPX_BIN_DIR:bot?`${home}/.local/bin`:'/data/workspace-home/.local/bin',LANG:'C.UTF-8'},
        stdio:['pipe','pipe','pipe']});
      const earlier=recover?[...active].map(process=>new Promise(resolve=>{
        if(process.exitCode!==null||process.signalCode!==null)resolve();else process.once('close',resolve);
      })):[];
      if(recover)recovering=true;
      active.add(child);
      child.on('error',()=>socket.destroy());
      child.stdin.on('error',()=>socket.destroy());
      // A hard wall deadline also covers blocked/spoofed streams and lost peers.
      timer=setTimeout(stop,request.timeoutMs+1000);
      timer.unref();
      let readySwallowed=false,readyBuffer=Buffer.alloc(0);
      child.stdout.on('data',bytes=>{
        if(!readySwallowed){
          readyBuffer=Buffer.concat([readyBuffer,bytes]);
          const end=readyBuffer.indexOf(10);
          if(end<0){if(readyBuffer.length>32768){uncertain=true;socket.destroy();}return;}
          let first;
          try{first=JSON.parse(readyBuffer.subarray(0,end));}catch{}
          readySwallowed=true;
          bytes=first?.type==='ready'&&Object.keys(first).length===1
            ?readyBuffer.subarray(end+1):readyBuffer;
          readyBuffer=Buffer.alloc(0);
          if(!bytes.length)return;
        }
        stdoutPending+=bytes.toString('utf8');
        let end;
        while((end=stdoutPending.indexOf('\n'))>=0){
          const frame=stdoutPending.slice(0,end);stdoutPending=stdoutPending.slice(end+1);
          try{const value=JSON.parse(frame);if(value.type==='exit'&&Number.isInteger(value.code))confirmed=true;}catch{}
        }
        if(stdoutPending.length>32768){uncertain=true;socket.destroy();return;}
        if(!closed&&!socket.write(bytes))child.stdout.pause();
      });
      socket.on('drain',()=>child.stdout.resume());
      // Transport stderr is deliberately generic; user stderr is in upstream frames.
      child.stderr.on('data',bytes=>{
        // Classify only; never log raw child stderr, filenames or user commands.
        const str=bytes.toString('utf8').slice(0,512);
        if(/Permission denied|Operation not permitted|EACCES/.test(str))childErrorKind='permission';
        else if(/setpriv|failed to set|group/.test(str))childErrorKind='identity';
        else if(/No such file|not found/.test(str))childErrorKind='missing';
        else if(/Traceback|SyntaxError|ImportError/.test(str))childErrorKind='python';
        else childErrorKind='other';
      });
      child.once('close',async code=>{
        if(!confirmed||code!==0)console.warn('NOD_WORKSPACE_BROKER_CHILD_UNCONFIRMED',JSON.stringify({code,signal:child.signalCode,bot:Boolean(bot),recover,childErrorKind}));
        finished=true;active.delete(child);clearTimeout(timer);
        if(!confirmed||code!==0)uncertain=true;
        else if(recover){await Promise.allSettled(earlier);if(active.size===0)uncertain=false;}
        if(recover)recovering=false;
        if(!closed){if(confirmed&&code===0)socket.end();else socket.destroy();}
      });
      child.stdin.write(Buffer.concat([line,Buffer.from('\n')]));
    }
    if(pending.length>(started?1024:1024*1024))socket.destroy();
  }
  return append;
}
