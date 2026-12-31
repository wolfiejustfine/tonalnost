const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dist = path.join(__dirname, 'docs');
const scope = 'https://app.test/tonality/';
const file = name => fs.readFileSync(path.join(dist, name));

// No network and no CacheStorage in this test context.
function worker(source = file('sw.js').toString()) {
  const listeners = new Map();
  const self = {
    registration: {scope}, skipWaiting: async () => {}, clients:{claim:async () => {}},
    addEventListener(name, fn) { listeners.set(name, fn); }
  };
  vm.runInNewContext(source, {self, URL, Response, atob, Uint8Array}, {timeout:3000});
  return {
    event(type) {
      let work;
      listeners.get(type)({waitUntil(p){work=p;}});
      return work;
    },
    get(key,method='GET',mode='navigate') {
      let response;
      listeners.get('fetch')({
        request:{url:new URL(key,scope).href,method,mode}, respondWith(r) {response=r;}
      });
      return response;
    },
    ready() {
      let result;
      listeners.get('message')({data:{type:'CHECK_SHELL'},ports:[{postMessage(r){result=r;}}]});
      return result;
    }
  };
}
test('complete Home Screen launch from the worker alone', async () => {
  const app = worker();
  await app.event('install');
  await app.event('activate');
  const {ready,version}=app.ready();
  assert.equal(ready,true);
  const manifest=await app.get('app.webmanifest').json();
  assert.equal(manifest.display,'standalone');
  const start=await app.get(manifest.start_url).text();
  assert.equal(start,file('index.html').toString());
  assert.ok(start.includes('name="tonality-version" content="'+version+'"'));
  assert.ok(!start.includes('%%'));
  for (const name of ['apple-touch-icon.png',...new Set(manifest.icons.map(i=>i.src))]) {
    const body=Buffer.from(await app.get(name,'GET','no-cors').arrayBuffer());
    assert.ok(body.equals(file(name)));
    const size=name.includes('apple') ? 180 : Number(name.match(/\d+/)[0]);
    assert.equal(body.readUInt32BE(16),size);
    assert.equal(body.readUInt32BE(20),size);
  }
});
test('offline start shows the light catalog before any song is selected', async () => {
  const app = worker();
  const manifest = await app.get('app.webmanifest').json();
  const page = await app.get(manifest.start_url).text();
  const mains = page.match(/<main\b[^>]*>/g);
  assert.equal(mains.length,2);
  assert.match(mains[0],/id="collection"/);
  assert.doesNotMatch(mains[0],/\bhidden\b/);
  assert.match(mains[1],/workspace.*\bhidden\b/);
  assert.match(page,/<meta name="color-scheme" content="light">/);
  assert.equal(manifest.background_color,manifest.theme_color);
  assert.ok(page.includes('name="theme-color" content="'+manifest.theme_color+'"'));
  assert.doesNotMatch(page,/prefers-color-scheme:\s*dark/);
});
test('only app requests are handled, never other sites or sign-in routes', () => {
  const app = worker();
  assert.equal(app.get('https://elsewhere.test/tonality/'),undefined);
  assert.equal(app.get('/callback?code=example'),undefined);
  assert.equal(app.get('?code=example'),undefined);
  assert.equal(app.get('/'),undefined);
  assert.equal(app.get('','POST'),undefined);
  assert.equal(app.get('','GET','cors'),undefined);
});
test('reject incomplete updates instead of signalling offline readiness',async () => {
  const broken=worker(file('sw.js').toString().replace('"apple-touch-icon.png":','"missing":'));
  await assert.rejects(broken.event('install'),/Incomplete offline bundle/);
  assert.equal(broken.ready().ready,false);
});
