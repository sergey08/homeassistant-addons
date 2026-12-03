// Root-only startup configuration. Output contains only the peer address.
import {readFileSync,lstatSync,chmodSync,chownSync,mkdirSync,writeFileSync,renameSync,openSync,closeSync,fsyncSync,mkdtempSync,rmSync} from 'node:fs';
import {pairingOptions} from './pairing-options.mjs';
import {resolveServerPeer} from './resolve-server-peer.mjs';
import {parsePsk} from './transport.mjs';
const file='/data/options.json';
try{
  const legacyOptions = pairingOptions('/data/nonexistent-nod-managed', file, '/data/nonexistent-nod-legacy');
  if (Object.keys(legacyOptions).length) {
    const tempDir = mkdtempSync('/data/.nod-pairing-');
    try {
      const temp = tempDir + '/state.json';
      const descriptor = openSync(temp, 'wx', 0o600);
      try {
        writeFileSync(descriptor, JSON.stringify(legacyOptions));
        fsyncSync(descriptor);
      } finally {
        closeSync(descriptor);
      }
      renameSync(temp, '/data/nod-pairing-legacy.json');
    } finally {
      rmSync(tempDir, {recursive:true, force:true});
    }
  }
  const options = pairingOptions('/data/nod-pairing-managed.json', file, '/data/nod-pairing-legacy.json');
  if(options.remote_enabled!==true){
    if(options.remote_enabled!==undefined&&options.remote_enabled!==false)throw Error();
    process.exit(0);
  }
  parsePsk(options.remote_key);
  if(options.command_enabled!==undefined&&typeof options.command_enabled!=='boolean')throw Error();
  const host=options.server_host;
  const peer=await resolveServerPeer(host);
  const dir='/run/nod-workspace-gateway';
  mkdirSync(dir,{mode:0o711});
  chmodSync(dir,0o711);
  const destination=dir+'/settings.json';
  writeFileSync(destination,JSON.stringify({psk:options.remote_key,commandsEnabled:options.command_enabled===true}),{mode:0o600,flag:'wx'});
  chownSync(destination,1001,1000);
  chmodSync(destination,0o400);
  console.log(peer+' '+(options.command_enabled===true?'commands':'probe'));
}catch{
  console.error('FAIL: invalid or unavailable workspace peer configuration');
  process.exitCode=1;
}
