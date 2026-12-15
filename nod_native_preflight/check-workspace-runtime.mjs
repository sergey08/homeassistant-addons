// One synthetic runtime task, real Workspace and Chromium; no model/account/MCP calls.
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createAgentRuntime} from './src/runtime/index.ts';
import {createSandbox} from './src/providers/pi/sandbox.ts';
import {createContainerBrowserComputer} from './src/providers/container-browser/index.ts';
import {createHaWorkspace,canContinueTranscribedRecording} from './workspace-runtime.mjs';
const quote=value=>"'"+value.replaceAll("'","'\\''")+"'";
const ci=process.argv.includes('--ci');
const url=ci?'http://93.184.216.34/':'https://www.iana.org/help/example-domains';
const marker=ci?'Nod runtime browser fixture':'Example Domains';
const root=await mkdtemp('/tmp/nod-runtime-check-');
const workspace=createHaWorkspace({workspaceRoot:join(root,'workspaces')});
const computer=createContainerBrowserComputer({dataRoot:root,container:'nod-browser-unavailable',timeoutMs:20000});
assert.equal(workspace.connectedCliAvailable,false);
// The same Chromium handoff used for a sign-in popup, on CI's isolated network.
async function checkBrowserHandoff() {
  const id=randomUUID();
  const controller=new AbortController();
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]);
  const frames=computer.view(id,signal);
  const origin=new URL(url).origin;
  const popup=new URL(origin);
  popup.port='443';
  const click=async()=>{
    for (const event of ['down','up']) {
      await computer.control(id,{type:'mouse',event,x:0.5,y:0.5,button:'left'},signal);
    }
  };
  const waitForOrigin=async(expected)=>{
    for (let result=await frames.next(); !result.done; result=await frames.next()) {
      const frame=result.value;
      if(frame.origin!==expected)continue;
      assert.equal(frame.image.subarray(0,2).toString('hex'),'ffd8');
      return;
    }
    throw new Error('Browser handoff did not show origin '+expected);
  };
  try {
    await computer.act(id,{action:'open',url:new URL('/handoff',origin).href},signal);
    await waitForOrigin(origin);
    console.log('NOD_HANDOFF_OPEN_CLICK');
    await click();
    await waitForOrigin(popup.origin);
    console.log('NOD_HANDOFF_RETURN_CLICK');
    await click();
    await waitForOrigin(origin);
    console.log('NOD_RUNTIME_BROWSER_HANDOFF_POPUP_OK');
  } finally {
    controller.abort();
    await frames.return();
    await computer.close(id);
  }
}
let taskMode=false,openingError;
let runtime;
const ids=[];
const agent={
  async open(options){
    const browser=options.tools.find(tool=>tool.name==='browser');
    assert.ok(browser, "Browser must be registered in chat and tasks");
    assert.equal(options.workspace.runConnectedCli,undefined);
    return{
      resumed:false,abort(){},dispose(){},
      async prompt(){
        try{
          // Exercise the same remote binary staging used for user uploads in
          // ordinary chat as well as in tasks. The helper is independent of models.
          const attachmentName=randomUUID()+'-Screenshot prueba á.png';
          const attachmentBytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL1sAAAAASUVORK5CYII=','base64');
          await workspace.writeArtifact(options.threadId,attachmentName,attachmentBytes);
          assert.deepEqual(Buffer.from(await workspace.readArtifact(options.threadId,attachmentName,attachmentBytes.length)),attachmentBytes);
          const larger=Buffer.alloc(2*1024*1024+31,0xa7);
          const largerName='uploads/'+randomUUID()+'-documento.bin';
          await workspace.writeArtifact(options.threadId,largerName,larger);
          assert.deepEqual(Buffer.from(await workspace.readArtifact(options.threadId,largerName,larger.length)),larger);
          // The file path is relative to the thread root; unicode and spaces
          // must survive the authenticated command transport.
          await assert.rejects(workspace.readArtifact(options.threadId,attachmentName+'.missing',1024),/No file exists/);
          await assert.rejects(workspace.readArtifact(options.threadId,attachmentName,1),/larger than the allowed size/);
          // Real 3-second PCM WAV, same UUID-prefixed name used by stageUploads,
          // including a second write into the existing conversation directory.
          const recording=Buffer.alloc(44+16000*2*3);
          recording.write('RIFF',0);recording.writeUInt32LE(recording.length-8,4);
          recording.write('WAVEfmt ',8);recording.writeUInt32LE(16,16);
          recording.writeUInt16LE(1,20);recording.writeUInt16LE(1,22);
          recording.writeUInt32LE(16000,24);recording.writeUInt32LE(32000,28);
          recording.writeUInt16LE(2,32);recording.writeUInt16LE(16,34);
          recording.write('data',36);recording.writeUInt32LE(recording.length-44,40);
          for(let offset=44;offset<recording.length;offset+=2)recording.writeInt16LE(Math.round(4000*Math.sin((offset-44)*Math.PI*440/16000)),offset);
          const clip={id:randomUUID(),mime_type:'audio/wav'};
          const clipName=clip.id+'-voice.wav';
          for(let repeat=0;repeat<2;repeat++){
            await workspace.writeArtifact(options.threadId,clipName,recording);
            assert.deepEqual(Buffer.from(await workspace.readArtifact(options.threadId,clipName,recording.length)),recording);
          }
          // Force a real file-helper rejection: path is a nonempty directory,
          // never bypass the path guard. Check the same policy thread.ts uses.
          const dir=clip.id+'-collision.wav';
          await workspace.writeArtifact(options.threadId,dir+'/child.txt',Buffer.from('keep'));
          let fileError;
          try{await workspace.writeArtifact(options.threadId,dir,recording);}catch(error){fileError=error;}
          assert.equal(fileError?.code,'NOD_HA_WORKSPACE_WRITE_FAILED');
          const metadata={id:clip.id,mimeType:'audio/wav'};
          const condition={error:fileError,signal:new AbortController().signal,transcribed:true,items:[metadata],inputAttachments:[metadata],upload:clip};
          assert.equal(canContinueTranscribedRecording(condition),true);
          for(const bad of [{transcribed:false},{signal:AbortSignal.abort()},{items:[metadata,{id:randomUUID()}]},{inputAttachments:[]},{upload:{...clip,mime_type:'image/png'}},{upload:{...clip,id:randomUUID()}},{error:new Error('transport failed')}])
            assert.equal(canContinueTranscribedRecording({...condition,...bad}),false);
          assert.deepEqual(Buffer.from(await workspace.readArtifact(options.threadId,dir+'/child.txt',4)),Buffer.from('keep'));
          console.log(taskMode?'NOD_RUNTIME_TASK_VOICE_STAGING_OK':'NOD_RUNTIME_CHAT_VOICE_STAGING_OK');
          console.log(taskMode?'NOD_RUNTIME_TASK_ATTACHMENT_OK':'NOD_RUNTIME_CHAT_ATTACHMENT_OK');
          if(taskMode){
            const sandbox=createSandbox(options.workspace,'Europe/Madrid');
            const bash=sandbox.find(tool=>tool.name==='bash');
            const write=sandbox.find(tool=>tool.name==='write');
            const read=sandbox.find(tool=>tool.name==='read');
            assert.ok(bash&&write&&read);
            const signal=new AbortController().signal;
            const invoke=async(tool,args)=>options.runTool(tool.name,args,()=>tool.execute('fixture-'+randomUUID(),args,signal,undefined,{cwd:options.workspace.path}));
            const result=await invoke(bash,{command:'printf runtime-fixture-ok'});
            assert.match(JSON.stringify(result),/runtime-fixture-ok/);
            const guard=await invoke(bash,{command:'/usr/bin/python3 -I -c '+quote('import os,pathlib,resource; s=pathlib.Path("/proc/self/status").read_text(); assert os.getuid()==1000; assert "SUPERVISOR_TOKEN" not in os.environ; assert not os.access("/run/nod-workspace-gateway/settings.json",os.R_OK); assert resource.getrlimit(resource.RLIMIT_NOFILE)==(128,128); assert resource.getrlimit(resource.RLIMIT_NPROC)==(256,256); assert "CapEff:\\t0000000000000000" in s; print("limits-verified")')});
            assert.match(JSON.stringify(guard),/limits-verified/);
            console.log('NOD_RUNTIME_WORKSPACE_EXEC_AND_GUARDS_OK');
            const path=options.workspace.path+'/drafts/fixture.txt';
            await invoke(write,{path,content:'synthetic runtime file'});
            assert.match(JSON.stringify(await invoke(read,{path})),/synthetic runtime file/);
            const payload=Buffer.alloc(600*1024,65);
            await workspace.writeArtifact(options.threadId,'chunked-fixture.bin',payload);
            assert.deepEqual(Buffer.from(await workspace.readArtifact(options.threadId,'chunked-fixture.bin',payload.length)),payload);
            await assert.rejects(workspace.readArtifact(options.threadId,'../escape',1024));
            console.log('NOD_RUNTIME_WORKSPACE_FILES_OK');
          }
          {
            const call=async args=>options.runTool('browser',args,()=>browser.execute(args));
            await call({action:'open',url});
            const page=await call({action:'snapshot'});
            assert.ok(JSON.stringify(page).includes(marker),'Expected public page text was not observed');
            const screenshot=await call({action:'screenshot'});
            assert.ok(screenshot.content.some(item=>item.type==='image'&&item.data.length>1000));
            console.log(taskMode ? 'NOD_RUNTIME_TASK_BROWSER_SNAPSHOT_AND_SCREENSHOT_OK' : 'NOD_RUNTIME_CHAT_BROWSER_SNAPSHOT_AND_SCREENSHOT_OK');
          }
          options.onEvent({type:'final',text:'Synthetic runtime fixture completed.'});
        }catch(error){openingError=error;throw error;}
      }
    };
  },
  dispose(){}
};
runtime=createAgentRuntime({agent,computer,workspace});
try{
  for(const work of [false,true]){
    taskMode=work;
    const id='runtime-'+randomUUID();ids.push(id);
    const context={threadId:id,sessionId:id,turnId:randomUUID(),prompt:'Synthetic adapter check.',history:[],
      workspacePath:join(root,'workspaces',id),signal:new AbortController().signal,attachments:[],timeZone:'Europe/Madrid',locale:'en-US',
      emit:async()=>{},reply:async()=>{},delta(){},
      publish:async()=>{throw Error('Publishing is outside this fixture');},
      requestCredential:async()=>{throw Error('Credentials are outside this fixture');},
      integration:async()=>{throw Error('Apps are outside this fixture');},
      manage:async()=>{throw Error('Management is outside this fixture');},
      ...(work?{taskContext:{id:randomUUID(),title:'Synthetic runtime check',brief:'Read public fixture with real browser.',doneWhen:'Snapshot and screenshot verified',revision:1}}:{})
    };
    const result=await runtime.runTurn(context);
    if(openingError)throw openingError;
    assert.equal(result.status,'succeeded');
  }
  // High-level integration: this is the same Workspace.open(...) interface
  // used by Nod's additional bots, not just the low-level transport parser.
  const botThread='bot-runtime-'+randomUUID();
  ids.push(botThread);
  const bot={id:randomUUID(),uid:160001};
  const botSession=workspace.open({threadId:botThread,bot,
    workspacePath:join(root,'workspaces',botThread),signal:new AbortController().signal});
  console.log('NOD_RUNTIME_BOT_START');
  const generated=await botSession.exec(
    'cd '+quote(botSession.path)+' && /opt/nod-artifacts/bin/python -I -c '+
    quote('from pypdf import PdfWriter,PdfReader; w=PdfWriter(); w.add_blank_page(width=200,height=200); w.write("hola.pdf"); assert len(PdfReader("hola.pdf").pages)==1'),
    {timeoutMs:30000});
  assert.equal(generated.exitCode,0,'A bot must be able to create a PDF in its own workspace');
  console.log('NOD_RUNTIME_BOT_PDF_EXEC_SUCCEEDED');
  const botBytes=await workspace.readArtifact(botThread,'bots/'+bot.id+'/hola.pdf',1024*1024);
  assert.equal(Buffer.from(botBytes).subarray(0,5).toString(),'%PDF-','Nod must attach the bot-created PDF');
  console.log('NOD_RUNTIME_BOT_PDF_ATTACHMENT_SUCCEEDED');
  const cleaned=await botSession.exec('cd '+quote(botSession.path)+' && rm -f hola.pdf team && rm -rf .home && cd ../ && rmdir '+quote(bot.id),{timeoutMs:30000});
  assert.equal(cleaned.exitCode,0);
  console.log('NOD_RUNTIME_BOT_CLEANUP_SUCCEEDED');
  assert.equal(typeof workspace.retireBot,'function');
  console.log('NOD_RUNTIME_BOT_RETIRE_START');
  await workspace.retireBot(botThread,bot);
  console.log('NOD_RUNTIME_BOT_PDF_AND_RETIRE_OK');
  // Keep the browser handoff test, but run it after the bot regression so a
  // transient browser input failure cannot mask the independent bot result.
  if(ci)await checkBrowserHandoff();
  console.log('NOD_RUNTIME_ADAPTER_TASK_OK');
}catch(error){
  console.error('NOD_RUNTIME_ADAPTER_TASK_FAILED '+String(error?.code??error?.name??'Error').replace(/[^A-Za-z0-9_]/g,''));
  if(ci)console.error(error);
  process.exitCode=1;
}finally{
  for(const id of ids){
    const session=workspace.open({threadId:id,workspacePath:join(root,'workspaces',id),signal:new AbortController().signal});
    await session.exec('/usr/bin/python3 -I -c '+quote('import os,shutil; p=os.getcwd(); os.chdir("/var/tmp"); shutil.rmtree(p)'),{timeoutMs:10000}).catch(()=>{});
  }
  await runtime.dispose().catch(()=>{});
  await rm(root,{recursive:true,force:true});
}
