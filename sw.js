/* sw.js: simpan berkas statis saja (HTML, CSS, JS, font, logo) supaya portal tetap terbuka saat sinyal lemah.
   Panggilan ke Google Apps Script tidak pernah disimpan di sini. Naikkan VERSI setiap rilis. */
const VERSI = 'tka-1.2.0';
const INTI = ['./', 'index.html', 'css/app.css?v=1.2.0', 'js/config.js?v=1.2.0', 'js/inti.js?v=1.2.0', 'js/auth.js?v=1.2.0', 'js/siswa.js?v=1.2.0', 'js/kerjakan.js?v=1.2.0', 'js/staf.js?v=1.2.0', 'js/admin.js?v=1.2.0', 'js/alat.js?v=1.2.0', 'js/materi.js?v=1.2.0', 'js/video.js?v=1.2.0', 'js/editor.js?v=1.2.0', 'js/app.js?v=1.2.0', 'img/logo.png', 'fonts/plus-jakarta-sans.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSI).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // GAS & domain lain: langsung ke jaringan
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html') || url.pathname.endsWith('config.js')) {
    // Halaman & config: jaringan dulu (rilis baru langsung terpakai), cadangan dari simpanan saat luring.
    e.respondWith(fetch(req).then(r => { const salin = r.clone(); if (r.ok) caches.open(VERSI).then(c => c.put(req, salin)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // Aset bernomor versi: dari simpanan dulu, perbarui di belakang.
  e.respondWith(caches.match(req).then(hit => {
    const ambil = fetch(req).then(r => { if (r.ok) { const salin = r.clone(); caches.open(VERSI).then(c => c.put(req, salin)); } return r; }).catch(() => hit);
    return hit || ambil;
  }));
});
