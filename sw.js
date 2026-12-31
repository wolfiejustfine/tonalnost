'use strict';
// The registered worker is itself the offline bundle. WebKit can evict
// CacheStorage separately from registrations. Never require either a cache
// lookup or a network revalidation to launch the installed application.
const version = '%%VERSION%%';
const base = new URL('./',self.registration.scope);
const files = /* BUNDLE */ {};
function valid() {
  const page = files['index.html']?.body;
  return Boolean(page?.includes('<meta name="tonality-version" content="'+version+'">') &&
    page.includes('id="songform"') && page.includes('</html>') &&
    files['app.webmanifest']?.body && files['apple-touch-icon.png']?.body &&
    files['icon-192.png']?.body && files['icon-512.png']?.body);
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    if (!valid()) throw Error('Incomplete offline bundle');
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
function respond(file) {
  const body = file.type === 'image/png' ?
    Uint8Array.from(atob(file.body), c => c.charCodeAt(0)) : file.body;
  return new Response(body, {
    status:200,
    headers:{
      'Content-Type':file.type,
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer',
      'Cache-Control':'no-store'
    }
  });
}
self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
  const name = url.pathname.slice(base.pathname.length) || 'index.html';
  // Only serve the six local files. Authentication routes always use the host.
  if (!Object.prototype.hasOwnProperty.call(files,name)) return;
  if (name === 'index.html' && (request.mode !== 'navigate' || url.searchParams.has('code'))) return;
  event.respondWith(respond(files[name]));
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'CHECK_SHELL' || !event.ports[0]) return;
  event.ports[0].postMessage({ready:valid(),version});
});
