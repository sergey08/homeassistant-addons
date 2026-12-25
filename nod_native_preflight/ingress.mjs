import http from 'node:http';
import { readFileSync } from 'node:fs';

import { pipeline } from 'node:stream';

// The UI bundle is served by Nod on loopback. Only generated Vite assets
// qualify here. Session, uploads and API routes use separate handlers.
function isBundleAsset(path) {
  // Vite emits a URL module and a module worker for the PDF.js viewer.
  if (/^\/assets\/pdf\.worker\.min-[A-Za-z0-9_-]{8}\.m?js$/.test(path)) return true;
  return /^\/assets\/[A-Za-z0-9_-]+\.(?:m?js|css|woff2?|png|svg)(?:\?v=[A-Za-z0-9_-]+)?$/.test(path);
}

// Cache only content-addressed, public build output in this browser profile.
// HTML and all session, account and artifact reads must reach HA every time.
function panelCacheControl(path) {
  return isBundleAsset(path) && /-[A-Za-z0-9_-]{8}\.(?:m?js|css|woff2?|png|svg)$/.test(path)
    ? 'private, max-age=86400, immutable'
    : 'private, no-store';
}

function isBundledLogo(path) {
  return /^\/logos\/(?:(?:models|sign-in)\/)?[A-Za-z0-9_-]+\.svg$/.test(path);
}
function isAppIcon(path) {
  return /^\/api\/apps\/(?:catalog\/)?[A-Za-z0-9_-]{1,128}\/icon$/.test(path);
}

// Keep binary reads separate from JSON library operations.
const artifactIdPath = /^\/api\/artifacts\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

function serveArtifact(req, res, port = 4310) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, {Allow: 'GET, HEAD'}).end();
    return;
  }
  const headers = {Host: upstreamHost, Cookie: backendCookie, 'Accept-Encoding': 'identity'};
  if (req.headers['x-nod-account']) headers['X-Nod-Account'] = req.headers['x-nod-account'];
  if (req.headers.range) {
    if (!/^bytes=(?:\d{1,16}-\d{0,16}|-\d{1,16})$/.test(req.headers.range)) {
      res.writeHead(416).end();
      return;
    }
    headers.Range = req.headers.range;
  }
  const upstream = http.request({
    hostname: '127.0.0.1', port, path: req.url, method: req.method, headers,
  }, reply => {
    const status = reply.statusCode;
    const type = (reply.headers['content-type'] || '').split(';')[0].trim();
    const responseHeaders = {
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox; frame-ancestors 'none'",
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Referrer-Policy': 'no-referrer',
    };
    if (status === 416) {
      if (reply.headers['content-range']) responseHeaders['Content-Range'] = reply.headers['content-range'];
      reply.resume();
      res.writeHead(416, responseHeaders).end();
      return;
    }
    if ([400,401,403,404,409].includes(status) && type === 'application/json') {
      res.writeHead(status, {...responseHeaders, 'Content-Type':'application/json'});
      pipeline(reply, res, () => {});
      return;
    }
    // Only successful file responses with Nod's attachment disposition.
    // Preserve safe inline previews, but force everything else to download.
    const disposition = reply.headers['content-disposition'];
    const filename = typeof disposition === 'string' &&
      /^(?:inline|attachment); (filename\*=UTF-8''[^\r\n;]+)$/.exec(disposition);
    if (![200,206].includes(status) || !type || !filename) {
      reply.resume();
      res.writeHead(502, responseHeaders).end();
      return;
    }
    const inline = /^(image\/(png|jpeg|webp|gif|avif|bmp|svg\+xml)|audio\/(mpeg|wav|x-wav|webm|ogg|mp4|aac|flac)|video\/(mp4|webm|ogg)|application\/pdf)$/.test(type);
    responseHeaders['Content-Type'] = type;
    responseHeaders['Content-Disposition'] = (inline && disposition.startsWith('inline;') ? 'inline' : 'attachment') + '; ' + filename[1];
    for (const [key, name] of [['content-length','Content-Length'],['content-range','Content-Range'],['accept-ranges','Accept-Ranges']]) {
      if (reply.headers[key]) responseHeaders[name] = reply.headers[key];
    }
    res.writeHead(status, responseHeaders);
    pipeline(reply, res, () => {});
  });
  res.once('close', () => upstream.destroy());
  upstream.setTimeout(30000, () => upstream.destroy(new Error('Artifact timeout')));
  upstream.on('error', () => {
    if (!res.headersSent && !res.destroyed) res.writeHead(502).end();
    else if (!res.destroyed) res.destroy();
  });
  upstream.end();
}

