// Keeps a copy of this site in the visitor's own browser, so that every later visit opens at once, even offline.
// The copy shows first, and the page is checked in the background. If it has changed, the files are renewed too
// and the open page is told to show the new version.
// The CV is left out on purpose: everyone must always get the latest one.
const STORE = 'site';
const PAGE = '/';
const DAY = 24 * 60 * 60 * 1000;
const isPart = (path) => /^\/(site\.js|favicon\.ico|assets\/.+\.(webp|woff2|svg|png))$/.test(path);

const renew = async (key) => {
  const reply = await fetch(key, { cache: 'no-cache' });
  const store = await caches.open(STORE);
  if (reply.ok) await store.put(key, reply.clone());
  else if (reply.status === 404) await store.delete(key);
  return reply;
};

const renewPage = async () => {
  const store = await caches.open(STORE);
  const before = await (await store.match(PAGE))?.text();
  const reply = await renew(PAGE);
  if (reply.ok && before !== undefined && before !== await reply.clone().text()) {
    const parts = (await store.keys()).map((r) => new URL(r.url).pathname).filter((path) => path !== PAGE);
    await Promise.allSettled(parts.map(renew));
    for (const tab of await self.clients.matchAll()) tab.postMessage('changed');
  }
  return reply;
};

const answer = async (e, key) => {
  const copy = await (await caches.open(STORE)).match(key);
  const old = copy && Date.now() - Date.parse(copy.headers.get('date')) > DAY;
  if (copy && key !== PAGE && !old) return copy;
  const fresh = key === PAGE ? renewPage() : renew(key);
  e.waitUntil(fresh.catch(() => {}));
  return copy || fresh;
};

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const page = e.request.mode === 'navigate' && (url.pathname === PAGE || url.pathname === '/index.html');
  if (page || isPart(url.pathname)) e.respondWith(answer(e, page ? PAGE : url.pathname));
});

// On a first visit the page sends the names of the files it used, so that the second visit already opens from the copy.
self.addEventListener('message', (e) => e.waitUntil((async () => {
  const store = await caches.open(STORE);
  for (const path of e.data) {
    if ((path === PAGE || isPart(path)) && !(await store.match(path))) await store.add(new Request(path, { cache: 'force-cache' }));
  }
})()));
