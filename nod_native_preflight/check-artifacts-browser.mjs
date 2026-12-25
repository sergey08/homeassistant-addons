// Disposable CI server only. Publish test files with the upstream artifact service.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { request } from 'node:http';

const reportTitle = 'CI quarterly report';
const csvTitle = 'CI budget CSV';
const workbookTitle = 'CI budget workbook';
const imageTitle = 'CI artifact thumbnail';
const name = 'Version two content';
const csv = 'Item,Total\nPaper,42\n';
const absentId = '00000000-0000-4000-8000-000000000001';
const avatarBotId = 'e56a341e-6ee3-4f69-9033-1b9dd25d154e';

const pdfTitle = 'CI mobile PDF';
function previewPdf() {
  const stream = '0 0 0 rg 50 50 100 100 re f\n';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> /Contents 4 0 R >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream',
  ];
  let pdf = '%PDF-1.4\n';
  let table = 'xref\n0 5\n0000000000 65535 f \n';
  objects.forEach((body, index) => {
    table += String(pdf.length).padStart(10, '0') + ' 00000 n \n';
    pdf += (index+1) + ' 0 obj\n' + body + '\nendobj\n';
  });
  return pdf + table + 'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n' + pdf.length + '\n%%EOF\n';
}

async function seedArtifacts() {
  const root = '/data/nod-native-v1';
  const [password, token] = readFileSync(root + '/secrets', 'utf8').split('\n');
  assert.match(password, /^[0-9a-f]{64}$/);
  assert.match(token, /^[0-9a-f]{64}$/);
  const origin = 'http://localhost:4310';
  Object.assign(process.env, {
    NODE_ENV: 'production',
    NOD_ENVIRONMENT: 'production',
    NOD_HOST: '127.0.0.1',
    NOD_PUBLIC_URL: origin,
    NOD_DATA_ROOT: root + '/nod',
    NOD_AUTH_TOKEN: token,
    DATABASE_URL: 'postgresql://nod:' + password + '@127.0.0.1:5432/nod',
  });
  // Match the server UID so it can later read the stored artifact bytes.
  process.setgid(1000);
  process.setuid(1000);

  const { localArtifacts } = await import('./src/server/artifacts.ts');
  const { pool } = await import('./src/server/db.ts');
  try {
    const response = await fetch(origin + '/api/messages', {
      headers: { authorization: 'Bearer ' + token, origin },
      signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, 200);
    const { rows } = await pool.query('SELECT id,owner_id FROM threads WHERE archived_at IS NULL');
    assert.equal(rows.length, 1);
    const threadId = rows[0].id;
    // This disposable CI account has no configured AI provider. Pre-seed only
    // a bot profile; the avatar PATCH does not invoke models or send a request.
    await pool.query(
      'INSERT INTO bots(id,owner_id,name,job,instructions,avatar,model,uid) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8)',
      [avatarBotId,rows[0].owner_id,'CI Avatar Upload Bot','','','🧪',
       JSON.stringify({connectionId:'00000000-0000-4000-8000-000000000005',modelId:'ci-no-requests',effort:'low'}),100002],
    );
    const publish = (file, title, bytes) =>
      localArtifacts.publishArtifact(threadId, file, title, async () => Buffer.from(bytes));
    const page = (heading) => '<!doctype html><title>' + reportTitle + '</title><h1>' + heading + '</h1>';
    await publish('report.html', reportTitle, page('Version one content'));
    await publish('report.html', reportTitle, page(name));
    await publish('mobile.pdf', pdfTitle, previewPdf());
    await publish('budget.csv', csvTitle, csv);
    // Minimal XLSX with the same two rows as the CSV. The container only
    // ships the production server modules; the spreadsheet parser is in Vite.
    const workbook = Buffer.from([
      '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',
    ].join(''), 'base64');
    await publish('budget.xlsx', workbookTitle, workbook);
    await publish('thumbnail.png', imageTitle, Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPQiZoOAAHTAR58gboBAAAAAElFTkSuQmCC',
      'base64',
    ));
  } finally {
    await localArtifacts.close();
    await pool.end();
  }
}

if (process.argv[2] === 'seed') await seedArtifacts();

async function savedPdf(directory) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    for (const file of await readdir(directory)) {
      if (!file.endsWith('.pdf')) continue;
      const path = join(directory, file);
      const bytes = await readFile(path);
      if (bytes.subarray(0, 5).toString() === '%PDF-' && bytes.subarray(-32).includes('%%EOF')) {
        return path;
      }
    }
    await delay(250);
  }
  throw new Error('Chromium did not finish saving the PDF');
}