// Hosted connector consent uses an expiring capability and a separate bridge key.
// Only the authenticated Supervisor admin panel can reach it through Ingress.
function isConnectorBridge(path) {
  return /^\/api\/apps\/connect\/[A-Za-z0-9_-]{43}$/.test(path);
}
function connectorHttpsOrigin(value) {
  if (typeof value !== 'string' || value.length > 512) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.origin === value && !url.username && !url.password ? url.origin : null;
  } catch { return null; }
}
async function serveConnectorBridge(req, res, port = 4310) {
  const write = req.method === 'POST';
  if (!write && req.method !== 'GET') {
    res.writeHead(405, {Allow:'GET, POST'}).end();
    return;
  }
  const headers = {Host:upstreamHost, Cookie:backendCookie, 'Accept-Encoding':'identity'};
  let body;
  if (write) {
    // Origin and Fetch Metadata are browser-controlled; do not trust a caller's
    // custom forwarded origin. The upstream capability and bridge key still apply.
    const origin = connectorHttpsOrigin(req.headers.origin);
    if (!origin || req.headers['sec-fetch-site'] !== 'same-origin' ||
        !/^[A-Za-z0-9_-]{43}$/.test(req.headers['x-nod-bridge'] || '') ||
        req.headers['content-type']?.split(';')[0] !== 'application/json' ||
        (req.headers['content-length'] !== undefined &&
          (!/^\d{1,4}$/.test(req.headers['content-length']) || Number(req.headers['content-length']) > 4096))) {
      res.writeHead(403, {'Content-Type':'application/json'}).end(JSON.stringify({error:'Open Home Assistant using trusted HTTPS and start the sign-in again.'}));
      return;
    }
    const chunks=[];
    let size=0;
    try {
      for await (const chunk of req) {
        size+=chunk.length;
        if(size>4096){res.writeHead(413).end();return;}
        chunks.push(chunk);
      }
    } catch { if(!res.destroyed)res.writeHead(400).end();return; }
    body=Buffer.concat(chunks,size);
    Object.assign(headers, {
      Origin:upstreamOrigin, 'Sec-Fetch-Site':'same-origin',
      'X-Nod-Bridge':req.headers['x-nod-bridge'],
      'X-Nod-HA-Bridge-Origin':origin,
      'Content-Type':'application/json', 'Content-Length':body.length,
    });
  }
  const upstream = http.request({
    hostname:'127.0.0.1', port, path:req.url, method:req.method, headers,
  }, reply => {
    const type = (reply.headers['content-type'] || '').split(';')[0].trim();
    const status = reply.statusCode;
    const csp = reply.headers['content-security-policy'];
    const html = !write && status === 200 && type === 'text/html' &&
      typeof csp === 'string' && csp.includes("default-src 'none'") &&
      csp.includes("frame-ancestors 'none'") && /script-src 'nonce-[A-Za-z0-9+/=]+'/.test(csp);
    const json = type === 'application/json' && [200,400,401,403,404,409,413,429,503].includes(status);
    if (!html && !json) {
      reply.resume();
      res.writeHead(502).end();
      return;
    }
    res.writeHead(status, {
      'Content-Type':reply.headers['content-type'],
      'Cache-Control':'private, no-store', 'Referrer-Policy':'no-referrer',
      'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':html ? csp : "default-src 'none'; frame-ancestors 'none'",
    });
    pipeline(reply,res,()=>{});
  });
  res.once('close',()=>upstream.destroy());
  upstream.setTimeout(30000,()=>upstream.destroy(new Error('Connector bridge timeout')));
  upstream.on('error',()=>{
    if(!res.headersSent&&!res.destroyed)res.writeHead(502).end();
    else if(!res.destroyed)res.destroy();
  });
  upstream.end(body);
}

