import { closeSync, fsyncSync, mkdtempSync, openSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function receivePairings(input, destination, role, report) {
  let frame = '';
  let oversized = false;
  for await (const chunk of input) {
    for (const byte of chunk) {
      if (byte === 10) {
        if (!oversized && frame) commit(frame, destination, role, report);
        frame = '';
        oversized = false;
      } else if (!oversized) {
        if (frame.length >= 2048) {
          oversized = true;
          frame = '';
        } else frame += String.fromCharCode(byte);
      }
    }
  }
}

function commit(frame, destination, role, report) {
  let id;
  try {
    const data = JSON.parse(frame);
    if (typeof data.id !== 'string' || !/^[a-f0-9]{32}$/.test(data.id)) return;
    id = data.id;
    const keys = role === 'workspace'
      ? 'command_enabled,remote_enabled,remote_key,server_host'
      : 'remote_enabled,remote_key,server_host';
    if (data.version !== 1 || Object.keys(data).sort().join(',') !== 'id,options,version' ||
        !data.options || Object.keys(data.options).sort().join(',') !== keys ||
        typeof data.options.remote_enabled !== 'boolean' ||
        (role === 'workspace' && typeof data.options.command_enabled !== 'boolean') ||
        typeof data.options.remote_key !== 'string' || !/^[a-f0-9]{64}$/i.test(data.options.remote_key) ||
        typeof data.options.server_host !== 'string' ||
        !/^[a-z0-9]+-nod-native-preflight$/.test(data.options.server_host)) throw Error();

    const parent = dirname(destination);
    const temporary = mkdtempSync(join(parent, '.nod-pairing-'));
    try {
      const file = join(temporary, 'state.json');
      const descriptor = openSync(file, 'wx', 0o600);
      try {
        writeFileSync(descriptor, JSON.stringify(data.options));
        fsyncSync(descriptor);
      } finally {
        closeSync(descriptor);
      }
      renameSync(file, destination);
      const directory = openSync(parent, 'r');
      try { fsyncSync(directory); } finally { closeSync(directory); }
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
    report('NOD_WORKER_PAIRING_COMMITTED ' + id);
  } catch {
    if (id) report('NOD_WORKER_PAIRING_REJECTED ' + id);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await receivePairings(process.stdin, '/data/nod-pairing-managed.json', 'workspace', console.log);
}
