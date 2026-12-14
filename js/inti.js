/* inti.js — Fondasi frontend: utilitas, komponen UI, klien API, lapisan data (SWR + batch + prefetch), sesi, router instan, kerangka.
   Pola gas-scale-turbo2: satu klik ≤ 1 perjalanan jaringan; kembali ke menu = 0; setelah simpan data tidak pernah basi. */
'use strict';
var CFG = window.APP_CONFIG || {};
var DEMO = !CFG.GAS_URL || /TEMPEL|XXXX|contoh/i.test(CFG.GAS_URL);
var LOGO = './img/logo.png';

/* ============================== utilitas ============================== */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
var BLN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tgl(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + ' ' + BLN_PENDEK[+m[2] - 1] + ' ' + m[1] : (s || '-'); }
function tglWaktu(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); return m ? m[3] + ' ' + BLN_PENDEK[+m[2] - 1] + ' ' + m[1] + ', ' + m[4] + '.' + m[5] : tgl(s); }
function angka(n) { return (Number(n) || 0).toLocaleString('id-ID'); }
function des(n, d) { return (Number(n) || 0).toLocaleString('id-ID', { minimumFractionDigits: d === undefined ? 2 : d, maximumFractionDigits: d === undefined ? 2 : d }); }
function hariIni() { var d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 10); }
function sisaHari(t) { return Math.round((Date.parse(t + 'T00:00:00Z') - Date.parse(hariIni() + 'T00:00:00Z')) / 86400000); }
/** Nama panggilan: kata pertama yang bukan gelar (Dr., Prof., Ir., H., dst.). */
function namaDepan(n) { var k = String(n || '').trim().split(/\s+/).filter(function (x) { return !/^(dr|drs|dra|prof|ir|h|hj|apt|ns)\.?,?$/i.test(x); }); return k[0] || String(n || '').trim().split(/\s+/)[0] || ''; }
function inisial(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function unduh(nama, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function bacaBerkas(file) { return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = function () { gagal(new Error('Berkas tidak dapat dibaca.')); }; r.readAsDataURL(file); }); }
/** Perkecil foto dari kamera HP agar di bawah batas unggah (maks. sisi 1600 px, JPEG 82%). */
function perkecilGambar(file, maks) {
  return new Promise(function (ok) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var s = Math.min(1, (maks || 1600) / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      ok({ b64: c.toDataURL('image/jpeg', 0.82).split(',')[1], mime: 'image/jpeg', nama: file.name.replace(/\.\w+$/, '') + '.jpg' });
    };
    img.onerror = function () { URL.revokeObjectURL(url); bacaBerkas(file).then(function (b) { ok({ b64: b, mime: file.type, nama: file.name }); }); };
    img.src = url;
  });
}