// Only two exact routes accept multipart. Upstream validates the audio schema,
// thread, MIME and 25 MiB file/8 MiB metadata limits, or the 90 MiB attachment
// limit. The envelope includes bounded overhead and supports chunked ingress.
// Reserve worst-case body size before reading; prevent unbounded concurrency.
const multipartLimits = new Map([
  ['/api/messages/audio', 34 * 1024 * 1024],
  ['/api/uploads', 91 * 1024 * 1024],
]);
let reservedMultipartBytes = 0;
let activeMultipartUploads = 0;
const maxMultipartBytes = 128 * 1024 * 1024;
async function serveMultipart(req, res, port = 4310) {
  const bodyLimit = multipartLimits.get(req.url);
  if (req.method !== 'POST') {
    res.writeHead(405, {Allow:'POST'}).end();
    return;
  }
  const type = req.headers['content-type'];
  const length = req.headers['content-length'];
  if (req.headers['x-nod-ingress-request'] !== '1' ||
      typeof type !== 'string' ||
      !/^multipart\/form-data;\s*boundary=(?:[A-Za-z0-9'()+_,.\/:=?-]{1,70}|"[A-Za-z0-9'()+_,.\/:=?-]{1,70}")$/i.test(type)) {
    res.writeHead(403).end();
    return;
  }
  if (length !== undefined && (!/^\d{1,10}$/.test(length) || Number(length) > bodyLimit)) {
    res.writeHead(413, {'Connection':'close'}).end();
    return;
  }
  if (activeMultipartUploads >= 2 || reservedMultipartBytes + bodyLimit > maxMultipartBytes) {
    res.writeHead(429, {'Connection':'close','Content-Type':'application/json'}).end(JSON.stringify({error:'Too many uploads. Try again.'}));
    return;
  }
  activeMultipartUploads++;
  reservedMultipartBytes += bodyLimit;
  let released = false;
  const release = () => {
    if (!released) { released = true; activeMultipartUploads--; reservedMultipartBytes -= bodyLimit; }
  };
  res.once('finish',release);
  res.once('close',release);
  // Collect only bounded input before dispatch, so an oversized/truncated upload
  // cannot cause a partial message submission. Never persist or log audio here.
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of req.iterator({destroyOnReturn:false})) {
      size += chunk.length;
      if (size > bodyLimit) {
        res.writeHead(413, {'Connection':'close'}).end();
        return;
      }
      chunks.push(chunk);
    }
  } catch {
    if (!res.destroyed) res.writeHead(400).end();
    return;
  }
  if (res.destroyed) return;
  if (!size || (length !== undefined && size !== Number(length))) {
    res.writeHead(400).end();
    return;
  }
  const headers = {Host:upstreamHost, Cookie:backendCookie, 'Content-Type':type, 'Content-Length':size};
  if (req.headers['x-nod-account']) headers['X-Nod-Account'] = req.headers['x-nod-account'];
  const upstream = http.request({
    hostname:'127.0.0.1', port, path:req.url, method:'POST', headers,
  }, reply => {
    if (reply.headers['content-type']?.split(';')[0] !== 'application/json') {
      reply.resume();
      res.writeHead(502).end();
      return;
    }
    res.writeHead(reply.statusCode, {'Content-Type':'application/json','Cache-Control':'no-store'});
    pipeline(reply,res,()=>{});
  });
  res.once('close',()=>upstream.destroy());
  upstream.setTimeout(125000,()=>upstream.destroy(new Error('Upload request timeout')));
  upstream.on('error',()=>{
    if(!res.headersSent&&!res.destroyed)res.writeHead(502).end();
    else if(!res.destroyed)res.destroy();
  });
  // The bounded chunks are written only after the complete body has arrived.
  for (const chunk of chunks) upstream.write(chunk);
  upstream.end();
}

const uiPages = new Set(['/', '/artifacts', '/apps', '/channels', '/tasks', '/settings/skills']);
function isUiPage(path) {
  return uiPages.has(path) || /^\/bot\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(path);
}
// Public build assets referenced by the patched UI through panelPath. The
// avatar fallback (/nod-character.png), onboarding logo and favicon are PNGs
// at the dist root; without them here the proxy 404s the Ingress request.
const uiFiles = new Set(['/theme-init.js', '/favicon.svg', '/favicon.ico', '/apple-touch-icon.png',
  '/nod-character.png', '/nod-logo.png', '/favicon.png']);
