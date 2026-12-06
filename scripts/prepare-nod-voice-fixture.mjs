// CI only: extend the pinned upstream thread integration fixture.
// It uses a disposable database, synthetic speech/agent, real message endpoint,
// persisted recording and the authenticated Workspace adapter. No vendor calls.
import { readFileSync, writeFileSync } from 'node:fs';
const path=process.argv[2];
if(!path)throw Error('Pass the copied upstream thread.test.ts');
let source=readFileSync(path,'utf8');
const anchor="      let firstThreadId = '';";
if(source.split(anchor).length!==2)throw Error('Pinned thread fixture anchor changed');
const addition=`
      if (process.env.NOD_HA_CI_VOICE_E2E === '1') {
        const { createHaWorkspace } = await import('../workspace-runtime.mjs');
        const workspaceAdapter = createHaWorkspace({workspaceRoot:join(root,'workspaces')});
        let failCopy = false;
        let confirmedFailure = false;
        let latestPath = '';
        let copiedThread = '';
        const clip = Buffer.alloc(44+16000*2*3);
        clip.write('RIFF',0);clip.writeUInt32LE(clip.length-8,4);
        clip.write('WAVEfmt ',8);clip.writeUInt32LE(16,16);
        clip.writeUInt16LE(1,20);clip.writeUInt16LE(1,22);
        clip.writeUInt32LE(16000,24);clip.writeUInt32LE(32000,28);
        clip.writeUInt16LE(2,32);clip.writeUInt16LE(16,34);
        clip.write('data',36);clip.writeUInt32LE(clip.length-44,40);
        for(let i=44;i<clip.length;i+=2)
          clip.writeInt16LE(Math.round(4000*Math.sin((i-44)*Math.PI*440/16000)),i);
        dependencies.workspaceAvailable = () => true;
        dependencies.writeArtifact = async (id,path,bytes,signal) => {
          copiedThread=id;latestPath=path;
          if(failCopy) await workspaceAdapter.writeArtifact(id,path+'/child.txt',Buffer.from('keep'),signal);
          try { await workspaceAdapter.writeArtifact(id,path,bytes,signal); }
          catch(error) {
            assert.equal((error as Error & {code?:string}).code,'NOD_HA_WORKSPACE_WRITE_FAILED');
            confirmedFailure=true;
            throw error;
          }
        };
        let observed=0;
        inspectObserver = async context => {
          assert.equal(context.prompt, transcript);
          assert.equal(context.audioCaption,'');
          assert.equal(context.attachments.length,1);
          const file=context.attachments[0]!;
          assert.equal(file.mimeType,'audio/wav');
          assert.ok(file.id);
          assert.deepEqual(Buffer.from(await context.readAudio!({id:file.id!,mimeType:file.mimeType},context.signal)),clip);
          if(failCopy){
            assert.equal(file.workspaceFile,undefined);
            assert.equal(confirmedFailure,true);
            assert.deepEqual(Buffer.from(await workspaceAdapter.readArtifact(copiedThread,latestPath+'/child.txt',4)),Buffer.from('keep'));
          }else{
            assert.equal(file.workspaceFile,'/workspace/'+context.threadId+'/'+latestPath);
            assert.deepEqual(Buffer.from(await workspaceAdapter.readArtifact(copiedThread,latestPath,clip.length)),clip);
          }
          observed++;
          await context.reply('Synthetic voice response');
          return {status:'succeeded'};
        };
        try {
          await thread.startThreadWorkers(dependencies);
          for(const fail of [false,true]){
            failCopy=fail;confirmedFailure=false;
            const response=await sendAudio({threadId,clientMessageId:randomUUID(),text:''},clip,'audio/wav');
            assert.equal(response.statusCode,200,response.body);
            const receipt=response.json<SubmitMessageResponse>();
            assert.equal(receipt.messageText,transcript);
            await waitFor(settled(receipt.turnId),30000);
            assert.equal(await turnStatus(receipt.turnId),'succeeded');
            const saved=await db.pool.query("SELECT text FROM messages WHERE owner_id=$1 AND turn_id=$2 AND role='assistant'",[ownerId,receipt.turnId]);
            assert.ok(saved.rows.some(row=>row.text==='Synthetic voice response'));
            assert.equal(confirmedFailure,fail);
            console.log(fail?'NOD_VOICE_API_CONFIRMED_COPY_FAILURE_RECOVERED':'NOD_VOICE_API_NORMAL_STAGING_OK');
          }
          assert.equal(observed,2);
          // Ordinary file copy failure must still fail; no silent degradation.
          inspectObserver=async()=>{assert.fail('Ordinary failed attachment reached agent');};
          const ordinary=await storeArtifact(Buffer.from('fixture'),'plain.txt','text/plain');
          confirmedFailure=false;
          const sent=await thread.submitUserMessage('Read the ordinary file',[ordinary]);
          await waitFor(settled(sent.turnId),30000);
          assert.equal(confirmedFailure,true);
          assert.equal(await turnStatus(sent.turnId),'failed');
          assert.equal(ran(sent.turnId),undefined);
          console.log('NOD_VOICE_API_ORDINARY_ATTACHMENT_FAILS_CLOSED');
        } finally {
          inspectObserver=undefined;
          delete dependencies.writeArtifact;
          delete dependencies.workspaceAvailable;
          await workspaceAdapter.dispose();
        }
        return;
      }
`;
source=source.replace(anchor,addition+anchor);
writeFileSync(path,source);
console.log('NOD_CI_VOICE_FIXTURE_PREPARED');