/** Foto profil: persegi 512 px (dipotong dari tengah, sedikit ke atas agar wajah tetap masuk), JPEG; kualitas diturunkan sampai ≤ 150 KB. Berkas asli tidak diubah. */
function kompresFoto(file) {
  return new Promise(function (ok, gagal) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      URL.revokeObjectURL(url);
      var w = img.naturalWidth, h = img.naturalHeight, sisi = Math.min(w, h);
      if (sisi < 200) return gagal(new Error('Foto terlalu kecil. Gunakan foto minimal 200 × 200 piksel.'));
      var out = Math.min(512, sisi), c = document.createElement('canvas'), g; c.width = c.height = out; g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out, out);
      g.drawImage(img, (w - sisi) / 2, (h - sisi) * 0.3, sisi, sisi, 0, 0, out, out);
      var q = 0.9, data; do { data = c.toDataURL('image/jpeg', q); q -= 0.08; } while (data.length * 0.75 > 150 * 1024 && q > 0.4);
      var b64 = data.split(',')[1]; ok({ b64: b64, mime: 'image/jpeg', ukuran: Math.floor(b64.length * 0.75), url: data, sisi: out });
    };
    img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Foto tidak dapat dibaca. Coba foto lain (JPG, PNG, atau WebP).')); };
    img.src = url;
  });
}
/** Foto profil mahasiswa: diambil sekali per versi lalu disimpan di perangkat ini (localStorage, dihapus saat keluar). */
var Foto = {
  kunci: function () { return 'pb_foto_' + Sesi.uid; },
  simpanLokal: function (v, url) { try { localStorage.setItem(this.kunci(), JSON.stringify({ v: v, url: url })); } catch (e) { } },
  bersih: function () { try { localStorage.removeItem(this.kunci()); } catch (e) { } },
  /** cb(dataUrl) atau cb(null) bila belum ada foto. */
  ambil: function (me, cb) {
    if (!me || !me.foto) return cb(null);
    var c = null; try { c = JSON.parse(localStorage.getItem(this.kunci()) || 'null'); } catch (e) { }
    if (c && c.v === me.fotoV && /^data:image\//.test(c.url || '')) return cb(c.url);
    var self = this;
    Q('profil.foto', {}, { paksa: true }).then(function (r) {
      if (!r || !r.ada || !r.b64) return cb(null);
      var b64 = String(r.b64).replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
      var mime = String(r.mime || '').split(';')[0].trim().toLowerCase();
      if (mime === 'image/jpg') mime = 'image/jpeg';
      if (!/^image\/(jpeg|png|webp)$/.test(mime)) mime = /^iVBOR/.test(b64) ? 'image/png' : /^UklGR/.test(b64) ? 'image/webp' : (/^\/9j\//.test(b64) ? 'image/jpeg' : '');
      if (!mime) return cb(null);
      var url = 'data:' + mime + ';base64,' + b64; self.simpanLokal(r.v || me.fotoV || '', url); cb(url);
    }).catch(function (er) { if (window.console) console.warn('Foto profil gagal dimuat:', er && er.code, er && er.message); cb(null); });
  },
  taruh: function (el, url, nama) {
    if (!el) return; el.textContent = '';
    if (url) {
      var im = new Image(); im.alt = 'Foto profil ' + (nama || '');
      im.onerror = function () { el.textContent = inisial(nama); el.classList.remove('berfoto'); };
      im.src = url; el.appendChild(im); el.classList.add('berfoto');
    } else { el.textContent = inisial(nama); el.classList.remove('berfoto'); }
  },
  pasang: function (el, me) { if (!el || !me) return; this.ambil(me, function (url) { if (url) Foto.taruh(el, url, me.nama); }); }
};

/* ============================== komponen UI ============================== */
var STATUS_GAYA = { 'Draf': ['draf', 'file-text'], 'Menunggu Verifikasi': ['tunggu', 'clock'], 'Perlu Perbaikan': ['perbaikan', 'alert-circle'], 'Terverifikasi Petugas': ['verif', 'shield-check'], 'Disetujui': ['setuju', 'check-circle'], 'Ditolak': ['tolak', 'x-circle'] };
function chipStatus(s) { var g = STATUS_GAYA[s] || ['draf', 'info']; return '<span class="chip ' + g[0] + '" role="status">' + ik(g[1], 'sm') + esc(s) + '</span>'; }
function chipTingkat(t) { var k = /inter/i.test(t) ? 'internasional' : /nas/i.test(t) ? 'nasional' : 'regional'; return '<span class="chip ' + k + '">' + esc(k === 'regional' ? 'Provinsi/Wilayah' : k === 'nasional' ? 'Nasional' : 'Internasional') + '</span>'; }
function chipCapaian(c) { var k = /juara\s*1/i.test(c) ? 'kuning' : /juara\s*3/i.test(c) ? 'perbaikan' : /juara\s*2/i.test(c) ? '' : 'biru'; return '<span class="chip ' + k + '">' + ik(/juara\s*2/i.test(c) ? 'medal' : 'award', 'sm') + esc(/apresiasi/i.test(c) ? 'Apresiasi' : c) + '</span>'; }
function kosong(ikon, judul, teks, aksi) { return '<div class="kosong"><div class="bulat">' + ik(ikon, 'xl') + '</div><h3>' + esc(judul) + '</h3>' + (teks ? '<p>' + teks + '</p>' : '') + (aksi || '') + '</div>'; }
function kerangka(jenis) {
  var k = function (h) { return '<div class="skel" style="height:' + h + 'px"></div>'; };
  if (jenis === 'tabel') return '<div class="staf-isi">' + k(44) + '<div class="kartu kolom rapat">' + [1, 2, 3, 4, 5, 6].map(function () { return k(36); }).join('') + '</div></div>';
  if (jenis === 'dashboard') return '<div class="staf-isi">' + k(44) + '<div class="grid g6">' + [1, 2, 3, 4, 5, 6].map(function () { return k(96); }).join('') + '</div><div class="grid g1-md2">' + k(240) + k(240) + '</div></div>';
  if (jenis === 'mhs') return '<div class="mhs-isi polos">' + k(120) + '<div class="grid g2">' + k(84) + k(84) + k(84) + k(84) + '</div>' + k(80) + k(80) + '</div>';
  return '<div class="wadah" style="padding-top:24px;display:grid;gap:16px">' + k(180) + '<div class="grid g4">' + k(96) + k(96) + k(96) + k(96) + '</div>' + k(160) + '</div>';
}
var Muat = { n: 0, el: null,
  mulai: function () { this.n++; var e = this.el = this.el || $('#muat'); if (e && this.n === 1) { e.className = ''; void e.offsetWidth; e.className = 'jalan'; } },
  selesai: function () { this.n = Math.max(0, this.n - 1); var e = this.el; if (e && !this.n) { e.className = 'usai'; } } };
function toast(pesan, jenis, aksi) {
  var w = $('#toast'), t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.setAttribute('role', 'status');
  t.innerHTML = ik(jenis === 'ok' ? 'check-circle' : jenis === 'bad' ? 'alert-circle' : jenis === 'warn' ? 'alert-triangle' : 'info') + '<span>' + esc(pesan) + '</span>';
  if (aksi) { var b = document.createElement('button'); b.textContent = aksi.label; b.onclick = function () { t.remove(); aksi.fn(); }; t.appendChild(b); }
  w.appendChild(t); while (w.children.length > 3) w.firstChild.remove();
  setTimeout(function () { t.remove(); }, jenis === 'bad' ? 6000 : 3600);
}
/** modal({ judul, isi, kaki, kelas }) → { el, isi, tutup }. Di HP tampil sebagai lembar bawah. */
function modal(o) {
  var l = document.createElement('div'); l.className = 'modal-latar';
  l.innerHTML = '<div class="modal ' + (o.kelas || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="modal-kepala"><h2 class="t-h2">' + esc(o.judul) + '</h2><button class="btn netral ikon kecil" data-tutup aria-label="Tutup">' + ik('x') + '</button></div><div class="modal-isi"></div>' + (o.kaki ? '<div class="modal-kaki">' + o.kaki + '</div>' : '') + '</div>';
  var isi = $('.modal-isi', l); if (typeof o.isi === 'string') isi.innerHTML = o.isi; else if (o.isi) isi.appendChild(o.isi);
  var sebelum = document.activeElement, m = { el: l, isi: isi, tutup: function () { l.remove(); document.removeEventListener('keydown', esk); if (sebelum && sebelum.focus) sebelum.focus(); if (o.saatTutup) o.saatTutup(); } };
  function esk(e) { if (e.key === 'Escape') m.tutup(); }
  l.addEventListener('mousedown', function (e) { if (e.target === l && !o.kunci) m.tutup(); });
  l.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]')) m.tutup(); });
  document.addEventListener('keydown', esk); document.body.appendChild(l);
  var f = $('input:not([type=hidden]),select,textarea,button:not([data-tutup])', isi) || $('[data-tutup]', l); if (f && !o.tanpaFokus) setTimeout(function () { f.focus(); }, 30);
  return m;
}
/** konfirmasi(html, { judul, ok, bahaya, catatan:{label, wajib, placeholder}, centang:{label, nilai, wajib, pesan} }) → Promise<false | true | {catatan, centang}> */
function konfirmasi(html, o) {
  o = o || {};
  return new Promise(function (res) {
    var wajibCx = !!(o.centang && o.centang.wajib);
    var extra = (o.catatan ? '<label class="field"><span>' + esc(o.catatan.label) + (o.catatan.wajib ? '' : ' <span class="opsional">(opsional)</span>') + '</span><textarea class="input" data-ct placeholder="' + esc(o.catatan.placeholder || '') + '"></textarea><span class="galat" data-ctg hidden></span></label>' : '') +
      (o.centang ? '<div class="kolom xs"><label class="baris atas" style="cursor:pointer"><input type="checkbox" class="cek" style="flex-shrink:0;margin-top:2px" data-cx ' + (o.centang.nilai ? 'checked' : '') + '> <span class="t-sm">' + esc(o.centang.label) + '</span></label>' + (wajibCx ? '<span class="galat" data-cxg hidden></span>' : '') + '</div>' : '');
    var selesai = false, m = modal({ judul: o.judul || 'Konfirmasi', isi: '<div>' + html + '</div>' + extra, kaki: '<button class="btn netral" data-t>Batal</button><button class="btn ' + (o.bahaya ? 'bahaya' : '') + '" data-y' + (wajibCx && !o.centang.nilai ? ' disabled' : '') + '>' + esc(o.ok || 'Ya, Lanjutkan') + '</button>', saatTutup: function () { if (!selesai) res(false); } });
    var btnY = $('[data-y]', m.el), cxEl = $('[data-cx]', m.el);
    if (wajibCx && cxEl) {
      cxEl.addEventListener('change', function () {
        btnY.disabled = !cxEl.checked;
        var gx = $('[data-cxg]', m.el); if (gx && cxEl.checked) gx.hidden = true;
      });
    }
    $('[data-t]', m.el).onclick = function () { m.tutup(); };
    btnY.onclick = function () {
      var ct = $('[data-ct]', m.el), cx = $('[data-cx]', m.el), v = ct ? ct.value.trim() : '';
      if (o.catatan && o.catatan.wajib && v.length < 5) { var g = $('[data-ctg]', m.el); g.hidden = false; g.textContent = 'Tulis catatan minimal 5 huruf.'; ct.classList.add('salah'); ct.focus(); return; }
      if (wajibCx && (!cx || !cx.checked)) { var gx = $('[data-cxg]', m.el); if (gx) { gx.hidden = false; gx.textContent = o.centang.pesan || 'Centang pernyataan persetujuan terlebih dahulu.'; } if (cx) cx.focus(); return; }
      selesai = true; m.tutup(); res(o.catatan || o.centang ? { catatan: v, centang: cx ? cx.checked : false } : true);
    };
  });
}
/** Tombol sibuk: cegah klik ganda + umpan balik seketika. */
function sibuk(btn, janji) {
  if (!btn) return janji; var h = btn.innerHTML; btn.classList.add('sibuk'); btn.setAttribute('aria-busy', 'true');
  var pulih = function () { btn.classList.remove('sibuk'); btn.removeAttribute('aria-busy'); btn.innerHTML = h; };
  return janji.then(function (r) { pulih(); return r; }, function (e) { pulih(); throw e; });
}
function galat(er) { toast((er && er.message) || 'Terjadi kesalahan.', 'bad'); }

/* ---------- form ---------- */
var F = {
  atr: function (o) { return (o.wajib ? ' required' : '') + (o.readonly ? ' readonly' : '') + (o.maks ? ' maxlength="' + o.maks + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + (o.auto ? ' autocomplete="' + o.auto + '"' : ' autocomplete="off"'); },
  bungkus: function (name, label, isi, o) { return '<label class="field ' + (o.kelas || '') + '" data-f="' + name + '"><span>' + esc(label) + (o.wajib === false ? ' <span class="opsional">(opsional)</span>' : '') + '</span>' + isi + (o.hint ? '<span class="hint">' + o.hint + '</span>' : '') + '<span class="galat" hidden></span></label>'; },
  teks: function (name, label, o) { o = o || {}; var inp = '<input class="input ' + (o.tabular ? 'tabular ' : '') + (o.kelasInput || '') + '" name="' + name + '" type="' + (o.type || 'text') + '" value="' + esc(o.value) + '"' + this.atr(o) + '>'; return this.bungkus(name, label, o.ikon ? '<div class="dgn-ikon">' + ik(o.ikon) + inp + '</div>' : inp, o); },
  area: function (name, label, o) { o = o || {}; return this.bungkus(name, label, '<textarea class="input" name="' + name + '"' + this.atr(o) + '>' + esc(o.value) + '</textarea>', o); },
  pilih: function (name, label, daftar, o) {
    o = o || {}; var ops = (o.kosong === false ? '' : '<option value="">' + esc(o.kosong || 'Pilih…') + '</option>') + daftar.map(function (d) { var v = typeof d === 'object' ? d.v : d, t = typeof d === 'object' ? d.t : d; return '<option value="' + esc(v) + '"' + (String(v) === String(o.value == null ? '' : o.value) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('');
    return this.bungkus(name, label, '<select class="input" name="' + name + '"' + (o.wajib ? ' required' : '') + '>' + ops + '</select>', o);
  },
  radio: function (name, label, daftar, o) { o = o || {}; return '<div class="field ' + (o.kelas || '') + '" data-f="' + name + '" role="radiogroup" aria-label="' + esc(label) + '"><span>' + esc(label) + '</span><div class="pilihan">' + daftar.map(function (d) { return '<label><input type="radio" name="' + name + '" value="' + esc(d) + '"' + (d === o.value ? ' checked' : '') + '>' + esc(d) + '</label>'; }).join('') + '</div>' + (o.hint ? '<span class="hint">' + o.hint + '</span>' : '') + '<span class="galat" hidden></span></div>'; },
  ambil: function (root) { var o = {}; $$('input[name],select[name],textarea[name]', root).forEach(function (e) { if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; else if (!(e.name in o)) o[e.name] = ''; } else if (e.type === 'checkbox') o[e.name] = e.checked; else o[e.name] = e.value.trim(); }); return o; },
  bersih: function (root) { $$('.salah', root).forEach(function (e) { e.classList.remove('salah'); }); $$('.galat', root).forEach(function (e) { e.hidden = true; }); },
  /** Tampilkan galat per kolom; kembalikan elemen pertama yang salah. */
  galat: function (root, fields) {
    this.bersih(root); var pertama = null;
    Object.keys(fields || {}).forEach(function (k) {
      var w = $('[data-f="' + k + '"]', root); if (!w) return;
      var g = $('.galat', w), inp = $('.input,.unggah', w); if (g) { g.hidden = false; g.textContent = fields[k]; } if (inp) inp.classList.add('salah'); if (!pertama) pertama = w;
    });
    if (pertama) { pertama.scrollIntoView({ block: 'center', behavior: 'smooth' }); var i = $('input,select,textarea', pertama); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 250); }
    return pertama;
  }
};
/** Dropdown bertingkat Fakultas → Program Studi (jenjang terisi otomatis). */
function pilihFakProdi(root, namaFak, namaProdi, namaJenjang) {
  var ref = (Sesi.boot && Sesi.boot.ref.fakultas) || [], sf = $('[name="' + namaFak + '"]', root), sp = $('[name="' + namaProdi + '"]', root), sj = namaJenjang && $('[name="' + namaJenjang + '"]', root);
  if (!sf || !sp) return;
  function isi() {
    var f = ref.filter(function (x) { return x.nama === sf.value; })[0], kini = sp.value || sp.getAttribute('data-v') || '';
    sp.innerHTML = '<option value="">' + (f ? 'Pilih program studi…' : 'Pilih fakultas dulu') + '</option>' + (f ? f.prodi.map(function (p) { return '<option value="' + esc(p.nama) + '" data-j="' + esc(p.jenjang) + '"' + (p.nama === kini ? ' selected' : '') + '>' + esc(p.nama) + ' (' + esc(p.jenjang) + ')</option>'; }).join('') : '');
    if (kini && f && !f.prodi.some(function (p) { return p.nama === kini; })) sp.insertAdjacentHTML('beforeend', '<option value="' + esc(kini) + '" selected>' + esc(kini) + '</option>');
    setJ();
  }
  function setJ() { if (sj) { var o = sp.options[sp.selectedIndex]; sj.value = (o && o.getAttribute('data-j')) || sj.value || ''; } }
  sf.addEventListener('change', function () { sp.setAttribute('data-v', ''); sp.value = ''; isi(); }); sp.addEventListener('change', setJ); isi();
}
function opsiFakultas() { return ((Sesi.boot && Sesi.boot.ref.fakultas) || []).map(function (f) { return f.nama; }); }
function kodeFak(nama) { var f = ((Sesi.boot && Sesi.boot.ref.fakultas) || (Publik.data && Publik.data.fakultas) || []).filter(function (x) { return x.nama === nama || x.kode === nama; })[0]; return f ? f.kode : (nama || '-'); }

/* ============================== klien API ============================== */
var BACA = {}, NETRAL = {};
'auth.boot publik.boot rekap.unit prestasi.daftar prestasi.detail dikti.daftar kompetisi.daftar kompetisi.kelola kandidat.daftar mhs.daftar atur.data notif.data log.daftar dok.cek berkas.ambil profil.foto migrasi.baca ai.list ai.katalog ai.model'.split(' ').forEach(function (a) { BACA[a] = 1; });
'berkas.unggah berkas.poster notif.kuras notif.tes ekspor.sheets ai.uji atur.pemicu'.split(' ').forEach(function (a) { NETRAL[a] = 1; });
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload = Object.assign({}, req.payload, { _sesudah: o.sesudah });
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif(action);
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && !/^auth\.(google|darurat|masukOtp|daftarOtp)$/.test(action)) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && !NETRAL[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
  },
  _kirim: function (req, o, coba) {
    var self = this;
    if (DEMO) return Demo.kirim(req);
    var ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },      // simple request: TANPA preflight CORS
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.aturPutus(false);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.aturPutus(true);                                                                              // TULIS tidak pernah diulang saat jaringan putus
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /tidak valid/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa koneksi internet.'));
      });
  },
  aturPutus: function (v) { if (this.putus !== v) { this.putus = v; Shell.spanduk(); } },
  hangatkan: function (lingkup) {
    if (DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
/** Antrean notifikasi dikuras diam-diam setelah respons (OTP: segera; lainnya: debounce 600 ms). */
var _kuras = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);
function kurasNotif(aksi) { if (/^auth\./.test(aksi)) API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); else _kuras(); }