function isPanelRead(path) {
  return isUiPage(path) || uiFiles.has(path) || isBundleAsset(path) || isBundledLogo(path) || isAppIcon(path) || path === '/api/session';
}

function servePanelRead(req, res, port = 4310) {
  if (!isPanelRead(req.url) || !['HEAD', 'GET'].includes(req.method)) {
    res.writeHead(404).end();
    return;
  }
  const page = isUiPage(req.url);
  const upstream = http.request({
    hostname: '127.0.0.1', port, path: page ? '/' : req.url, method: req.method,
    headers: { Host: upstreamHost, 'Accept-Encoding': 'identity',
      ...((req.url === '/api/session' || isAppIcon(req.url)) ? { Cookie: backendCookie } : {}),
    },
  }, reply => {
    const type = (reply.headers['content-type'] || '').split(';')[0].trim();
    const session = req.url === '/api/session';
    const logo = isBundledLogo(req.url);
    const icon = isAppIcon(req.url);
    const validType = page ? type === 'text/html' :
      session ? type === 'application/json' : logo ? type === 'image/svg+xml' :
      icon ? ['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/x-icon', 'image/vnd.microsoft.icon'].includes(type) :
      type && type !== 'text/html';
    if (!validType || !(reply.statusCode === 200 || (session && reply.statusCode === 401))) {
      reply.resume();
      res.writeHead(reply.statusCode === 404 ? 404 : 502).end();
      return;
    }
    res.writeHead(reply.statusCode, {
      'Content-Type': reply.headers['content-type'],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': panelCacheControl(req.url),
      ...((logo || icon) ? { 'Content-Security-Policy': "default-src 'none'; sandbox; frame-ancestors 'none'", 'Cross-Origin-Resource-Policy': 'same-origin' } : {}),
    });
    pipeline(reply, res, () => {});
  });
  res.once('close', () => upstream.destroy());
  upstream.setTimeout(15000, () => upstream.destroy(new Error('Asset timeout')));
  upstream.on('error', () => {
    if (!res.headersSent && !res.destroyed) res.writeHead(502).end();
  });
  upstream.end();
}


function supervisorAdmin(req) {
  const groups = req.headers['x-remote-user-groups'];
  return Boolean(req.headers['x-remote-user-id']) && typeof groups === 'string' &&
    groups.split(',').includes('system-admin');
}

const chatReads = new Set(['/api/state', '/api/events', '/api/messages', '/api/preferences',
  '/api/apps', '/api/trust', '/api/onboarding/introduction', '/api/models',
  // Read-only settings views; sensitive detail and mutation routes remain denied.
  '/api/schedules', '/api/tasks', '/api/schedule-runs', '/api/apps/catalog',
  '/api/channels', '/api/channel-settings', '/api/usage/work', '/api/trust/entries', '/api/vault/activity', '/api/vault', '/api/vault/sessions']);
const chatWrites = new Set(['/api/messages', '/api/account/welcome', '/api/onboarding/profile',
  '/api/onboarding/updates-email', '/api/onboarding/suggestions', '/api/account/model-setup', '/api/account/prepare']);

const browserHandoffStream = '/api/browser-handoff/stream';
const browserHandoffWrites = new Set([
  '/api/browser-handoff', '/api/browser-handoff/frame-ack', '/api/browser-handoff/navigate',
  '/api/browser-handoff/done', '/api/browser-handoff/save-login',
]);

