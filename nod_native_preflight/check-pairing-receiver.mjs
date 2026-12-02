import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { readPairingOptions, writePairingState } from './pairing-state.mjs';
import { receivePairings } from './pairing-receiver.mjs';

const directory = mkdtempSync(join(tmpdir(), 'nod-receiver-test-'));
try {
  const path = join(directory, 'pairing-managed.json');
  const legacy = join(directory, 'options.json');
  writePairingState(legacy, { browser_enabled: false });
  assert.deepEqual(readPairingOptions(path, legacy), { browser_enabled: false });
  const reports = [];
  const input = {
    id: '1'.repeat(32),
    version: 1,
    pairings: {
      browser: { enabled: true, host: 'abcd-nod-browser-preflight', key: 'a'.repeat(64) },
      workspace: { enabled: false, host: 'abcd-nod-workspace-preflight', key: 'b'.repeat(64) },
    },
  };
  const duplicate = structuredClone(input);
  duplicate.id = '2'.repeat(32);
  duplicate.pairings.workspace.key = input.pairings.browser.key.toUpperCase();
  const valid = JSON.stringify(input);
  const chunks = [
    'x'.repeat(3000) + '\n' + valid.slice(0, 40),
    valid.slice(40) + '\n' + JSON.stringify(duplicate) + '\n',
    JSON.stringify({ ...input, id: '3'.repeat(32), command: 'ignored' }) + '\n',
  ].map(chunk => Buffer.from(chunk));
  await receivePairings(Readable.from(chunks), path, report => reports.push(report));
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), input);
  assert.equal(statSync(path).mode & 0o777, 0o600);
  assert.deepEqual(readPairingOptions(path, legacy), {
    browser_enabled: true,
    browser_host: input.pairings.browser.host,
    browser_key: input.pairings.browser.key,
    workspace_runtime_enabled: false,
    workspace_host: input.pairings.workspace.host,
    workspace_key: input.pairings.workspace.key,
  });
  assert.deepEqual(reports, [
    'NOD_PAIRING_COMMITTED ' + input.id,
    'NOD_PAIRING_REJECTED ' + duplicate.id,
    'NOD_PAIRING_REJECTED ' + '3'.repeat(32),
  ]);
  const partial = { id: '4'.repeat(32), version: 2, pairings: {
    browser: { ...input.pairings.browser, enabled: false },
  }};
  await receivePairings(Readable.from([Buffer.from(JSON.stringify(partial) + '\n')]), path, report => reports.push(report));
  const result = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(result.pairings.browser.enabled, false);
  assert.deepEqual(result.pairings.workspace, input.pairings.workspace);
  assert.equal(reports.at(-1), 'NOD_PAIRING_COMMITTED ' + partial.id);
  writePairingState(path, {});
  assert.throws(() => readPairingOptions(path, legacy));
} finally {
  rmSync(directory, { force: true, recursive: true });
}
