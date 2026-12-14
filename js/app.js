/* app.js — Titik mulai: PWA (service worker + tombol pasang), boot tanpa menunggu, prefetch, polling adaptif. */
'use strict';
var PWA = {
  prompt: null,
  tombol: function () {
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone, mandiri = window.matchMedia && matchMedia('(display-mode: standalone)').matches;
    $$('#btnPasang, #pasangApp, #btnPasangKaki').forEach(function (b) {
      b.hidden = mandiri || !(PWA.prompt || ios);
      b.onclick = function () {
        if (PWA.prompt) { PWA.prompt.prompt(); PWA.prompt.userChoice.then(function (c) { if (c.outcome === 'accepted') { PWA.prompt = null; PWA.tombol(); } }); }
        else modal({ judul: 'Pasang di iPhone / iPad', isi: '<ol style="margin:0;padding-left:20px;display:grid;gap:8px"><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambahkan ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol>', kaki: '<button class="btn" data-tutup>Mengerti</button>' });
      };
    });
  }
};
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA.prompt = e; PWA.tombol(); });
window.addEventListener('appinstalled', function () { PWA.prompt = null; PWA.tombol(); toast('Aplikasi terpasang di perangkat ini.', 'ok'); });
window.addEventListener('online', function () { API.aturPutus(false); Router.segarkanDiam(); });
window.addEventListener('offline', function () { API.aturPutus(true); });

/** Setelah masuk: ambil lebih dulu data menu yang hampir pasti dibuka (saat peramban menganggur). */
function setelahMasuk() {
  if (!Sesi.me) return;
  var ids = Sesi.me.peran === 'MH' ? ['m/prestasi', 'm/kompetisi'] : ['s/verifikasi', 's/prestasi', 's/dikti', 's/rekap'];
  Data.prefetch(ids.reduce(function (a, id) { var d = Halaman[id]; return d && d.muat ? a.concat(d.muat({}, '')) : a; }, []));
}
/* Polling adaptif: hanya saat tab terlihat; 60 dtk saat aktif, 180 dtk bila diam > 2 menit. */
var _aktifTerakhir = Date.now(), _pollTerakhir = Date.now();
['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { window.addEventListener(ev, function () { _aktifTerakhir = Date.now(); }, { passive: true }); });
setInterval(function () {
  if (!Sesi.me || document.visibilityState !== 'visible' || API.putus) return;
  var jedaPoll = Date.now() - _aktifTerakhir > 120000 ? 180000 : 60000; if (Date.now() - _pollTerakhir < jedaPoll) return; _pollTerakhir = Date.now();
  if (Sesi.me.peran === 'MH') Data._jaringan('prestasi.daftar', {}, Data.kunci('prestasi.daftar', {}), true);
  else API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
    if (!Sesi.boot || hashData(b.badge) === hashData(Sesi.boot.badge)) return;
    Sesi.terapkanBoot(b); Data.isi('auth.boot', {}, b); Shell.gambarMenu(); Object.keys(Data.c).forEach(function (k) { Data.c[k].basi = true; }); Router.segarkanDiam();
  }).catch(function () { });
}, 15000);

function muatSkrip(daftar) { return daftar.reduce(function (p, src) { return p.then(function () { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); }); }, Promise.resolve()); }

(function mulai() {
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-muat-ulang]')) location.reload(); });   // pengganti onclick inline (CSP)
  Sesi.mulai(); Publik.pulih();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/claude|anthropic/.test(location.hostname)) window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
  window.addEventListener('hashchange', function () { Router.tampilkan(); });
  var V = '?v=' + APP.VERSI;
  var skripDemo = ['L_Inti', 'L_Auth', 'L_Prestasi', 'L_Data', 'L_Atur', 'benih', 'demo'].map(function (n) { return './js/demo/' + n + '.js' + V; });
  var siap = DEMO ? muatSkrip(skripDemo) : Promise.resolve();
  if (DEMO && window.caches && 'serviceWorker' in navigator) navigator.serviceWorker.ready.then(function () { return caches.keys(); }).then(function (ks) {   // mode demo juga bisa dibuka offline
    var k = ks.filter(function (x) { return /^pb-/.test(x); })[0]; if (k) return caches.open(k).then(function (c) { return c.addAll(skripDemo); });
  }).catch(function () { });
  siap.then(function () {
    if (!location.hash || location.hash === '#') { history.replaceState(null, '', Sesi.me ? Sesi.rumah() : '#/'); }
    if (!Sesi.me) { Router.tampilkan(); API.hangatkan('publik'); return; }
    var bootLama = Sesi.bootTersimpan();
    if (bootLama) {                                                   // F5 dengan sesi aktif: 0 menunggu
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Router.tampilkan();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        Data.isi('auth.boot', {}, b);
        if (hashData(b) !== hashData(bootLama)) {
          Sesi.terapkanBoot(b); Shell.gambarMenu(); Shell.spanduk();
          var av = $('.avatar'), bs = $('#fotoSimpan'), bh = $('#fotoHapus');
          if (av && (!bs || bs.hidden) && b.me && b.me.peran === 'MH' && (!bootLama.me || b.me.foto !== bootLama.me.foto || b.me.fotoV !== bootLama.me.fotoV)) {
            if (b.me.foto) { Foto.pasang(av, b.me); if (bh) bh.hidden = false; }
            else { Foto.bersih(); Foto.taruh(av, '', b.me.nama); if (bh) bh.hidden = true; }
          }
        }
      }).catch(function () { });
    } else {                                                          // buka aplikasi dengan sesi tersimpan: boot + data halaman dalam 1 batch
      var r = Router.urai(), def = Halaman[r.id];
      if (def && def.muat && ((def.tata === 'staf' && Sesi.staf()) || (def.tata === 'mhs' && Sesi.me.peran === 'MH'))) { try { Data.prefetch(def.muat(r.q, r.arg), true); } catch (e) { } }
      $('#app').innerHTML = kerangka(Sesi.staf() ? 'dashboard' : 'mhs');
      Sesi.muatBoot().then(function () { Router.tampilkan(); }, function (er) { if (er.code === 'AUTH_REQUIRED') return; $('#app').innerHTML = kosong('wifi-off', 'Tidak dapat terhubung ke server', esc(er.message), '<button class="btn" data-muat-ulang>Coba Lagi</button>'); });
    }
    setelahMasuk();
  }).catch(function (e) { console.error(e); $('#app').innerHTML = kosong('alert-triangle', 'Aplikasi gagal dimuat', esc(e.message), '<button class="btn" data-muat-ulang>Muat Ulang</button>'); });
})();
