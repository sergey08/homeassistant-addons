import assert from 'node:assert/strict';
import { connectGateway } from '/app/transport.mjs';

const role = process.argv[2];
const port = role === 'browser' ? 9592 : 9593;

async function request(psk) {
  return new Promise((resolve, reject) => {
    const socket = connectGateway({psk, host:'nod-upgrade-worker', port});
    const timer = setTimeout(() => socket.destroy(Error('timeout')), 8000);
    let response = '';
    socket.on('secureConnect', () => {
      socket.write(role === 'workspace' ? 'probe\n' : 'GET / HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n');
    });
    socket.on('data', data => { response += data.toString(); });
    socket.on('error', error => { clearTimeout(timer); reject(error); });
    socket.on('close', () => { clearTimeout(timer); resolve(response); });
  });
}
const response = await request('a'.repeat(64));
if (role === 'workspace') assert.match(response, /result:42\nexit:0/);
else assert.match(response, /HTTP\/1\.[01] /);
await assert.rejects(request('b'.repeat(64)));
console.log('NOD_WORKER_AUTHENTICATED_AND_WRONG_KEY_REJECTED');
