import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => readFileSync(resolve(root,p),'utf8');
const manifest = JSON.parse(read('nod-upstream.json'));
if (manifest.repository !== 'n8n-io/nod' ||
    !/^nod-v\d+\.\d+\.\d+$/.test(manifest.tag) ||
    !/^[0-9a-f]{40}$/.test(manifest.revision)) throw Error('Invalid upstream manifest');
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--write')) throw Error('Usage: node scripts/check-nod-upstream.mjs [--write]');
const direct = /^(RUN git init && git remote add origin https:\/\/github\.com\/n8n-io\/nod\.git && git fetch --depth=1 origin )([0-9a-f]{40})( && git checkout --detach FETCH_HEAD && test "\$\(git rev-parse HEAD\)" = )([0-9a-f]{40})$/gm;
const browser = /^(ARG NOD_UPSTREAM_REV=)([0-9a-f]{40})$/gm;
const changes = [];
for (const [path,pattern] of [
  ['nod_native_preflight/Dockerfile',direct],
  ['nod_workspace_preflight/Dockerfile',direct],
  ['nod_browser_preflight/Dockerfile',browser]
]) {
  const before=read(path);
  const hits=[...before.matchAll(pattern)];
  if(hits.length!==1) throw Error('Unexpected upstream anchor: '+path);
  const after=before.replace(pattern,line=>line.replace(/\b[0-9a-f]{40}\b/g,manifest.revision));
  if(before!==after) changes.push([path,after]);
}
if(changes.length && !args.length) throw Error('Upstream pins disagree: '+changes.map(([p])=>p).join(', '));
for(const [path,content] of changes) writeFileSync(resolve(root,path),content);
console.log('NOD_UPSTREAM_OK',manifest.tag,manifest.revision);