/* ============================== lapisan data: SWR + dedupe + epoch + batcher + prefetch ============================== */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  /** BACA: kembalikan cache seketika, revalidasi di latar bila basi. Setelah TULIS: wajib ambil baru. */
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  _jaringan: function (a, p, k, latar, paksa) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, paksa ? Object.assign({}, p, { _fresh: true }) : p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;                                  // hasil latar dari sebelum TULIS: buang
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  /** Penggabung: semua baca pada tik yang sama → 1 'batch' (maks. 10). */
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
          paket.forEach(function (j, i) {
            var r = hasil[i] || {};
            if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
            if (r.ok) j.ok(r.data);
            else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
          });
        }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  /** TULIS: semua cache ditandai wajib-ambil-baru; hasil _sesudah langsung mengisi cache (0 panggilan tambahan). */
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  isi: function (a, p, d) { this.c[this.kunci(a, p)] = { d: d, t: Date.now(), h: hashData(d) }; },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++; try { Object.keys(sessionStorage).forEach(function (k) { if (/^(swr_|boot_)/.test(k)) sessionStorage.removeItem(k); }); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if ((!self.c[k] || self.c[k].tulis) && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  /** F5 tidak memulai dari nol: 30 entri terbaru per pengguna di sessionStorage (tanpa berkas & tanpa detail ber-NIK). */
  simpanSesi: debounce(function () {
    try { var o = {}; Object.keys(Data.c).filter(function (k) { return !/^(berkas\.|profil\.foto|prestasi\.detail|migrasi\.)/.test(k); }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; });
      sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { }
  }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; delete o[k].tulis; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }        // baca
function T(a, p, o) { return API.panggil(a, p, o); }       // tulis

/* ============================== sesi ============================== */
var Sesi = {
  uid: 'publik', me: null, boot: null,
  mulai: function () { try { var t = localStorage.getItem('pb_token'), me = JSON.parse(localStorage.getItem('pb_me') || 'null'); if (t && me) { API.token = t; this.me = me; this.uid = me.id; } } catch (e) { } },
  simpan: function (token, me) { API.token = token; this.me = me; this.uid = me.id; try { localStorage.setItem('pb_token', token); localStorage.setItem('pb_me', JSON.stringify({ id: me.id, peran: me.peran, nama: me.nama })); } catch (e) { } },
  simpanToken: function (t) { try { localStorage.setItem('pb_token', t); } catch (e) { } },
  terapkanBoot: function (b) { this.boot = b; this.me = b.me; if (b && b.tema && window.Tema) Tema.terapkan(b.tema); try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  muatBoot: function () { var self = this; return Q('auth.boot', {}).then(function (b) { self.terapkanBoot(b); return b; }); },
  staf: function () { return !!this.me && this.me.peran !== 'MH'; },
  pimpinan: function () { return !!this.me && (this.me.peran === 'SA' || this.me.peran === 'AD'); },
  rumah: function () { return !this.me ? '#/' : this.me.peran === 'MH' ? '#/m' : '#/s'; },
  hapus: function () { Data.hapusSemua(); API.token = ''; this.me = null; this.boot = null; this.uid = 'publik'; HST = {}; try { localStorage.removeItem('pb_token'); localStorage.removeItem('pb_me'); Object.keys(localStorage).forEach(function (k) { if (/^pb_foto_/.test(k)) localStorage.removeItem(k); }); } catch (e) { } },
  keluar: function () { this.hapus(); Shell.tata = ''; location.hash = '#/masuk'; toast('Anda sudah keluar.', 'ok'); },
  berakhir: function (pesan) { if (!this.me) return; this.hapus(); Shell.tata = ''; toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'warn'); location.hash = '#/masuk'; }
};

/* ============================== router instan ============================== */
var Halaman = {}, HST = {};
var Router = {
  seq: 0, kini: null,
  daftar: function (id, def) { def.id = id; Halaman[id] = def; },
  urai: function () {
    var h = location.hash.replace(/^#\/?/, ''), bagian = h.split('?'), jalur = bagian[0].replace(/\/+$/, ''), q = {};
    (bagian[1] || '').split('&').forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='); q[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1)); });
    var seg = jalur.split('/'), id = '', arg = '';
    for (var n = seg.length; n >= 0; n--) { var c = seg.slice(0, n).join('/'); if (Halaman[c]) { id = c; arg = seg.slice(n).join('/'); break; } }
    return { id: id, arg: arg, q: q, jalur: jalur };
  },
  ke: function (hash) { if (location.hash === hash) this.tampilkan(); else location.hash = hash; },
  tampilkan: function (o) {
    o = o || {}; var r = this.urai(), def = Halaman[r.id], self = this;
    if (!def) { location.replace('#/'); return; }
    if (def.tata === 'mhs' && !(Sesi.me && Sesi.me.peran === 'MH')) { location.replace(Sesi.me ? Sesi.rumah() : '#/masuk'); return; }
    if (def.tata === 'staf' && !Sesi.staf()) { location.replace(Sesi.me ? Sesi.rumah() : '#/masuk'); return; }
    if (def.tata === 'auth' && Sesi.me && !def.bebas) { location.replace(Sesi.rumah()); return; }
    var seq = ++this.seq, wadah = Shell.pasang(def.tata, r.id), selesai = false, nanti = [];
    var el = document.createElement('div'); el.className = 'isi-hal';
    var ctx = { el: el, q: r.q, arg: r.arg, id: r.id, st: (HST[r.id] = HST[r.id] || {}), basi: function () { return seq !== self.seq; }, nanti: function (fn) { nanti.push(fn); },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest ? e.target.closest(sel) : null; if (t && el.contains(t)) fn(e, t); }); },
      muatUlang: function () { self.muatUlang(); } };
    this.kini = { id: r.id, def: def, hash: location.hash };
    var sk = setTimeout(function () { if (seq === self.seq && !selesai && !o.diam) wadah.innerHTML = kerangka(def.kerangka); }, 90);      // skeleton hanya bila > 90 ms
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      selesai = true; clearTimeout(sk); if (seq !== self.seq) return;
      var gulir = o.diam ? window.scrollY : 0;
      wadah.replaceChildren(el); wadah.classList.remove('memuat-ulang');
      if (o.diam) window.scrollTo(0, gulir); else window.scrollTo(0, 0);
      document.title = (def.judul ? def.judul + ' — ' : '') + 'Portal Mahasiswa Berprestasi Unsri';
      nanti.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    }, function (er) {
      selesai = true; clearTimeout(sk); if (seq !== self.seq) return; wadah.classList.remove('memuat-ulang');
      if (er && er.code === 'AUTH_REQUIRED') return;
      console.error(er);
      wadah.innerHTML = '<div class="isi-hal">' + kosong(API.putus ? 'wifi-off' : 'alert-triangle', API.putus ? 'Tidak ada koneksi' : 'Halaman gagal dimuat', esc((er && er.message) || 'Terjadi kesalahan.'), '<button class="btn" id="cobaLagi">' + ik('refresh') + 'Coba Lagi</button>') + '</div>';
      var b = $('#cobaLagi'); if (b) b.onclick = function () { self.tampilkan(); };
    });
  },
  /** Data latar berubah → render ulang tanpa kedip (posisi gulir tetap). Dilewati bila pengguna sedang mengetik / ada dialog. */
  segarkanDiam: debounce(function () {
    var k = Router.kini; if (!k || k.def.tanpaSegar || $('.modal-latar')) return;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $('#isi') && $('#isi').contains(a)) return;
    Router.tampilkan({ diam: true });
  }, 120),
  muatUlang: function () { var w = $('#isi'); if (w) w.classList.add('memuat-ulang'); this.tampilkan({ diam: true }); }
};

