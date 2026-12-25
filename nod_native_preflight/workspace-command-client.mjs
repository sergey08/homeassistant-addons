// Private TLS-PSK config, fixed pinned program, validated bot identity.
import {readFileSync} from 'node:fs';
import {connectGateway} from './workspace-transport.mjs';
const id=process.argv[2],botId=process.argv[3],botUid=process.argv[4];
const idPattern=/^[a-zA-Z0-9_-]{1,100}$/;
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const uid=botUid===undefined?undefined:Number(botUid);
if((id!=='@recover'&&!idPattern.test(id??''))||
   (botId===undefined)!==(botUid===undefined)||
   (botId!==undefined&&(!uuidPattern.test(botId)||!Number.isSafeInteger(uid)||
     uid<100000||uid>1000000000||String(uid)!==botUid)))process.exit(1);
const diagnostic=process.env.NOD_HA_BOT_DIAGNOSTICS==='1'&&botId!==undefined;
if(diagnostic)console.error('NOD_BOT_CLIENT_ARGS_VALID');
try{
  const config=JSON.parse(readFileSync('/run/nod-workspace-client/settings.json','utf8'));
  const manifest=JSON.parse(readFileSync('/app/workspace-programs/manifest.json','utf8'));
  const socket=connectGateway(config);
  const bot=botId===undefined?{}:{bot:{id:botId,uid}};
  let failed=false;
  socket.on('error',()=>{failed=true;if(diagnostic)console.error('NOD_BOT_CLIENT_CONNECT_FAILED');});
  process.stdin.on('error',()=>socket.destroy());
  process.stdout.on('error',()=>socket.destroy());
  socket.once('secureConnect',()=>{
    if(diagnostic)console.error('NOD_BOT_CLIENT_TLS_CONNECTED');
    socket.write(JSON.stringify(id==='@recover'?
      {type:'recover',program:manifest.command,...bot}:
      {type:'command',threadId:id,program:manifest.command,...bot})+'\n');
    // Upstream 0.11.4 waits for the supervisor ready frame before sending
    // the request, but the broker spawns the supervisor only after it has
    // validated that request. Emit ready here; the broker swallows the
    // supervisor's own ready frame so upstream sees exactly one.
    process.stdout.write('{"type":"ready"}\n');
    process.stdin.pipe(socket);
    socket.pipe(process.stdout,{end:false});
  });
  socket.once('close',hadError=>{
    if(diagnostic)console.error('NOD_BOT_CLIENT_SOCKET_CLOSED');
    process.stdin.unpipe(socket);process.stdin.destroy();
    process.exitCode=(hadError||failed)?1:0;
  });
}catch{
  console.error('Workspace command transport unavailable');
  process.exitCode=1;
}