export async function checkArtifacts(page, base, mount, printDirectory) {
  const result = await page.goto(base + mount + '/artifacts');
  assert.equal(result.status(), 200);
  // Upstream bot avatar picker resizes PNG/JPG to a data:image URL, then
  // fetch(dataUrl).blob() before posting the multipart avatar. HA Ingress CSP
  // must allow only this local data conversion, not new remote origins.
  const avatarBytes=await page.evaluate(async () => {
    const blob=await (await fetch('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL1sAAAAASUVORK5CYII=')).blob();
    return {type:blob.type,size:blob.size};
  });
  assert.equal(avatarBytes.type,'image/png');
  assert.ok(avatarBytes.size>0);
  const csp=result.headers()['content-security-policy'] || '';
  assert.match(csp,/connect-src 'self' data:/);
  assert.doesNotMatch(csp,/connect-src[^;]*https?:\/\//);
  console.log('NOD_BOT_AVATAR_DATA_URL_CSP_OK');
  // Exercise actual owner-scoped multipart upload + bot avatar persistence,
  // not merely local data URL decoding. Runs only in the disposable CI account.
  const avatarSaved=await page.evaluate(async ([mount,avatarBotId]) => {
    const marker={'x-nod-ingress-request':'1'};
    const image=await (await fetch('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL1sAAAAASUVORK5CYII=')).blob();
    const multipart=new FormData();
    multipart.append('file',new File([image],'avatar.png',{type:'image/png'}));
    const uploaded=await fetch(mount+'/api/uploads',{method:'POST',headers:marker,body:multipart});
    if(!uploaded.ok)throw Error('Avatar multipart rejected: '+uploaded.status);
    const file=await uploaded.json();
    if(typeof file.url!=='string')throw Error('Avatar upload returned no URL');
    const changed=await fetch(mount+'/api/bots/'+avatarBotId,{method:'PATCH',
      headers:{...marker,'content-type':'application/json'},body:JSON.stringify({avatar:file.url})});
    if(!changed.ok)throw Error('Could not set bot avatar: '+changed.status);
    const saved=await changed.json();
    if(saved.avatar!==file.url)throw Error('Bot avatar was not persisted');
    const fetched=await fetch(file.url.startsWith('/') ? mount+file.url : file.url);
    if(!fetched.ok||!(await fetched.blob()).size)throw Error('Bot avatar not available');
    return true;
  }, [mount, avatarBotId]);
  assert.equal(avatarSaved,true);
  console.log('NOD_BOT_AVATAR_UPLOAD_AND_PERSISTENCE_OK');
  // Image rendering is a separate regression: a canonical /api/artifacts/UUID
  // is persisted, but the <img> request must use the HA Ingress path.
  await page.goto(base+mount+'/');
  await page.waitForFunction(() => {
    const images=[...document.querySelectorAll('img[src*="/api/artifacts/"]')];
    return images.some(img=>img.complete && img.naturalWidth>0 &&
      img.getAttribute('src')?.startsWith('/api/hassio_ingress/'));
  },undefined,{timeout:15000});
  console.log('NOD_BOT_AVATAR_RENDER_INGRESS_OK');
  await page.goto(base+mount+'/artifacts');
  const library = base + mount + '/api/artifacts';
  const response = await page.request.get(library);
  assert.equal(response.status(), 200);
  const { artifacts } = await response.json();
  const report = artifacts.find((entry) => entry.title === reportTitle);
  const csvEntry = artifacts.find((entry) => entry.title === csvTitle);
  const workbook = artifacts.find((entry) => entry.title === workbookTitle);
  const image = artifacts.find((entry) => entry.title === imageTitle);
  assert.ok(report && csvEntry && workbook && image);
  assert.equal(report.version, 2);
  const group = library + '/' + report.id;
  const versionsResponse = await page.request.get(group + '/versions');
  assert.equal(versionsResponse.status(), 200);
  const { versions } = await versionsResponse.json();
  assert.deepEqual(versions.map((item) => item.version), [2, 1]);
  const missing = await page.request.get(library + '/' + absentId + '/versions');
  assert.equal(missing.status(), 404);

  const marker = { 'x-nod-ingress-request': '1' };
  const wrongAccount = { 'x-nod-account': 'wrong-ci-owner' };
  for (const url of [library, group + '/versions', base + mount + report.artifact.url]) {
    assert.equal((await page.request.get(url, { headers: wrongAccount })).status(), 401);
  }
  assert.equal((await page.request.delete(group)).status(), 403);
  assert.equal((await page.request.delete(group, { headers: { ...marker, ...wrongAccount } })).status(), 401);
  assert.equal((await page.request.delete(group, { headers: marker, data: {} })).status(), 403);
  assert.equal((await page.request.put(group)).status(), 405);
  const emptyChunked = await new Promise((resolve, reject) => {
    const req = request(library + '/' + absentId, {
      method: 'DELETE', headers: { ...marker, 'Transfer-Encoding': 'chunked' },
    }, (reply) => { reply.resume(); resolve(reply.statusCode); });
    req.on('error', reject);
    req.setTimeout(10000, () => req.destroy(new Error('Chunked DELETE did not finish')));
    req.end();
  });
  assert.equal(emptyChunked, 404, 'Empty Supervisor-framed DELETE must reach the owner-scoped route');

  const card = (title) => page.locator('.artifacts-card-open').filter({ hasText: title });
  await card(reportTitle).waitFor({ timeout: 30000 });
  const thumbnail = card(imageTitle).locator('img');
  await thumbnail.scrollIntoViewIfNeeded();
  await thumbnail.evaluate((img) => img.decode());
  assert.equal(await thumbnail.getAttribute('src'), mount + image.artifact.url);
  await page.getByRole('searchbox', { name: 'Search by title' }).fill(reportTitle);
  await card(csvTitle).waitFor({ state: 'hidden' });
  await page.getByRole('searchbox', { name: 'Search by title' }).clear();
  await card(csvTitle).waitFor();

  const openDownload = () => page.getByRole('button', { name: /^Download CI / }).click();
  async function download(format) {
    await openDownload();
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: format, exact: true }).click(),
    ]);
    return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
  }
  const close = () => page.getByRole('button', { name: 'Close preview', exact: true }).click();

  const viewport = page.viewportSize();
  await page.setViewportSize({width:390,height:844});
  await card(pdfTitle).click();
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.attachment-pdf-page canvas');
    if (!canvas || !canvas.getBoundingClientRect().width || !canvas.height) return false;
    const ctx = canvas.getContext('2d');
    const pixel = (f) => ctx.getImageData(canvas.width*f,canvas.height*f,1,1).data;
    return pixel(0.5)[3] === 255 && pixel(0.5)[0] < 30 && pixel(0.1)[0] > 220;
  }, undefined, {timeout:30000});
  await close();
  await page.setViewportSize(viewport);
  console.log('NOD_MOBILE_PDF_RENDER_OK');
  await card(reportTitle).click();
  await page.getByRole('button', { name: 'Next file', exact: true }).click();
  const picker = page.getByRole('combobox', { name: 'Choose a file' });
  assert.equal((await picker.innerText()).trim(), reportTitle + ' (version ' + versions[1].version + ').html');
  await page.getByRole('button', { name: 'Previous file', exact: true }).click();
  assert.equal((await picker.innerText()).trim(), reportTitle + ' (version ' + versions[0].version + ').html');
  await openDownload();
  await page.getByRole('menuitem', { name: 'PDF', exact: true }).click();
  const pdf = await savedPdf(printDirectory);
  const pdfText = execFileSync('pdftotext', [pdf, '-'], { encoding: 'utf8' });
  assert.ok(pdfText.includes(name), 'PDF must contain the selected artifact version');
  assert.ok(!pdfText.includes('Version one content'), 'PDF must exclude the older version');
  console.log('NOD_ARTIFACT_PDF_SAVED_OK');
  await close();

  await card(csvTitle).click();
  const xlsx = await download('Excel file');
  assert.match(xlsx.name, /\.xlsx$/);
  assert.equal(xlsx.bytes.subarray(0, 4).toString('hex'), '504b0304');
  assert.ok(xlsx.bytes.includes('xl/workbook.xml'));
  await close();

  await card(workbookTitle).click();
  const exportedCsv = await download('CSV file');
  assert.match(exportedCsv.name, /\.csv$/);
  assert.match(exportedCsv.bytes.toString('utf8'), /Item,Total\r?\nPaper,42/);
  await close();

  // Upstream 0.11.4 moved Delete into the card options menu.
  await page.getByRole('button', { name: 'Options for ' + reportTitle, exact: true }).click();
  await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
  const confirmDelete = page.getByRole('alertdialog', { name: 'Delete ' + reportTitle + '?' })
    .getByRole('button', { name: 'Delete', exact: true });
  await confirmDelete.waitFor();
  const [deleted] = await Promise.all([
    page.waitForResponse((reply) => reply.url() === group && reply.request().method() === 'DELETE'),
    confirmDelete.click(),
  ]);
  assert.equal(deleted.status(), 200);
  await card(reportTitle).waitFor({ state: 'hidden' });
  assert.equal((await page.request.get(group + '/versions')).status(), 404);
  assert.equal((await page.request.get(base + mount + report.artifact.url)).status(), 404);
  console.log('NOD_ARTIFACTS_LIBRARY_VERSIONS_EXPORT_INGRESS_OK');
}
