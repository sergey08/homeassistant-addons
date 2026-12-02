import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrateSnapshot, snapshotPairing } from './pairing-state.mjs';

const root = mkdtempSync(join(tmpdir(), 'nod-pairing-test-'));
try {
  const options = join(root, 'options.json');
  const snapshot = join(root, 'pairing.json');
  const pairing = {
    browser_enabled: true,
    browser_host: 'abcd-nod-browser-preflight',
    browser_key: 'a'.repeat(64),
    workspace_runtime_enabled: true,
    workspace_host: 'abcd-nod-workspace-preflight',
    workspace_key: 'b'.repeat(64),
  };
  writeFileSync(options, JSON.stringify({ ...pairing, ingress_chat: true, https_access_token: 'fixture' }));
  snapshotPairing(options, snapshot);
  const read = () => JSON.parse(readFileSync(snapshot, 'utf8'));
  assert.deepEqual(read(), pairing);
  assert.equal(statSync(snapshot).mode & 0o777, 0o600);

  writeFileSync(options, '{');
  assert.throws(() => snapshotPairing(options, snapshot));
  assert.deepEqual(read(), pairing);

  writeFileSync(options, JSON.stringify({ ...pairing, browser_enabled: false }));
  snapshotPairing(options, snapshot);
  assert.deepEqual(read(), { ...pairing, browser_enabled: false });

  const managed = join(root, 'managed.json');
  assert.throws(() => migrateSnapshot(join(root, 'missing.json'), managed, true));
  migrateSnapshot(join(root, 'missing.json'), managed, false);
  assert.deepEqual(JSON.parse(readFileSync(managed, 'utf8')).pairings, {});
  migrateSnapshot(join(root, 'missing.json'), managed, true);
  rmSync(managed);
  migrateSnapshot(snapshot, managed);
  const migrated = JSON.parse(readFileSync(managed, 'utf8'));
  assert.equal(migrated.pairings.browser.key, pairing.browser_key);
  assert.equal(migrated.pairings.browser.enabled, false);
  assert.equal(migrated.pairings.workspace.key, pairing.workspace_key);
  writeFileSync(snapshot, '{}');
  migrateSnapshot(snapshot, managed);
  assert.deepEqual(JSON.parse(readFileSync(managed, 'utf8')), migrated);

  rmSync(options);
  symlinkSync(snapshot, options);
  assert.throws(() => snapshotPairing(options, snapshot));
  rmSync(options);
  snapshotPairing(options, snapshot);
  assert.deepEqual(read(), {});
} finally {
  rmSync(root, { force: true, recursive: true });
}
