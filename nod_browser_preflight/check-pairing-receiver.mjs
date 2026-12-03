import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { receivePairings } from './pairing-receiver.mjs';

const directory = mkdtempSync(join(tmpdir(), 'nod-worker-pairing-'));
try {
  for (const role of ['browser', 'workspace']) {
    const file = join(directory, role);
    const id = 'a'.repeat(32);
    const options = {remote_enabled:true, remote_key:'b'.repeat(64), server_host:'abc-nod-native-preflight'};
    if (role === 'workspace') options.command_enabled = true;
    const input = JSON.stringify({id, version:1, options}) + '\n';
    const log = [];
    await receivePairings(Readable.from([Buffer.from(input.slice(0,20)), Buffer.from(input.slice(20))]), file, role, x => log.push(x));
    assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), options);
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.deepEqual(log, ['NOD_WORKER_PAIRING_COMMITTED ' + id]);
    options.server_host = 'evil.example';
    await receivePairings(Readable.from([Buffer.from(JSON.stringify({id, version:1, options}) + '\n')]), file, role, x => log.push(x));
    assert.equal(log.at(-1), 'NOD_WORKER_PAIRING_REJECTED ' + id);
    assert.equal(JSON.parse(readFileSync(file, 'utf8')).server_host, 'abc-nod-native-preflight');
  }
} finally {
  rmSync(directory, {recursive:true, force:true});
}
