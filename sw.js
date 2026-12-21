// غيّر رقم النسخة عند تبديل الأيقونات
const CACHE = 'lahrach-shell-v1';
const SHELL = ['./', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];
const SHELL_URLS = SHELL.map(p => new URL(p, self.location).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lahrach-shell-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // طلبات n8n وكل POST تمر مباشرة إلى الشبكة دون أي تخزين
  if (req.method !== 'GET' || /webhook|lahrachn8n/i.test(req.url)) return;
  const url = req.url.split(/[?#]/)[0];
  if (!SHELL_URLS.includes(url)) return;
  // الشبكة أولاً، والنسخة المخزنة فقط عند انقطاع الاتصال
  e.respondWith(
    fetch(req.url, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url, copy))); }
        return res;
      })
      .catch(() => caches.match(url).then(r => r || Response.error()))
  );
});
