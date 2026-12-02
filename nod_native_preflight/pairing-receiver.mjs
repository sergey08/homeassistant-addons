import { pathToFileURL } from 'node:url';
import { validateManagedPairing, writePairingState } from './pairing-state.mjs';

const MAX_FRAME = 2048;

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
    validateManagedPairing(message);
    writePairingState(destination, message);
    report(`NOD_PAIRING_COMMITTED ${id}`);
  } catch {
    if (id) report(`NOD_PAIRING_REJECTED ${id}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await receivePairings(process.stdin, '/data/nod-native-v1/pairing-managed.json', console.log);
}