/* ============================== kerangka (shell) ============================== */
var Shell = {
  tata: '',
  pasang: function (tata, id) {
    var app = $('#app');
    if (this.tata !== tata) {
      this.tata = tata;
      if (tata === 'publik') app.innerHTML = '<header class="nav-publik"><div class="wadah"><a class="merek" href="#/"><img src="' + LOGO + '" alt="Logo Universitas Sriwijaya"><span><b>Portal Mahasiswa Berprestasi</b><small>Universitas Sriwijaya</small></span></a>' +
        '<nav aria-label="Navigasi Publik"><a href="#/" data-n="">Beranda</a><a href="#/galeri" data-n="galeri">Galeri Prestasi</a><a href="#/kompetisi" data-n="kompetisi">Info Kompetisi</a></nav>' +
        '<div class="nav-aksi"><button type="button" class="pasang-mini" id="btnPasang" hidden aria-label="Pasang aplikasi di perangkat ini">' + ik('download', 'sm') + '<span>Pasang Aplikasi</span></button><a class="btn aksen kecil nav-masuk" href="' + (Sesi.me ? Sesi.rumah() : '#/masuk') + '">' + ik(Sesi.me ? 'layout-dashboard' : 'log-in', 'sm') + (Sesi.me ? 'Dashboard' : 'Masuk') + '</a></div></div></header>' +
        '<main id="isi" style="min-height:70vh"></main><footer class="kaki"><div class="wadah kaki-baris"><p class="t-cap muted">© ' + hariIni().slice(0, 4) + ' Direktorat Kemahasiswaan Universitas Sriwijaya</p><button type="button" class="btn netral kecil pasang-kaki" id="btnPasangKaki" hidden>' + ik('download', 'sm') + 'Pasang Aplikasi</button></div></footer>' +
        '<nav class="tab-publik" aria-label="Navigasi"><a href="#/" data-n="">' + ik('home') + 'Beranda</a><a href="#/galeri" data-n="galeri">' + ik('trophy') + 'Galeri</a><a href="#/kompetisi" data-n="kompetisi">' + ik('calendar') + 'Kompetisi</a><a href="' + (Sesi.me ? Sesi.rumah() : '#/masuk') + '" data-n="masuk">' + ik(Sesi.me ? 'layout-dashboard' : 'log-in') + (Sesi.me ? 'Dashboard' : 'Masuk') + '</a></nav>';
      else if (tata === 'auth') app.innerHTML = '<div class="auth"><div id="isi" style="display:contents"></div></div>';
      else if (tata === 'mhs') app.innerHTML = '<div class="mhs"><div id="isi" style="display:contents"></div><nav class="nav-bawah" aria-label="Navigasi Mahasiswa"><a href="#/m" data-n="m">' + ik('home') + 'Beranda</a><a href="#/m/prestasi" data-n="m/prestasi">' + ik('award') + 'Prestasi</a>' +
        '<a class="fab" href="#/m/ajukan" aria-label="Ajukan Prestasi"><span>' + ik('plus', 'lg') + '</span>Ajukan</a><a href="#/m/kompetisi" data-n="m/kompetisi">' + ik('calendar') + 'Kompetisi</a><a href="#/m/profil" data-n="m/profil">' + ik('user') + 'Profil</a></nav></div>';
      else if (tata === 'staf') { app.innerHTML = '<div class="staf"><aside class="sisi" id="sisi"></aside><div class="staf-utama"><div id="isi" style="display:contents"></div></div><nav class="nav-staf" aria-label="Navigasi Staf" id="navStaf"></nav></div>'; this.gambarMenu(); }
      this.spanduk(); if (window.PWA) PWA.tombol();
    }
    $$('[data-n]', app).forEach(function (a) { var n = a.getAttribute('data-n'), aktif = n === id || (n && id.indexOf(n + '/') === 0 && n !== 's' && n !== 'm') || (n === 's/prestasi' && id === 's/detail') || (n === 'm/prestasi' && id === 'm/detail'); a.classList.toggle('aktif', aktif); if (aktif) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    return $('#isi');
  },
  menuHtml: function () {
    var b = Sesi.boot || { menu: [], badge: {} };
    return b.menu.map(function (m) { var n = m.badge ? b.badge[m.badge] : 0; return '<a href="#/' + m.id + '" data-n="' + m.id + '">' + ik(m.ikon) + '<span>' + esc(m.label) + '</span>' + (n ? '<span class="hit">' + n + '</span>' : '') + '</a>'; }).join('');
  },
  gambarMenu: function () {
    var s = $('#sisi'), n = $('#navStaf'), b = Sesi.boot || { badge: {} }; if (!s) return;
    s.innerHTML = '<div><a class="merek" href="#/s"><img src="' + LOGO + '" alt="Logo Unsri"><span><b>Portal Mahasiswa Berprestasi</b><small>Ditmawa Unsri</small></span></a><nav aria-label="Navigasi Staf">' + this.menuHtml() + '</nav></div>' +
      '<div class="sisi-kaki"><a class="btn kecil" style="background:rgba(255,255,255,.12);background-image:none;color:#fff;box-shadow:none;justify-content:flex-start" href="#/">' + ik('globe') + 'Halaman Publik</a><button class="btn bahaya-halus kecil" style="justify-content:flex-start" data-keluar>' + ik('log-out') + 'Keluar</button></div>';
    n.innerHTML = '<a href="#/s" data-n="s">' + ik('layout-dashboard') + 'Dashboard</a><a href="#/s/verifikasi" data-n="s/verifikasi">' + ik('clipboard-check') + 'Verifikasi' + (b.badge.antre ? '<span class="titik-hit">' + b.badge.antre + '</span>' : '') + '</a><a href="#/s/rekap" data-n="s/rekap">' + ik('file-spreadsheet') + 'Rekap</a><button type="button" data-laci>' + ik('menu') + 'Menu</button>';
    var k = Router.kini; if (k) $$('[data-n]', $('#app')).forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-n') === k.id); });
  },
  laci: function () {
    var l = document.createElement('div'); l.innerHTML = '<div class="laci-latar"></div><aside class="laci"><div><a class="merek" href="#/s" style="margin-bottom:16px"><img src="' + LOGO + '" alt=""><span><b>Portal Mahasiswa Berprestasi</b><small>' + esc((Sesi.me || {}).nama) + ' · ' + esc((Sesi.me || {}).peranLabel || '') + '</small></span></a><nav>' + this.menuHtml() + '</nav></div>' +
      '<div class="sisi-kaki"><a class="btn kecil" style="background:rgba(255,255,255,.12);background-image:none;color:#fff;box-shadow:none" href="#/">' + ik('globe') + 'Halaman Publik</a><button class="btn bahaya-halus kecil" data-keluar>' + ik('log-out') + 'Keluar</button></div></aside>';
    document.body.appendChild(l); var k = Router.kini; $$('[data-n]', l).forEach(function (a) { a.classList.toggle('aktif', !!k && a.getAttribute('data-n') === k.id); });
    l.addEventListener('click', function (e) { if (e.target.closest('a,[data-keluar],.laci-latar')) l.remove(); });
  },
  /** Spanduk status: mode demo, mode uji OTP (staf), koneksi putus. */
  spanduk: function () {
    var w = $('#spanduk'); if (!w) return; var h = '';
    if (API.putus) h += '<div class="spanduk putus">' + ik('wifi-off', 'sm') + 'Koneksi terputus. Data yang tampil mungkin belum terbaru; perubahan tidak dikirim sampai tersambung lagi.</div>';
    if (DEMO) h += '<div class="spanduk demo">' + ik('sparkles', 'sm') + 'Mode demo — data contoh tersimpan di peramban ini saja. Isi js/config.js dengan URL Apps Script untuk memakai data sungguhan.</div>';
    else if (Sesi.staf() && Sesi.boot && Sesi.boot.setelan.OTP_UJI === 'YA') h += '<div class="spanduk">' + ik('alert-triangle', 'sm') + 'Mode uji OTP aktif: kode tampil di layar tanpa WhatsApp. Matikan di Pengaturan → Integrasi sebelum dipakai mahasiswa.</div>';
    w.innerHTML = h;
  }
};
document.addEventListener('click', function (e) {
  if (e.target.closest('[data-keluar]')) { konfirmasi('Keluar dari akun <b>' + esc((Sesi.me || {}).nama) + '</b>?', { ok: 'Keluar', judul: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); }
  else if (e.target.closest('[data-laci]')) Shell.laci();
  else if (e.target.closest('[data-kembali]')) { e.preventDefault(); if (history.length > 1) history.back(); else location.hash = Sesi.rumah(); }
});
/* Niat: kursor/jari/fokus pada tautan menu → ambil datanya lebih dulu (selisih 100–300 ms sebelum klik). */
var _niat = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
    var h = a.getAttribute('href').replace(/^#\/?/, '').split('?')[0], id = '', seg = h.split('/');
    for (var n = seg.length; n >= 0; n--) { var c = seg.slice(0, n).join('/'); if (Halaman[c]) { id = c; break; } }
    var d = Halaman[id]; if (!d || !d.muat || Date.now() - (_niat[h] || 0) < 30000) return;
    if ((d.tata === 'staf' && !Sesi.staf()) || (d.tata === 'mhs' && !(Sesi.me && Sesi.me.peran === 'MH'))) return;
    _niat[h] = Date.now(); try { Data.prefetch(d.muat({}, seg.slice(id ? id.split('/').length : 0).join('/')), true); } catch (x) { }
  }, { passive: true });
});
/** Buka berkas bukti (PDF/gambar) dari Drive lewat API ber-RBAC. */
function bukaBerkas(prestasiId, fileId, btn) {
  var jendela = null;
  return sibuk(btn, Q('berkas.ambil', { prestasiId: prestasiId, fileId: fileId }, { ttl: 600000 })).then(function (f) {
    var bin = atob(f.b64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([u8], { type: f.mime })), gambar = /^image\//.test(f.mime);
    var m = modal({ judul: f.nama, kelas: 'penuh', isi: gambar ? '<img src="' + url + '" alt="' + esc(f.nama) + '" style="max-width:100%;border-radius:12px;margin:0 auto">' : '<iframe src="' + url + '" title="' + esc(f.nama) + '" style="width:100%;height:70vh;border:1px solid var(--line);border-radius:12px"></iframe>',
      kaki: '<a class="btn netral" href="' + url + '" target="_blank" rel="noopener">' + ik('external-link') + 'Buka di Tab Baru</a><a class="btn" href="' + url + '" download="' + esc(f.nama) + '">' + ik('download') + 'Unduh</a>', saatTutup: function () { setTimeout(function () { URL.revokeObjectURL(url); }, 60000); } });
    return m;
  }).catch(galat);
}
