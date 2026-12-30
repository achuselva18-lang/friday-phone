// Keeps Friday's own files on the phone, so she opens at once and without the Mac. Nothing you say or save passes through here.
const V = 'friday-3', FILES = ['./', 'app.js', 'google.js', 'intro.js', 'intro.mp3', 'intro2.mp3', 'hologram.html', 'hologram.js', 'ear.js', 'qr.js', 'icon.png', 'manifest.json'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x.startsWith('friday-')).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope) || e.request.headers.has('range')) return;
  const key = u.href.split(/[?#]/)[0];
  e.respondWith((async () => {
    const c = await caches.open(V), old = await c.match(key);
    const fresh = fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(key, r.clone()); return r });
    if (!old) return fresh;
    // the newest when the network is quick, what is here when it isn't
    return Promise.race([fresh.catch(() => old.clone()), new Promise(r => setTimeout(() => r(old), 1500))]);
  })());
});