// Explicit method/path pairs for the pinned upstream UI. Never proxy webhooks.
// Vault reveal operations retain upstream authorization and require the Ingress write marker.
const settingsRoutes = [
  ['GET', /^\/api\/memory\/added-skills\/local$/],
  ['POST', /^\/api\/memory\/added-skills(?:\/preview)?$/],
  ['POST', /^\/api\/bots$/],
  ['PATCH', /^\/api\/bots\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/],
  ['DELETE', /^\/api\/bots\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/],
  ['GET', /^\/api\/bots\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/messages$/],
  ['GET', /^\/api\/memory\/skills\/[a-z0-9]+(?:-[a-z0-9]+)*\/history$/],
  ['POST', /^\/api\/memory\/skills\/[a-z0-9]+(?:-[a-z0-9]+)*\/restore$/],
  ['POST', /^\/api\/memory\/skills$/],
  ['POST', /^\/api\/memory\/skill-archive\/restore$/],
  ['POST', /^\/api\/memory\/skill-archive\/forget$/],
  ['DELETE', /^\/api\/memory\/added-skills\/[a-z0-9]+(?:-[a-z0-9]+)*$/],
  ['POST', /^\/api\/memory\/added-skills\/[a-z0-9]+(?:-[a-z0-9]+)*\/confirm$/],
  // Phone delivery offer: only the upstream choice endpoint, not arbitrary channel APIs.
  ['POST', /^\/api\/phone-offer$/],
  // Feedback preview is local. External delivery remains an explicit upstream
  // user action with the existing JSON, owner and administrator checks.
  ['GET', /^\/api\/feedback\/context$/],
  ['POST', /^\/api\/feedback(?:\/report)?$/],
  ['GET', /^\/api\/feedback\/(?:drafts\/)?[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/],
  ['POST', /^\/api\/feedback\/drafts\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/send$/],
  ['POST', /^\/api\/feedback\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/retry$/],
  // Stop the current owner's foreground turn using the original cancellation handler.
  ['POST', /^\/api\/thread\/stop$/],
  // Only JSON renewal of already uploaded, owner-scoped artifacts.
  ['POST', /^\/api\/uploads\/renew$/],
  // Interactive answer cards: upstream validates UUID, owner, thread and state.
  ['POST', /^\/api\/interactions\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/(?:select|dismiss)$/],
  ['POST', /^\/api\/messages\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/dismiss$/],
  // Manual MCP proposal; credentials are collected by the existing private setup flow.
  ['POST', /^\/api\/apps\/mcp$/],
  // Private discovery setup: UUID only; no public OAuth callback or arbitrary routes.
  ['GET', /^\/api\/apps\/discovery\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/],
  ['POST', /^\/api\/apps\/discovery\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/(?:complete|authorize)$/],
  ['POST', /^\/api\/apps\/setup-(?:status|cancel|complete)$/],
  ['GET', /^\/api\/artifacts$/],
  ['GET', /^\/api\/artifacts\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/(?:metadata|versions)$/],
  ['DELETE', artifactIdPath],
  // Headless server exposes desktop capability status only, not desktop control.
  // The Computer use tab also loads personal Chrome status; without it the
  // proxy 404d and the tab showed an error under the desktop hint (1.8.0).
  ['GET', /^\/api\/computer-use$/],
  ['GET', /^\/api\/chrome-browser$/],
  // Spending history CSV export from Usage.
  ['GET', /^\/api\/trust\/export$/],
  // Upstream validates the exact failed turn and active thread; never clear history.
  ['POST', /^\/api\/conversation\/restart-context$/],
  // Conversation search and focus: upstream checks owner, active thread and visibility.
  ['GET', /^\/api\/messages\/search$/],
  ['GET', /^\/api\/messages\/around\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/],
  // Final onboarding save and account preferences (upstream strict schema).
  ['PATCH', /^\/api\/account$/],
  // Model sign-in uses explicit authenticated API routes; never proxy the public callback.
  ['POST', /^\/api\/models\/oauth(?:\/complete)?$/],
  ['GET', /^\/api\/models\/oauth\/status\/[A-Za-z0-9_-]{32,128}$/],
  ['DELETE', /^\/api\/models\/oauth\/[A-Za-z0-9_-]{32,128}$/],
  ['PUT', /^\/api\/models\/selection$/],
  // Pinned upstream model connection management, never forward arbitrary model paths.
  ['POST', /^\/api\/models\/(?:endpoints|keys)$/],
  ['GET', /^\/api\/models\/azure$/],
  ['PUT', /^\/api\/models\/(?:backups|routes)$/],
  ['POST', /^\/api\/models\/connections\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/refresh$/],
  ['DELETE', /^\/api\/models\/connections\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/],
  // Memory and voice settings. Upstream validates bodies, ownership and note names.
  ['GET', /^\/api\/(?:memory|speech)$/],
  ['PATCH', /^\/api\/(?:memory|preferences)$/],
  ['POST', /^\/api\/memory\/(?:notes|import|archive\/(?:restore|forget))$/],
  ['PATCH', /^\/api\/memory\/notes\/(?:about|preferences|people|routines|lessons)\/[a-z0-9]+(?:-[a-z0-9]+)*$/],
  ['DELETE', /^\/api\/memory\/notes\/(?:about|preferences|people|routines|lessons)\/[a-z0-9]+(?:-[a-z0-9]+)*$/],
  ['POST', /^\/api\/memory\/notes\/(?:about|preferences|people|routines|lessons)\/[a-z0-9]+(?:-[a-z0-9]+)*\/archive$/],
  ['PATCH', /^\/api\/memory\/skills\/[a-z0-9]+(?:-[a-z0-9]+)*$/],
  ['DELETE', /^\/api\/memory\/skills\/[a-z0-9]+(?:-[a-z0-9]+)*$/],
  ['GET', /^\/api\/memory\/export$/],
  ['POST', /^\/api\/speech\/(?:prepare|voices\/refresh|preview)$/],
  ['POST', /^\/api\/vault(?:\/import)?$/],
  ['PATCH', /^\/api\/vault\/[0-9a-fA-F-]{36}$/],
  ['DELETE', /^\/api\/vault\/[0-9a-fA-F-]{36}$/],
  ['POST', /^\/api\/vault\/[0-9a-fA-F-]{36}\/(?:details|password|card-number)$/],
  ['DELETE', /^\/api\/vault\/sessions\/[A-Za-z0-9_-]+$/],
  ['PUT', /^\/api\/channel-settings\/(?:telegram|whatsapp)$/],
  ['DELETE', /^\/api\/channel-settings\/(?:telegram|whatsapp)$/],
  ['POST', /^\/api\/channel-settings\/(?:telegram|whatsapp)\/reconnect$/],
  // WhatsApp link dialog: QR status poll, restart and cancel. Without these
  // the proxy 404s the poll and the QR never loads (1.7.0). Upstream checks
  // the saved channel, pairing UUID and managed state on every call.
  ['GET', /^\/api\/channel-settings\/whatsapp\/pairing$/],
  ['POST', /^\/api\/channel-settings\/whatsapp\/pairing$/],
  ['DELETE', /^\/api\/channel-settings\/whatsapp\/pairing$/],
  // Pair-your-phone links for an already connected channel.
  ['POST', /^\/api\/channel-settings\/telegram\/pairing$/],
  ['POST', /^\/api\/channel-settings\/whatsapp\/phone$/],
  ['GET', /^\/api\/tasks\/[^/]+(?:\/(?:commands|schedule-draft))?$/],
  ['POST', /^\/api\/schedules$/],
  ['POST', /^\/api\/schedules\/[^/]+\/(?:run|preview)$/],
  ['POST', /^\/api\/schedules\/[^/]+\/runs\/[^/]+\/stop$/],
  ['PATCH', /^\/api\/(?:schedules|tasks)\/[^/]+$/],
  ['PUT', /^\/api\/(?:schedules|tasks)\/[^/]+\/model$/],
  ['DELETE', /^\/api\/schedules\/[^/]+$/],
  ['POST', /^\/api\/tasks\/[^/]+\/stop$/],
  ['POST', /^\/api\/apps\/[^/]+\/connect$/],
  ['POST', /^\/api\/apps\/[^/]+\/accounts\/[^/]+\/disconnect$/],
  ['PATCH', /^\/api\/apps\/mcp\/[^/]+$/],
  ['PUT', /^\/api\/trust\/limit$/],
  ['GET', /^\/api\/trust\/entries\/[^/]+\/steps$/],
];
function settingsAllowed(method, path) {
  if (method === 'GET' && path === browserHandoffStream) return true;
  if (method === 'POST' && browserHandoffWrites.has(path)) return true;
  return !/%(?:2f|5c|2e|25)/i.test(path) && settingsRoutes.some(([verb, pattern]) => verb === method && pattern.test(path));
}

async function serveChat(req, res, port = 4310) {
  const path = req.url.split('?')[0];
  const events = path === '/api/events';
  const handoffStream = req.method === 'GET' && path === browserHandoffStream;
  const handoff = handoffStream || (req.method === 'POST' && browserHandoffWrites.has(path));
  const write = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  if (!((req.method === 'GET' && chatReads.has(path)) || (req.method === 'POST' && chatWrites.has(path)) || settingsAllowed(req.method, path))) {
    res.writeHead(405).end();
    return;
  }
  // Private handoff frames and input stay in the authenticated HA browser context.
  if (handoff && (req.headers['x-nod-ingress-request'] !== '1' ||
      req.headers['sec-fetch-site'] !== 'same-origin' ||
      (write && !connectorHttpsOrigin(req.headers.origin)))) {
    res.writeHead(403, {'Content-Type': 'application/json'}).end(
      JSON.stringify({error: 'Open Nod through Home Assistant over HTTPS to use the browser handoff.'}));
    return;
  }
  // ingress_stream can frame bodyless actions as chunked. Validate EOF before
  // forwarding. This covers every allowlisted write the UI sends without a
  // body (channel Reconnect/Disconnect, model refresh, artifact delete);
  // exempting only some of them 403d Reconnect on the Channels screen.
  const artifactDelete = req.method === 'DELETE' && artifactIdPath.test(path);
  const bodylessWrite = write && !req.headers['content-type'];
  if (write && (req.headers['x-nod-ingress-request'] !== '1' ||
      (artifactDelete && !bodylessWrite) ||
      (req.headers['content-type'] && req.headers['content-type'].split(';')[0] !== 'application/json') ||
      (!req.headers['content-type'] && (Number(req.headers['content-length'] || 0) > 0 || (!bodylessWrite && req.headers['transfer-encoding']))))) {
    res.writeHead(403).end();
    return;
  }
  if (bodylessWrite) {
    // Reject any data, including an unexpected JSON body; do not forward partial data.
    // The global request deadline still applies. No buffering is required.
    const empty = await new Promise(resolve => {
      let timer;
      const finish = result => {
        clearTimeout(timer);
        req.off('data', onData);
        req.off('end', onEnd);
        req.off('error', onError);
        req.off('aborted', onError);
        resolve(result);
      };
      const onData = chunk => { if (chunk.length) { req.pause(); finish(false); } };
      const onEnd = () => finish(true);
      const onError = () => finish(false);
      if (req.readableEnded) { resolve(true); return; }
      if (req.destroyed) { resolve(false); return; }
      timer = setTimeout(() => { req.pause(); finish(false); }, 5000);
      req.on('end', onEnd);
      req.on('error', onError);
      req.on('aborted', onError);
      req.on('data', onData);
    });
    if (!empty) {
      if (!res.destroyed) res.writeHead(403, {'Connection':'close'}).end();
      return;
    }
  }
  const headers = { Host: upstreamHost, Cookie: backendCookie };
  if (write && req.headers['content-type']) headers['Content-Type'] = 'application/json';
  if (bodylessWrite) headers['Content-Length'] = '0';
  else if (write && req.headers['content-length']) {
    headers['Content-Length'] = req.headers['content-length'];
  } else if (write && req.headers['content-type']) {
    // Node does not chunk DELETE bodies by default; without explicit framing
    // upstream sees a bodyless request and the WhatsApp cancel body is lost.
    headers['Transfer-Encoding'] = 'chunked';
  }
  if (req.headers['x-nod-account']) headers['X-Nod-Account'] = req.headers['x-nod-account'];
  const upstream = http.request({ hostname: '127.0.0.1', port, path: req.url,
    method: req.method, headers }, reply => {
    const type = reply.headers['content-type']?.split(';')[0];
    // Only the active browser handoff can stream opaque frame bytes.
    const frames = handoffStream && reply.statusCode === 200 && type === 'application/octet-stream';
    const speechPreview = req.method === 'POST' && path === '/api/speech/preview' &&
      reply.statusCode === 200 && ['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/ogg','audio/webm','audio/mp4','audio/aac','audio/flac'].includes(type);
    const memoryExport = req.method === 'GET' && path === '/api/memory/export' &&
      reply.statusCode === 200 && type === 'text/markdown';
    const trustExport = req.method === 'GET' && path === '/api/trust/export' &&
      reply.statusCode === 200 && type === 'text/csv';
    if (!(type === 'application/json' || (events && type === 'text/event-stream') || frames || speechPreview || memoryExport || trustExport || reply.statusCode === 204)) {
      reply.resume();
      res.writeHead(502).end();
      return;
    }
    res.writeHead(reply.statusCode, { 'Content-Type': type || 'application/json',
      'Cache-Control': frames || events ? 'no-store, no-transform' : 'no-store',
      'X-Accel-Buffering': 'no',
      ...(memoryExport ? {'Content-Disposition':'attachment; filename="nod-memory.md"'} : {}),
      ...(trustExport ? {'Content-Disposition': /^attachment; filename="nod-activity-\d{4}-\d{2}-\d{2}\.csv"$/.test(reply.headers['content-disposition'] || '') ? reply.headers['content-disposition'] : 'attachment; filename="nod-activity.csv"'} : {}) });
    res.flushHeaders();
    pipeline(reply, res, () => {});
  });
  res.once('close', () => upstream.destroy());
  upstream.on('error', () => { if (!res.headersSent && !res.destroyed) res.writeHead(502).end(); });
  req.on('error', () => upstream.destroy());
  if (write && !bodylessWrite) req.pipe(upstream);
  else upstream.end();
}

const key = readFileSync(0, 'utf8').trimEnd();
if (!/^[A-Za-z0-9_-]{43,}$/.test(key)) throw Error('Missing internal Nod credential');
const backendCookie = 'nod-access-4310=' + key;
const upstreamOrigin = new URL(process.env.NOD_UPSTREAM_ORIGIN || 'http://localhost:4310').origin;
const upstreamHost = new URL(upstreamOrigin).host;
const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
  if (req.socket.remoteAddress !== '172.30.32.2') {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (!supervisorAdmin(req)) {
    res.writeHead(403).end('Home Assistant administrator session required');
    return;
  }
  if (multipartLimits.has(req.url)) {
    void serveMultipart(req,res).catch(()=>{if(!res.headersSent&&!res.destroyed)res.writeHead(502).end();else if(!res.destroyed)res.destroy();});
    return;
  }
  if (isConnectorBridge(req.url)) {
    void serveConnectorBridge(req,res).catch(()=>{if(!res.headersSent&&!res.destroyed)res.writeHead(502).end();else if(!res.destroyed)res.destroy();});
    return;
  }
  if (req.method !== 'DELETE' && artifactIdPath.test(req.url)) {
    serveArtifact(req, res);
    return;
  }
  if ((chatReads.has(req.url.split('?')[0]) || chatWrites.has(req.url.split('?')[0]) || settingsAllowed(req.method, req.url.split('?')[0]))) {
    void serveChat(req, res).catch(() => { if (!res.headersSent && !res.destroyed) res.writeHead(502).end(); else if (!res.destroyed) res.destroy(); });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {Allow: 'GET, HEAD'}).end();
    return;
  }
  // Vite resolves relative bundle URLs against the nested page on hard reload.
  const nested = req.url.replace(/^\/(?:settings|bot)\//, '/');
  if (uiFiles.has(nested) || isBundleAsset(nested)) req.url = nested;
  if (isPanelRead(req.url)) {
    if (isUiPage(req.url)) {
      // Allow only the fixed upstream print script in the sandboxed PDF preview.
      res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' 'sha256-/3mccPpr3ECzJVq0LVFc97jGg/WaogTIZFifsLO/5ME='; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self'; connect-src 'self' data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
    }
    servePanelRead(req, res);
    return;
  }
  res.writeHead(404).end();
});
server.headersTimeout = 5000;
server.requestTimeout = 10000;
server.maxHeadersCount = 32;
server.listen(8099, '0.0.0.0', () => console.log('NOD_NATIVE_INGRESS_LISTENING'));
