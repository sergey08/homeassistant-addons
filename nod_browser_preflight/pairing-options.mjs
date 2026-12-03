import { lstatSync, readFileSync } from 'node:fs';

function readOptions(path) {
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.nlink !== 1) throw Error('Invalid options file');
    const value = JSON.parse(readFileSync(path, 'utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid options');
    return value;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export function pairingOptions(managed, current, legacy) {
  const privateOptions = readOptions(managed);
  if (privateOptions !== undefined) return privateOptions;
  const supervisorOptions = readOptions(current);
  if (supervisorOptions && Object.keys(supervisorOptions).length) return supervisorOptions;
  return readOptions(legacy) ?? {};
}
