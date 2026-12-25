// Browser regression for the real packaged UI and Ingress; only onboarding is bypassed.
import assert from 'node:assert/strict';
import {createServer, request} from 'node:http';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const mount='/api/hassio_ingress/ci-mcp-browser';
const endpoint='http://127.0.0.1:11434/mcp';
const key='ci-only-synthetic-mcp-token';
if(process.argv[2]==='relay'){
  // CI-only Supervisor simulation, isolated loopback host port and fixed backend.
  createServer((req,res)=>{
    if(!req.url.startsWith(mount+'/'))return res.writeHead(404).end();
    const path=req.url.slice(mount.length);
    const upstream=request({hostname:'nod-ci-server',port:8099,path,method:req.method,
      headers:{...req.headers,host:'nod-ci-server:8099','x-remote-user-id':'ci-admin','x-remote-user-groups':'system-admin'}},reply=>{
      res.writeHead(reply.statusCode,reply.headers);reply.pipe(res);
    });
    upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});
    req.pipe(upstream);
  }).listen(18099,'0.0.0.0');
}else{
  const {chromium}=await import('playwright');
  const profile=await mkdtemp(join(tmpdir(),'nod-print-browser-'));
  const printDirectory=join(profile,'pdf');
  let browser;
  try{
    await mkdir(join(profile,'Default'));
    await mkdir(printDirectory);
    await writeFile(join(profile,'Default','Preferences'),JSON.stringify({
      printing:{print_preview_sticky_settings:{appState:JSON.stringify({
        version:2, selectedDestinationId:'Save as PDF',
        recentDestinations:[{id:'Save as PDF', origin:'local', account:''}],
      })}},
      savefile:{default_directory:printDirectory},
      download:{default_directory:printDirectory},
    }));
    browser=await chromium.launchPersistentContext(profile,{
      headless:false,args:['--no-sandbox','--kiosk-printing'],viewport:{width:430,height:900},
    });
    const page=browser.pages()[0]??await browser.newPage();
    const base='http://127.0.0.1:18099';
    // Playwright routing disables the HTTP cache. Test the packaged mobile
    // entry point twice on an unmodified page before enabling any routes.
    const probe=await browser.newPage();
    // Read-only startup timing: no tokens, URLs, chats or private payloads
    // are sent to CI logs. Collect render blocking and long tasks separately.
    await probe.addInitScript(() => {
      window.__nodStartupProbe={longTasks:[]};
      try {
        new PerformanceObserver(entries=>{
          for(const e of entries.getEntries()){
            window.__nodStartupProbe.longTasks.push({
              start:Math.round(e.startTime),duration:Math.round(e.duration),
            });
          }
        }).observe({type:'longtask',buffered:true});
      } catch {}
    });
    try {
      await probe.setViewportSize({width:390,height:844});
      async function entry() {
        const session=probe.waitForResponse(r=>new URL(r.url()).pathname===mount+'/api/session');
        const html=await probe.goto(base+mount+'/');
        assert.match(html.headers()['cache-control'],/no-store/);
        assert.match((await session).headers()['cache-control'],/no-store/);
        const sizes=await probe.evaluate(()=>performance.getEntriesByType('resource')
          .filter(e=>/\/assets\/[\w-]+-[\w-]{8}\.(js|css)$/.test(e.name))
          .map(e=>[new URL(e.name).pathname,e.transferSize,e.decodedBodySize]));
        assert.ok(sizes.some(([path])=>path.endsWith('.js')));
        assert.ok(sizes.some(([path])=>path.endsWith('.css')));
        const timings=await probe.evaluate(()=>{
          const nav=performance.getEntriesByType('navigation')[0];
          const session=performance.getEntriesByType('resource')
            .filter(e=>new URL(e.name).pathname.endsWith('/api/session'))
            .map(e=>({start:Math.round(e.startTime),duration:Math.round(e.duration)}));
          const paints=performance.getEntriesByType('paint').map(e=>({
            type:e.name,at:Math.round(e.startTime),
          }));
          return {domContentLoaded:Math.round(nav?.domContentLoadedEventEnd??-1),
            load:Math.round(nav?.loadEventEnd??-1),
            responseStart:Math.round(nav?.responseStart??-1),
            session,paints,longTasks:window.__nodStartupProbe?.longTasks??[]};
        });
        console.log('NOD_STARTUP_TIMINGS',JSON.stringify(timings));
        return sizes;
      }
      const cold=await entry();
      const warm=await entry();
      // Lazy chunks race the load event and the set can differ between
      // entries (upstream 0.11.4); the entry JS/CSS must be reused.
      const shared=cold.filter(([path])=>warm.some(([warmPath])=>warmPath===path));
      assert.ok(shared.some(([path])=>path.endsWith('.js')),'warm entry must reuse cold JS');
      assert.ok(shared.some(([path])=>path.endsWith('.css')),'warm entry must reuse cold CSS');
      assert.ok(cold.every(([,bytes])=>bytes>0));
      assert.ok(warm.filter(([path])=>cold.some(([coldPath])=>coldPath===path)).every(([,bytes,decoded])=>bytes===0&&decoded>0));
      console.log('NOD_MOBILE_CACHE_OK',JSON.stringify({cold,warm}));
    } finally { await probe.close(); }
    // A/B startup comparison for Nod 0.10.15's new Clay WebGL2 renderer.
    // Diagnostic only: browser flags are applied to a disposable CI page,
    // never to Home Assistant, production Chrome, or a user's preferences.
    for(const mode of ['webgl-default','webgl2-disabled']){
      const trial=await browser.newPage();
      try{
        await trial.setViewportSize({width:390,height:844});
        if(mode==='webgl2-disabled'){
          await trial.addInitScript(()=>{
            const getContext=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(type,...args){
              if(type==='webgl2')return null;
              return getContext.call(this,type,...args);
            };
          });
        }
        await trial.addInitScript(()=>{
          window.__startup={longTasks:[]};
          try{
            new PerformanceObserver(list=>{
              for(const entry of list.getEntries())window.__startup.longTasks.push({
                start:Math.round(entry.startTime),duration:Math.round(entry.duration),
              });
            }).observe({type:'longtask',buffered:true});
          }catch{}
        });
        // Make A/B exercise the actual authenticated bot shell rather than
        // the first-run onboarding. Same CI-only settings override as below.
        await trial.route('**/api/session',async route=>{
          const response=await route.fetch();
          if(!response.ok())return route.fulfill({response});
          const session=await response.json();
          if(session.settings){
            session.settings.onboardingCompleted=true;
            session.settings.botsIntroSeen=true;
          }
          await route.fulfill({response,json:session});
        });
        await trial.goto(base+mount+'/');
        await trial.waitForTimeout(3800);
        const metrics=await trial.evaluate(()=>{
          const nav=performance.getEntriesByType('navigation')[0];
          const longTasks=window.__startup?.longTasks??[];
          const session=performance.getEntriesByType('resource')
            .filter(e=>new URL(e.name).pathname.endsWith('/api/session'))
            .map(e=>({start:Math.round(e.startTime),duration:Math.round(e.duration)}));
          return {
            responseStart:Math.round(nav?.responseStart??-1),
            domContentLoaded:Math.round(nav?.domContentLoadedEventEnd??-1),
            load:Math.round(nav?.loadEventEnd??-1),session,
            longTasksCount:longTasks.length,
            longTasksTotalMs:longTasks.reduce((sum,e)=>sum+e.duration,0),
            maxLongTaskMs:Math.max(0,...longTasks.map(e=>e.duration)),
            clayCanvasCount:document.querySelectorAll('canvas.avatar-canvas').length,
            shellVisible:Boolean(document.querySelector('.app-shell')),
            progressVisible:Boolean(document.querySelector('.setup-progress')),
            documentVisibility:document.visibilityState,
          };
        });
        console.log('NOD_STARTUP_CLAY_AB',mode,JSON.stringify(metrics));
        assert.equal(metrics.shellVisible,true,'Nod must finish authenticated shell startup');
        assert.equal(metrics.progressVisible,false,'Nod must not remain in opening-progress screen');
        assert.equal(metrics.clayCanvasCount,0,'HA Ingress must not create costly Clay/WebGL2 canvases');
        assert.ok(metrics.maxLongTaskMs<1500,
          'HA Ingress startup has a severe main-thread stall: '+JSON.stringify(metrics));
      } finally { await trial.close(); }
    }
    // Bypass first-run model/email onboarding only; all MCP calls use the actual API.
    let sessionFailure=0;
    let introSeen=false;
    let failedSessionReads=0;
    let tokenPosts=0;
    const pageErrors=[];
    page.on('pageerror',error=>pageErrors.push(error.message.slice(0,200)));
    let lastSessionStatus;
    let successfulSessionReads=0;
    page.on('request',req=>{
      if(req.method()==='POST'&&new URL(req.url()).pathname===mount+'/api/access')tokenPosts++;
    });
    await page.route('**/api/session',async route=>{
      if(sessionFailure){
        failedSessionReads++;
        await route.fulfill({status:sessionFailure,contentType:'text/plain',body:'Synthetic expired Home Assistant session'});
        return;
      }
      const response=await route.fetch();
      lastSessionStatus=response.status();
      if(response.ok())successfulSessionReads++;
      const session=await response.json();
      if(session.settings){
        session.settings.onboardingCompleted=true;
        introSeen=session.settings.botsIntroSeen===true;
      }
      await route.fulfill({response,json:session});
    });
    // The account PATCH returns a fresh session too. Apply only the same
    // synthetic onboarding flag; botsIntroSeen must come from the server.
    await page.route('**/api/account',async route=>{
      if(route.request().method()!=='PATCH')return route.continue();
      const response=await route.fetch();
      if(!response.ok())return route.fulfill({response});
      const session=await response.json();
      if(session.settings)session.settings.onboardingCompleted=true;
      await route.fulfill({response,json:session});
    });
    await page.addInitScript(prefix=>{
      if(location.pathname===prefix+'/')history.replaceState(null,'',prefix+'/apps');
    },mount);
    const initial=page.waitForResponse(r=>new URL(r.url()).pathname===mount+'/api/session');
    await page.goto(base+mount+'/');
    await initial;
    const sessionReadyAt=await page.evaluate(()=>Math.round(performance.now()));
    // A fresh account gets the upstream bot introduction once state loads.
    if(!introSeen){
      const later=page.getByRole('dialog').getByRole('button',{name:'Maybe later',exact:true});
      await later.waitFor({timeout:30000});
      const saved=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname===mount+'/api/account');
      await later.click();
      assert.ok((await saved).ok(),'persist bot introduction dismissal');
      await later.waitFor({state:'hidden'});
    }
    const open=page.getByRole('button',{name:'Connect MCP',exact:true});
    await open.waitFor({timeout:30000});
    console.log('NOD_STARTUP_INTERACTIVE',JSON.stringify({
      sessionReadyMs:sessionReadyAt,
      actionableButtonMs:await page.evaluate(()=>Math.round(performance.now())),
    }));
    // Simulate Supervisor returning 401 while the HA parent renews Ingress.
    // The real packaged UI must conceal private content and recover automatically
    // without navigating away or asking for the internal server token.
    const reconnect=page.locator('[data-nod-ingress-reconnect="true"]');
    const beforeRecovery=page.url();
    sessionFailure=401;
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await reconnect.waitFor({timeout:10000});
    assert.equal(await open.isVisible(),false);
    await page.waitForFunction(()=>!!document.querySelector('[data-nod-ingress-reconnect="true"]'));
    sessionFailure=0;
    try{
      await open.waitFor({timeout:20000});
    }catch(error){
      const recovery=await page.evaluate(()=>({
        visibility:document.visibilityState,
        reconnecting:!!document.querySelector('[data-nod-ingress-reconnect="true"]'),
        path:location.pathname,
        buttons:[...document.querySelectorAll('button')].filter(b=>b.innerText.includes('Connect MCP')).map(b=>[b.getBoundingClientRect().toJSON(),b.closest('[inert],[aria-hidden=true]')?.tagName]),
        dialogs:document.querySelectorAll('dialog[open],[role=dialog]').length,
      }));
      console.error('NOD_CI_SESSION_RECOVERY',JSON.stringify({
        ...recovery,lastSessionStatus,successfulSessionReads,failedSessionReads,tokenPosts,pageErrors:pageErrors.slice(-5),
      }));
      throw error;
    }
    assert.ok(introSeen,'bot introduction dismissal must survive session recovery');
    assert.equal(page.url(),beforeRecovery);
    assert.equal(tokenPosts,0);
    // A genuine denial must not display authenticated content or send credentials.
    sessionFailure=403;
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await reconnect.waitFor({timeout:10000});
    const deniedReads=failedSessionReads;
    await page.waitForTimeout(1400);
    assert.ok(failedSessionReads>deniedReads,'bounded retry must check the actual session');
    assert.equal(await open.isVisible(),false);
    assert.equal(tokenPosts,0);
    sessionFailure=0;
    await reconnect.getByRole('button',{name:'Try again',exact:true}).click();
    await open.waitFor({timeout:20000});
    assert.equal(page.url(),beforeRecovery);
    assert.equal(tokenPosts,0);
    console.log('NOD_INGRESS_SESSION_RECOVERY_OK');
    async function begin(){
      await open.click();
      const first=page.getByRole('dialog');
      await first.locator('[name="name"]').fill('CI browser MCP');
      await first.locator('[name="endpoint"]').fill(endpoint);
      await first.locator('.select-trigger').click();
      await page.getByRole('option',{name:'Access token',exact:true}).click();
      assert.equal(await first.locator('[name="auth"]').inputValue(),'bearer');
      const created=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===mount+'/api/apps/mcp');
      await first.getByRole('button',{name:'Continue',exact:true}).click();
      assert.equal((await created).status(),200);
      const second=page.getByRole('dialog');
      await second.locator('[name="token"]').waitFor({timeout:20000});
      assert.ok(new URL(page.url()).pathname===mount+'/apps','MCP dialog must retain Ingress prefix');
      assert.ok(new URL(page.url()).searchParams.get('connect'));
      return second;
    }
    const canceled=await begin();
    await canceled.getByRole('button',{name:'Close',exact:true}).click();
    await open.waitFor();
    assert.equal(new URL(page.url()).pathname,mount+'/apps');
    assert.equal(new URL(page.url()).search,'');
    const dialog=await begin();
    await dialog.locator('[name="accountName"]').fill('CI browser account');
    await dialog.locator('[name="token"]').fill(key);
    const completed=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname.startsWith(mount+'/api/apps/discovery/')&&r.url().endsWith('/complete'));
    await dialog.getByRole('button',{name:'Connect account',exact:true}).click();
    assert.equal((await completed).status(),200);
    await dialog.waitFor({state:'hidden',timeout:20000});
    assert.equal(new URL(page.url()).pathname,mount+'/apps');
    assert.equal(new URL(page.url()).search,'');
    const list=await page.evaluate(async prefix=>{
      const response=await fetch(prefix+'/api/apps');
      return {status:response.status,rows:await response.json()};
    },mount);
    assert.equal(list.status,200);
    assert.ok(list.rows.some(row=>row.accountName==='CI browser account'));
    assert.ok(!JSON.stringify(list.rows).includes(key));
    console.log('NOD_MANUAL_MCP_BROWSER_INGRESS_OK');
    // Actual bundled SVGs must be available to Chromium through the mount.
    for(const channel of ['telegram','whatsapp']){
      const path=mount+'/logos/'+channel+'.svg';
      const response=await page.request.get(base+path);
      assert.equal(response.status(),200);
      assert.match(response.headers()['content-type'],/image\/svg\+xml/);
      const loaded=await page.evaluate(async path=>{
        const image=new Image();image.src=path;
        await image.decode();
        return image.naturalWidth>0&&image.naturalHeight>0;
      },path);
      assert.ok(loaded,'channel logo must decode under Ingress: '+channel);
    }
    console.log('NOD_PHONE_OFFER_LOGOS_OK');

    // Exercise actual schedule CRUD through the same mounted UI and backend.
    // Future-only fixture: no model calls, no notification delivery.
    const scheduleTitle='CI Ingress reminder';
    const schedulePath=mount+'/api/schedules';
    const createSchedule=await page.evaluate(async ({path,title})=>{
      const response=await fetch(path,{method:'POST',headers:{'content-type':'application/json','x-nod-ingress-request':'1'},body:JSON.stringify({title,prompt:'Synthetic reminder; do not execute in CI',kind:'once',runAt:new Date(Date.now()+86400000).toISOString(),timeZone:'Europe/Madrid'})});
      return {status:response.status,body:await response.json()};
    },{path:schedulePath,title:scheduleTitle});
    assert.ok(createSchedule.status>=200&&createSchedule.status<300,JSON.stringify(createSchedule));
    const schedules=await page.evaluate(async path=>{
      const r=await fetch(path);return {status:r.status,body:await r.json()};
    },schedulePath);
    assert.equal(schedules.status,200);
    const reminder=schedules.body.find(row=>row.title===scheduleTitle);
    assert.ok(reminder,'scheduled reminder must be persisted');
    assert.equal(reminder.timeZone,'Europe/Madrid');
    try{
      // Schedules are reached through the sidebar.
      // Use the real SPA navigation instead of a direct deep-link HTTP request.
      await page.setViewportSize({width:1280,height:900});
      const scheduled=page.getByRole('navigation',{name:'Chats'}).getByRole('link',{name:'Scheduled',exact:true});
      await scheduled.waitFor({timeout:15000});
      await scheduled.click();
      await page.waitForURL(url=>url.pathname===mount+'/tasks',{timeout:15000});
      await page.getByText(scheduleTitle,{exact:true}).first().waitFor({timeout:30000});
      assert.equal(new URL(page.url()).pathname,mount+'/tasks');
      const history=await page.evaluate(async ({prefix,id})=>{
        const r=await fetch(prefix+'/api/schedule-runs?scheduleId='+encodeURIComponent(id)+'&limit=10');
        return {status:r.status,body:await r.json()};
      },{prefix:mount,id:reminder.id});
      assert.equal(history.status,200);
      const disabled=await page.evaluate(async ({path,id})=>{
        const r=await fetch(path+'/'+id,{method:'PATCH',headers:{'content-type':'application/json','x-nod-ingress-request':'1'},body:JSON.stringify({enabled:false})});
        return r.status;
      },{path:schedulePath,id:reminder.id});
      assert.ok(disabled>=200&&disabled<300);
      const list=await page.evaluate(async path=>(await fetch(path)).json(),schedulePath);
      assert.equal(list.find(row=>row.id===reminder.id).enabled,false);
    }catch(error){
      console.error('Schedule UI regression failed at',page.url(),error);
      throw error;
    }finally{
      // Use the fixed relay URL even if navigation left the app. Preserve the
      // original assertion in the log if cleanup also fails.
      // Nod's DELETE route has no JSON body. Supplying a JSON content type
      // with an empty body causes Fastify to reject the request.
      const removed=await page.request.delete(base+schedulePath+'/'+reminder.id,{
        headers:{'x-nod-ingress-request':'1'}
      });
      assert.ok(removed.ok(),'reminder cleanup HTTP '+removed.status()+': '+await removed.text());
      const remaining=await page.request.get(base+schedulePath);
      assert.equal(remaining.status(),200);
      assert.ok(!(await remaining.json()).some(row=>row.id===reminder.id),'deleted reminder must disappear');
    }
    console.log('NOD_SCHEDULE_BROWSER_INGRESS_OK');
    const { checkArtifacts } = await import('./check-artifacts-browser.mjs');
    await checkArtifacts(page, base, mount, printDirectory);
  }finally{
    try{await browser?.close();}
    finally{await rm(profile,{recursive:true,force:true});}
  }
}
