import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pairingOptions } from './pairing-options.mjs';

const dir = mkdtempSync(join(tmpdir(), 'nod-worker-options-'));
try {
  const paths = ['managed', 'current', 'legacy'].map(name => join(dir, name));
  const read = () => pairingOptions(...paths);
  assert.deepEqual(read(), {});
  writeFileSync(paths[2], '{"remote_enabled":true,"remote_key":"legacy"}');
  writeFileSync(paths[1], '{}');
  assert.equal(read().remote_key, 'legacy');
  writeFileSync(paths[1], '{"remote_key":"supervisor"}');
  assert.equal(read().remote_key, 'supervisor');
  writeFileSync(paths[0], '{"remote_key":"private"}');
  assert.equal(read().remote_key, 'private');
  writeFileSync(paths[0], '{');
  assert.throws(read);
  rmSync(paths[0]);
  symlinkSync(paths[1], paths[0]);
  assert.throws(read);
} finally {
  rmSync(dir, {recursive:true, force:true});
}
