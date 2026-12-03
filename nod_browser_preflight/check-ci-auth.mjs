import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import { connectGateway } from '/app/transport.mjs';

const role = process.argv[2];
const port = role === 'browser' ? 9592 : 9593;
const id = randomUUID();

async function request(psk) {
  return new Promise((resolve, reject) => {
    const socket = connectGateway({psk, host:'nod-upgrade-worker', port});
    const timer = setTimeout(() => socket.destroy(Error('timeout')), 8000);
    let response = '';
    socket.on('secureConnect', () => {
      socket.write(role === 'workspace' ? 'probe\n' : JSON.stringify({type:'request',request:{id,namespace:'sk-'+'b'.repeat(24),method:'dispose'}})+'\n');
    });
    socket.on('data', data => { response += data.toString(); if (role === 'browser' && response.includes('\n')) socket.end(); });
    socket.on('error', error => { clearTimeout(timer); reject(error); });
    socket.on('close', () => { clearTimeout(timer); resolve(response); });
  });
}
const response = await request('a'.repeat(64));
if (role === 'workspace') assert.match(response, /result:42\nexit:0/);
else { const frame = JSON.parse(response.split('\n')[0]); assert.equal(frame.id, id); assert.equal(frame.ok, true); }
await assert.rejects(request('b'.repeat(64)));
console.log('NOD_WORKER_AUTHENTICATED_AND_WRONG_KEY_REJECTED');
