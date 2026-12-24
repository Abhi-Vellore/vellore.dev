import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createSiteServer } from '../scripts/serve.mjs';

const server = createSiteServer(new URL('../site/', import.meta.url).pathname);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

test('the public entry point and all local stylesheet, script, image, and font assets load', async () => {
  const home = await fetch(origin);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /text\/html/);
  const html = await home.text();
  assert.match(html, /Abhi Vellore/);
  const paths = [...html.matchAll(/(?:href|src)="(\/[^"#]+)"/g)].map((match) => match[1]);
  const css = await (await fetch(`${origin}/styles.css`)).text();
  paths.push(...[...css.matchAll(/url\('(\/[^']+)'\)/g)].map((match) => match[1]));
  for (const path of new Set(paths)) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path);
    assert.ok((await response.arrayBuffer()).byteLength > 0, path);
  }
});

test('HEAD returns the same metadata without sending a body', async () => {
  const response = await fetch(origin + '/app.js', { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /javascript/);
  assert.ok(Number(response.headers.get('content-length')) > 0);
  assert.equal(await response.text(), '');
});

test('all six pages have working shared navigation and local assets', async () => {
  const pages = ['/', '/detours.html', '/travel.html', '/work.html', '/notebook.html', '/now.html'];
  for (const path of pages) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, /<main id="main">/, path);
    assert.equal((html.match(/aria-current="page"/g) || []).length, 1, path);
    for (const route of pages)
      assert.ok(html.includes('href="' + route + '"'), path + ' links to ' + route);
    for (const match of html.matchAll(/(?:href|src)="(\/[^"#]+)"/g)) {
      assert.equal((await fetch(origin + match[1])).status, 200, path + ': ' + match[1]);
    }
    assert.doesNotMatch(html, /href="\/#(?:about|work|contact)"/, path);
  }
  const art = await fetch(origin + '/home-map.svg');
  assert.equal(art.status, 200);
  assert.match(art.headers.get('content-type'), /image\/svg\+xml/);
  const illustration = await art.text();
  assert.match(illustration, /NASSAU HALL/);
  assert.match(illustration, /CENTRAL PARK/);
  assert.doesNotMatch(illustration, /secaucus/i);
});

test('the separate travel page and nested map modules ship with the correct content types', async () => {
  const travel = await fetch(origin + '/travel.html');
  const html = await travel.text();
  assert.equal(travel.status, 200);
  assert.match(html, /data-atlas="travel"/);
  assert.match(html, /https:\/\/vellore.dev\/travel.html/);
  for (const [path, type] of [
    ['/journey.js', /javascript/],
    ['/journey-data.js', /javascript/],
    ['/travel-data.js', /javascript/],
    ['/travel-notebook.js', /javascript/],
    ['/travel-utils.js', /javascript/],
    ['/travel-stories.json', /application\/json/],
    ['/journey.css', /text\/css/],
    ['/world-land.svg', /image\/svg\+xml/],
  ]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), type, path);
    assert.ok((await response.arrayBuffer()).byteLength > 0, path);
  }
});

test('missing assets stay 404 instead of silently serving the homepage', async () => {
  const response = await fetch(origin + '/missing.js');
  assert.equal(response.status, 404);
  assert.doesNotMatch(await response.text(), /<!doctype html>/i);
});

test('source files outside the public root cannot be downloaded', async () => {
  for (const path of ['/..%2fscripts%2fserve.mjs', '/%2e%2e%2fpackage.json', '/%00']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 403, path);
  }
});

test('the static site rejects writes and uses defensive response headers', async () => {
  const write = await fetch(origin, { method: 'POST', body: 'test' });
  assert.equal(write.status, 405);
  assert.equal(write.headers.get('allow'), 'GET, HEAD');
  const page = await fetch(origin);
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
});
