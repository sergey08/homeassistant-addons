import { pathToFileURL } from 'node:url';
import { writePairingState } from './pairing-state.mjs';

const MAX_FRAME = 2048;
const roles = new Set(['browser', 'workspace']);

export async function receivePairings(input, destination, report) {
  let frame = '';
  let oversized = false;
  for await (const chunk of input) {
    for (const byte of chunk) {
      if (byte === 10) {
        if (!oversized && frame) handleFrame(frame, destination, report);
        frame = '';
        oversized = false;
      } else if (!oversized) {
        if (frame.length === MAX_FRAME) {
          frame = '';
          oversized = true;
        } else frame += String.fromCharCode(byte);
      }
    }
  }
}

function handleFrame(frame, destination, report) {
  let id;
  try {
    const message = JSON.parse(frame);
    if (!/^[a-f0-9]{32}$/.test(message.id) || typeof message.id !== 'string') return;
    id = message.id;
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
    writePairingState(destination, { id, version: 1, pairings });
    report(`NOD_PAIRING_COMMITTED ${id}`);
  } catch {
    if (id) report(`NOD_PAIRING_REJECTED ${id}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await receivePairings(process.stdin, '/data/nod-native-v1/pairing-managed.json', console.log);
}
