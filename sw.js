/* sw.js — Service worker: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu dengan cadangan offline.
   Permintaan ke Google Apps Script (API) TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis frontend. */
const VERSI = 'pb-1.0.1b';
const ASET = ['./', './index.html', './manifest.json', './css/app.css', './img/logo.png', './img/mawapres.png', './icon-192.png', './icon-512.png',
  './js/tema.js', './js/config.js', './js/bersama/Config.js', './js/bersama/Rekap.js', './js/ikon.js', './js/qr.js', './js/berkas.js', './js/inti.js',
  './js/hal-publik.js', './js/hal-mhs.js', './js/hal-staf.js', './js/hal-atur.js', './js/ai-setup.js', './js/app.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || /script\.google(usercontent)?\.com|accounts\.google\.com|googleapis\.com\/(?!css)/.test(url.href) && !/fonts\.googleapis\.com/.test(url.host)) return;   // API & login: langsung ke jaringan
  if (req.mode === 'navigate') { e.respondWith(fetch(req).then((r) => { const s = r.clone(); caches.open(VERSI).then((c) => c.put('./index.html', s)); return r; }).catch(() => caches.match('./index.html'))); return; }
  const sama = url.origin === self.location.origin, font = /fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (!sama && !font) return;
  e.respondWith(caches.open(VERSI).then((c) => c.match(req, { ignoreSearch: sama })).then((hit) => {
    const segar = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const s = r.clone(); caches.open(VERSI).then((c) => c.put(req, s)); } return r; }).catch(() => hit);
    return hit || segar;
  }));
});
