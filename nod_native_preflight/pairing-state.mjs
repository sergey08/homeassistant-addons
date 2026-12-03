import { closeSync, fsyncSync, lstatSync, mkdtempSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const pairingFields = [
  'browser_enabled', 'browser_host', 'browser_key',
  'workspace_runtime_enabled', 'workspace_host', 'workspace_key',
];

const roles = new Set(['browser', 'workspace']);

export function validateManagedPairing(message) {
  if (!message || typeof message.id !== 'string' || !/^[a-f0-9]{32}$/.test(message.id)) {
    throw new Error('Invalid request ID');
  }
  if (message.version !== 1 || Object.keys(message).sort().join(',') !== 'id,pairings,version') {
    throw new Error('Invalid request');
  }
  const pairings = message.pairings;
  if (!pairings || typeof pairings !== 'object' || Array.isArray(pairings)) {
    throw new Error('Invalid pairings');
  }
  for (const [role, pairing] of Object.entries(pairings)) {
    if (!roles.has(role) || !pairing || Object.keys(pairing).sort().join(',') !== 'enabled,host,key' ||
        typeof pairing.enabled !== 'boolean' || typeof pairing.key !== 'string' ||
        !/^[a-fA-F0-9]{64}$/.test(pairing.key) || typeof pairing.host !== 'string' ||
        !new RegExp(`^[a-z0-9]+-nod-${role}-preflight$`).test(pairing.host)) {
      throw new Error('Invalid role configuration');
    }
  }
  if (pairings.browser && pairings.workspace &&
      pairings.browser.key.toLowerCase() === pairings.workspace.key.toLowerCase()) {
    throw new Error('Pairing keys must be separate');
  }
  return pairings;
}

export function readPairingOptions(
  managed = '/data/nod-native-v1/pairing-managed.json',
  legacy = '/data/options.json',
) {
  const request = readOptions(managed);
  if (request === undefined) return readOptions(legacy) ?? {};
  const pairings = validateManagedPairing(request);
  const options = {};
  for (const [role, pairing] of Object.entries(pairings)) {
    const enabled = role === 'browser' ? 'browser_enabled' : 'workspace_runtime_enabled';
    options[enabled] = pairing.enabled;
    options[role + '_host'] = pairing.host;
    options[role + '_key'] = pairing.key;
  }
  return options;
}

function readOptions(path) {
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.nlink !== 1) throw new Error('Invalid options file');
    const data = JSON.parse(readFileSync(path, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Invalid options object');
    }
    return data;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export function snapshotPairing(source, destination) {
  const options = readOptions(source) ?? {};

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

export function migrateSnapshot(snapshot, managed, existingInstallation = false) {
  const existing = readOptions(managed);
  if (existing !== undefined) {
    validateManagedPairing(existing);
    return;
  }
  const options = readOptions(snapshot);
  if (options === undefined && existingInstallation) {
    // Leave the managed state absent so the integration can recover each
    // previously configured worker from Supervisor without replacing keys.
    return 'pending';
  }
  const legacy = options ?? {};
  const pairings = {};
  for (const role of roles) {
    const enabled = role === 'browser' ? 'browser_enabled' : 'workspace_runtime_enabled';
    const host = legacy[role + '_host'];
    const key = legacy[role + '_key'];
    if (host && key) pairings[role] = { enabled: legacy[enabled] === true, host, key };
    else if (legacy[enabled] === true || host || key) throw Error('Incomplete legacy pairing');
  }
  const message = { id: '00000000000000000000000000000000', version: 1, pairings };
  validateManagedPairing(message);
  writePairingState(managed, message);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const existing = process.argv[2] === 'existing';
    const status = migrateSnapshot('/data/nod-native-v1/pairing.json', '/data/nod-native-v1/pairing-managed.json', existing);
    console.log(status === 'pending' ? 'NOD_PAIRING_MIGRATION_PENDING' : 'NOD_PAIRING_MIGRATION_READY');
  } catch {
    console.error('NOD_PAIRING_MIGRATION_FAILED');
    process.exitCode = 1;
  }
}
