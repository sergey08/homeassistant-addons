// Synthetic loopback MCP and actual Ingress client. No production credentials.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
const key='ci-only-synthetic-mcp-token';
const endpoint='http://127.0.0.1:11434/mcp';
if(process.argv[2]==='serve'){
  createServer(async(req,res)=>{
    const json=(data,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data));};
    if(req.url!=='/mcp')return json({},404);
    if(req.headers.authorization!=='Bearer '+key)return json({},401);
    if(req.method!=='POST')return res.writeHead(405).end();
    let body='';for await(const chunk of req)body+=chunk;
    const {id,method,params}=JSON.parse(body);
    if(id===undefined)return res.writeHead(202).end();
    if(method==='initialize')return json({jsonrpc:'2.0',id,result:{protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'CI MCP',version:'1.0.0'}}});
    if(method==='tools/list')return json({jsonrpc:'2.0',id,result:{tools:[{name:'ci_read_marker',description:'Synthetic read',inputSchema:{type:'object'}}]}});
    return json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
  }).listen(11434,'127.0.0.1');
}else{
  const base='http://nod-ci-server:8099';
  const admin={'x-remote-user-id':'ci-admin','x-remote-user-groups':'system-admin'};
  const marked={...admin,'x-nod-ingress-request':'1'};
  const request=(path,method='GET',body,headers=method==='GET'?admin:marked)=>fetch(base+path,{method,headers:{...(body===undefined?{}:{'content-type':'application/json'}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(60000)});
  const create='/api/apps/mcp';
  const data={name:'CI Ingress MCP',auth:'bearer',endpoint};
  for(const headers of [{},{...marked,'x-remote-user-groups':'system-users'},admin,{...marked,'content-type':'text/plain'}]){
    assert.equal((await request(create,'POST',data,headers)).status,403);
  }
  assert.equal((await request(create,'POST',data,{...marked,'x-nod-account':'wrong-account'})).status,401);
  assert.equal((await request(create,'POST',{})).status,400);
  assert.equal((await request(create+'/unexpected','POST',{})).status,405);
  assert.equal((await request(create+'%2f','POST',{})).status,405);
  assert.equal((await request(create,'PUT',{})).status,405);
  const proposal=await request(create,'POST',data);
  assert.equal(proposal.status,200,'MCP creation via Ingress');
  const {id}=await proposal.json();
  assert.match(id,/^[a-f0-9-]{36}$/);
  const discovery='/api/apps/discovery/'+id;
  const details=await request(discovery);
  assert.equal(details.status,200);
  const info=await details.json();
  assert.equal(info.paths[0].auth,'bearer');
  assert.equal(info.paths[0].endpoint,endpoint);
  assert.ok(!JSON.stringify(info).includes(key));
  const complete=discovery+'/complete';
  const credentials={token:key,accountName:'CI Ingress account'};
  assert.equal((await request(complete,'POST',credentials,admin)).status,403);
  assert.equal((await request(complete,'POST',credentials,{...marked,'x-nod-account':'wrong-account'})).status,401);
  assert.equal((await request(discovery,'GET',undefined,{...admin,'x-nod-account':'wrong-account'})).status,401);
  assert.equal((await request(discovery+'/unexpected','POST',{})).status,405);
  const wrong=await request(complete,'POST',{...credentials,token:'incorrect-synthetic-token'});
  assert.ok(!wrong.ok,'wrong credential must not connect');
  const connected=await request(complete,'POST',credentials);
  assert.equal(connected.status,200,'complete MCP setup via Ingress');
  assert.equal((await connected.json()).ok,true);
  const apps=await request('/api/apps');
  assert.equal(apps.status,200);
  const rows=await apps.json();
  assert.ok(rows.some(row=>row.accountName===credentials.accountName));
  assert.ok(!JSON.stringify(rows).includes(key));
  console.log('NOD_MANUAL_MCP_INGRESS_OK');
  // Exercise actual upstream handlers with a synthetic unknown UUID. No model or user action.
  const missing='00000000-0000-4000-8000-000000000001';
  const select='/api/interactions/'+missing+'/select';
  const dismiss='/api/interactions/'+missing+'/dismiss';
  const messageDismiss='/api/messages/'+missing+'/dismiss';
  for(const [path,body] of [[select,{optionIds:['a']}],[dismiss,{}],[messageDismiss,{}]]){
    for(const headers of [{},{...marked,'x-remote-user-groups':'system-users'},admin,{...marked,'content-type':'text/plain'}])
      assert.equal((await request(path,'POST',body,headers)).status,403);
    assert.equal((await request(path,'POST',body,{...marked,'x-nod-account':'wrong-account'})).status,401);
    assert.equal((await request(path,'PUT',body)).status,405);
    assert.equal((await request(path+'/extra','POST',body)).status,405);
    assert.equal((await request(path.replace(missing,'not-a-uuid'),'POST',body)).status,405);
    assert.equal((await request(path.replace('/'+missing,'/%2f'+missing),'POST',body)).status,405);
  }
  assert.equal((await request(select,'POST',{optionIds:[]})).status,400);
  const selected=await request(select,'POST',{optionIds:['a']});
  assert.ok([404,503].includes(selected.status),'selection must reach upstream: '+selected.status);
  const selectedBody=await selected.json();
  assert.ok(['interaction_not_found','model_required'].includes(selectedBody.code),JSON.stringify(selectedBody));
  for(const [path,code] of [[dismiss,'interaction_not_found'],[messageDismiss,'question_not_found']]){
    const response=await request(path,'POST',{});
    assert.equal(response.status,404);
    assert.equal((await response.json()).code,code);
  }
  console.log('NOD_INTERACTION_INGRESS_ROUTES_OK');
  const botApi='/api/bots';
  const skillApi='/api/memory/skills';
  const addedApi='/api/memory/added-skills';
  assert.deepEqual(await (await request(addedApi+'/local')).json(),[],'Server must not enumerate desktop skills');
  for(const path of [botApi,skillApi,addedApi,addedApi+'/preview',skillApi+'/ci-example/restore','/api/memory/skill-archive/restore']){
    for(const headers of [admin,{...marked,'x-remote-user-groups':'system-users'}, {...marked,'content-type':'text/plain'}])
      assert.equal((await request(path,'POST',{},headers)).status,403,path);
    assert.equal((await request(path,'POST',{},{...marked,'x-nod-account':'wrong-account'})).status,401,path);
  }
  assert.equal((await request(botApi+'/invalid','PATCH',{})).status,405);
  assert.equal((await request(skillApi+'/ci%2fother/restore','POST',{})).status,405);
  const createdBot=await request(botApi,'POST',{name:'CI Ingress Bot'});
  if(createdBot.status===409){
    assert.equal((await createdBot.json()).error,'Connect a model in Settings before you add a bot.');
    console.log('NOD_BOT_MODEL_REQUIRED_OK');
  }else{
    assert.equal(createdBot.status,200);
    const botPath=botApi+'/'+(await createdBot.json()).id;
    assert.equal((await request(botPath+'/messages')).status,200);
    assert.equal((await request(botPath,'PATCH',{name:'CI Updated Bot'})).status,200);
    assert.equal((await request(botPath,'DELETE')).status,200);
    console.log('NOD_BOT_CRUD_OK');
  }
  console.log('NOD_BOT_SKILL_INGRESS_OK');
  // Phone offer API, isolated synthetic owner. Selecting a channel only records
  // the offer response; actual channel setup is a separate user action.
  const offer='/api/phone-offer';
  for(const headers of [{},{...marked,'x-remote-user-groups':'system-users'},admin,{...marked,'content-type':'text/plain'}])
    assert.equal((await request(offer,'POST',{choice:'not_now'},headers)).status,403);
  assert.equal((await request(offer,'POST',{choice:'not_now'},{...marked,'x-nod-account':'wrong-account'})).status,401);
  assert.equal((await request(offer,'PUT',{choice:'not_now'})).status,405);
  assert.equal((await request(offer+'/extra','POST',{choice:'not_now'})).status,405);
  assert.equal((await request(offer+'%2f','POST',{choice:'not_now'})).status,405);
  assert.equal((await request(offer,'POST',{choice:'invalid'})).status,400);
  for(const choice of ['telegram','whatsapp','not_now']){
    const response=await request(offer,'POST',{choice});
    assert.equal(response.status,200,'phone offer choice '+choice);
    assert.equal((await response.json()).ok,true);
  }
  console.log('NOD_PHONE_OFFER_INGRESS_OK');
  // Actual audio multipart handler, no real model or speech provider.
  const audio='/api/messages/audio';
  const wav=Buffer.alloc(46);
  wav.write('RIFF',0);wav.writeUInt32LE(38,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(2,40);
  const form=(mime='audio/wav',message='{}')=>{
    const f=new FormData();f.append('message',message);
    f.append('file',new Blob([wav],{type:mime}),'ci.wav');return f;
  };
  const upload=(path=audio,headers=marked,body=form(),method='POST')=>
    fetch(base+path,{method,headers,body,signal:AbortSignal.timeout(60000)});
  for(const headers of [{},{...marked,'x-remote-user-groups':'system-users'},admin])
    assert.equal((await upload(audio,headers)).status,403);
  assert.equal((await upload(audio,{...marked,'x-nod-account':'wrong-account'})).status,401);
  assert.equal((await request(audio,'POST',{})).status,403);
  assert.equal((await upload(audio,{...marked,'content-type':'multipart/form-data'})).status,403);
  assert.equal((await upload(audio+'/extra')).status,405);
  assert.equal((await upload(audio+'%2f')).status,405);
  assert.equal((await upload(audio+'?other=1')).status,405);
  assert.equal((await upload(audio,marked,form(),'PUT')).status,405);
  assert.equal((await request(audio)).status,405);
  assert.equal((await upload(create,marked,form())).status,403);
  const invalidMime=await upload(audio,marked,form('text/plain'));
  assert.equal(invalidMime.status,400);
  assert.equal((await invalidMime.json()).error,'Choose an audio recording.');
  const invalidDetails=await upload(audio,marked,form('audio/wav','not json'));
  assert.equal(invalidDetails.status,400);
  assert.equal((await invalidDetails.json()).error,'Check the voice message details.');
  const parsed=await upload();
  assert.equal(parsed.status,400);
  assert.equal((await parsed.json()).error,'Check the supplied values.');
  // Reject over-limit declared and chunked bodies without dispatching them.
  const {request:rawRequest}=await import('node:http');
  const oversize=await new Promise((resolve,reject)=>{
    const req=rawRequest(base+audio,{method:'POST',headers:{...marked,'content-type':'multipart/form-data; boundary=ci-limit','content-length':34*1024*1024+1}},res=>{res.resume();resolve(res.statusCode);});
    req.on('error',reject);req.end();
  });
  assert.equal(oversize,413);
  const chunked=await new Promise((resolve,reject)=>{
    const req=rawRequest(base+audio,{method:'POST',headers:{...marked,'content-type':'multipart/form-data; boundary=ci-limit','transfer-encoding':'chunked'}},res=>{res.resume();resolve(res.statusCode);});
    req.on('error',reject);
    const block=Buffer.alloc(1024*1024);
    let count=0;
    function write(){while(count<35){count++;if(!req.write(block)){req.once('drain',write);return;}}req.end();}
    write();
  });
  assert.equal(chunked,413);
  console.log('NOD_AUDIO_MESSAGE_INGRESS_OK');
  const files='/api/uploads';
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL1sAAAAASUVORK5CYII=','base64');
  const fileForm=(bytes=png,name='ci-image.png',mime='image/png')=>{
    const f=new FormData();f.append('file',new Blob([bytes],{type:mime}),name);return f;
  };
  for(const headers of [{},{...marked,'x-remote-user-groups':'system-users'},admin])
    assert.equal((await upload(files,headers,fileForm())).status,403);
  assert.equal((await upload(files,{...marked,'x-nod-account':'wrong-account'},fileForm())).status,401);
  assert.equal((await request(files,'POST',{})).status,403);
  assert.equal((await upload(files+'/extra',marked,fileForm())).status,405);
  assert.equal((await upload(files+'%2f',marked,fileForm())).status,405);
  assert.equal((await upload(files+'?x=1',marked,fileForm())).status,405);
  assert.equal((await upload(files,marked,fileForm(),'PUT')).status,405);
  assert.equal((await request(files)).status,405);
  const ids=[];
  for(const [bytes,name,mime] of [[png,'ci-image.png','image/png'],[Buffer.from('Synthetic attachment test'),'ci-file.txt','text/plain']]){
    const response=await upload(files,marked,fileForm(bytes,name,mime));
    assert.equal(response.status,200,'attachment upload must reach storage');
    const artifact=await response.json();
    assert.match(artifact.id,/^[a-f0-9-]{36}$/);
    assert.equal(artifact.name,name);assert.equal(artifact.mimeType,mime);assert.equal(artifact.size,bytes.length);
    assert.equal(artifact.url,'/api/artifacts/'+artifact.id);
    const downloaded=await request(artifact.url);
    assert.equal(downloaded.status,200);
    assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()),bytes);
    ids.push(artifact.id);
  }
  const renew=files+'/renew';
  assert.equal((await request(renew,'POST',{ids},admin)).status,403);
  assert.equal((await request(renew,'POST',{ids},{...marked,'x-nod-account':'wrong-account'})).status,401);
  assert.equal((await upload(renew,marked,fileForm())).status,403);
  const renewed=await request(renew,'POST',{ids});
  assert.equal(renewed.status,200);
  assert.deepEqual((await renewed.json()).map(x=>x.id).sort(),ids.sort());
  const fileOversize=await new Promise((resolve,reject)=>{
    const req=rawRequest(base+files,{method:'POST',headers:{...marked,'content-type':'multipart/form-data; boundary=ci-limit','content-length':91*1024*1024+1}},res=>{res.resume();resolve(res.statusCode);});
    req.on('error',reject);req.end();
  });
  assert.equal(fileOversize,413);
  console.log('NOD_ATTACHMENT_UPLOAD_INGRESS_OK');
  const stop='/api/thread/stop';
  for(const headers of [{},{...marked,'x-remote-user-groups':'system-users'},admin,{...marked,'content-type':'text/plain'}])
    assert.equal((await request(stop,'POST',{},headers)).status,403);
  assert.equal((await request(stop,'POST',{}, {...marked,'x-nod-account':'wrong-account'})).status,401);
  assert.equal((await request(stop,'PUT',{})).status,405);
  assert.equal((await request(stop,'GET')).status,404);
  assert.equal((await request(stop+'/extra','POST',{})).status,405);
  assert.equal((await request(stop+'%2f','POST',{})).status,405);
  assert.equal((await upload(stop,marked,form())).status,403);
  // No real agent or model in this isolated owner: exercise the original stop handler.
  const stopped=await request(stop,'POST',{});
  assert.equal(stopped.status,200);
  assert.equal((await stopped.json()).ok,true);
  console.log('NOD_THREAD_STOP_INGRESS_OK');
  // No active browser in this fixture. Check that the exact routes reach the
  // original lifecycle checks, while private handoff requests fail closed.
  const handoff='/api/browser-handoff';
  const turnId='00000000-0000-4000-8000-000000000093';
  const view='ci-private-browser';
  const stream=`${handoff}/stream?turnId=${turnId}&view=${view}`;
  const handoffHeaders={...marked, origin:'https://home-assistant.example', 'sec-fetch-site':'same-origin'};
  assert.equal((await request(stream,'GET',undefined,admin)).status,403);
  assert.equal((await request(stream,'GET',undefined,{...handoffHeaders,'x-remote-user-groups':'system-users'})).status,403);
  assert.equal((await request(stream,'GET',undefined,{...handoffHeaders,'x-nod-account':'wrong-account'})).status,401);
  assert.equal((await request(stream,'GET',undefined,handoffHeaders)).status,423);
  assert.equal((await request(handoff+'/stream/extra','GET',undefined,handoffHeaders)).status,404);
  const handoffRequests=[
    ['', {turnId, inputs:[{type:'key',key:'Tab'}]}, 423],
    ['/frame-ack', {turnId,view}, 409],
    ['/navigate', {turnId,action:'back'}, 423],
    ['/done', {turnId}, 423],
    ['/save-login', {turnId}, 409],
  ];
  for (const [suffix,body,status] of handoffRequests) {
    const path=handoff+suffix;
    assert.equal((await request(path,'POST',body,marked)).status,403);
    assert.equal((await request(path,'POST',body,{...handoffHeaders,origin:'http://home-assistant.example'})).status,403);
    assert.equal((await request(path,'POST',body,{...handoffHeaders,'sec-fetch-site':'cross-site'})).status,403);
    assert.equal((await request(path,'POST',body,{...handoffHeaders,'x-nod-account':'wrong-account'})).status,401);
    assert.equal((await request(path,'POST',body,handoffHeaders)).status,status);
    assert.equal((await request(path+'/extra','POST',body,handoffHeaders)).status,405);
  }
  console.log('NOD_BROWSER_HANDOFF_ROUTES_INGRESS_OK');
  const feedback='/api/feedback';
  const absentDraft=feedback+'/drafts/00000000-0000-4000-8000-000000000091';
  const absentReceipt=feedback+'/00000000-0000-4000-8000-000000000092';
  for(const path of [feedback+'/context',absentDraft,absentReceipt]){
    assert.equal((await request(path,'GET',undefined,{})).status,403);
    assert.equal((await request(path,'GET',undefined,{...admin,'x-remote-user-groups':'system-users'})).status,403);
    assert.equal((await request(path,'GET',undefined,{...admin,'x-nod-account':'wrong-account'})).status,401);
  }
  for(const path of [feedback,feedback+'/report',absentDraft+'/send',absentReceipt+'/retry']){
    for(const headers of [{},{...marked,'x-remote-user-groups':'system-users'},admin,{...marked,'content-type':'text/plain'}])
      assert.equal((await request(path,'POST',{},headers)).status,403);
    assert.equal((await request(path,'POST',{}, {...marked,'x-nod-account':'wrong-account'})).status,401);
    assert.equal((await request(path,'PUT',{})).status,405);
    assert.equal((await request(path+'/extra','POST',{})).status,405);
    assert.equal((await upload(path,marked,form())).status,403);
  }
  assert.equal((await request(feedback+'/drafts/not-a-uuid','GET')).status,404);
  assert.equal((await request(feedback+'/drafts/not-a-uuid/send','POST',{})).status,405);
  const feedbackContext=await request(feedback+'/context');
  assert.equal(feedbackContext.status,200);
  assert.equal(typeof (await feedbackContext.json()).enabled,'boolean');
  // Local preview, without submitting any report to the vendor.
  const preview=await request(feedback+'/report','POST',{});
  assert.equal(preview.status,200);
  const report=await preview.json();
  assert.match(report.id,/^[a-f0-9-]{36}$/);
  assert.equal(typeof report.content,'string');
  assert.ok(report.content.length>0&&report.content.length<=512*1024);
  const draft=await request(absentDraft);
  assert.equal(draft.status,404);
  assert.equal((await draft.json()).error,'This bug report is no longer available.');
  const send=await request(absentDraft+'/send','POST',{reportId:report.id});
  assert.equal(send.status,404);
  assert.equal((await send.json()).error,'This bug report is no longer available.');
  const rejected=await request(feedback,'POST',{});
  assert.equal(rejected.status,400);
  const receipt=await request(absentReceipt);
  assert.equal(receipt.status,200);
  assert.equal((await receipt.json()).status,'rejected');
  assert.equal((await request(absentReceipt+'/retry','POST',{})).status,409);
  console.log('NOD_FEEDBACK_INGRESS_OK');
}
