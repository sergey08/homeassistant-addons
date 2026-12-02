import { closeSync, fsyncSync, lstatSync, mkdtempSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const pairingFields = [
  'browser_enabled', 'browser_host', 'browser_key',
  'workspace_runtime_enabled', 'workspace_host', 'workspace_key',
];

export function snapshotPairing(source, destination) {
  let options = {};
  try {
    const stat = lstatSync(source);
    if (!stat.isFile() || stat.nlink !== 1) throw new Error('Invalid options file');
    options = JSON.parse(readFileSync(source, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Invalid options object');
  }

  const pairing = Object.fromEntries(
    pairingFields.filter(field => Object.hasOwn(options, field)).map(field => [field, options[field]]),
  );
  for (const [field, value] of Object.entries(pairing)) {
    const expected = field.endsWith('_enabled') ? 'boolean' : 'string';
    if (typeof value !== expected) throw new Error('Invalid pairing option');
  }

  writePairingState(destination, pairing);
}

export function writePairingState(destination, pairing) {
  const parent = dirname(destination);
  const temporary = mkdtempSync(join(parent, '.pairing-'));
  const staged = join(temporary, 'state.json');
  try {
    const file = openSync(staged, 'wx', 0o600);
    try {
      writeFileSync(file, JSON.stringify(pairing));
      fsyncSync(file);
    } finally {
      closeSync(file);
    }
    renameSync(staged, destination);
    const directory = openSync(parent, 'r');
    try {
      fsyncSync(directory);
    } finally {
      closeSync(directory);
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    snapshotPairing('/data/options.json', '/data/nod-native-v1/pairing.json');
    console.log('NOD_PAIRING_SNAPSHOT_READY');
  } catch {
    // Existing Supervisor options still drive this version.
    console.error('NOD_PAIRING_SNAPSHOT_FAILED');
    process.exitCode = 1;
  }
}
