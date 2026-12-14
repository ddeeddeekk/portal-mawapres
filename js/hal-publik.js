/* hal-publik.js — Halaman publik (beranda, galeri & Hall of Fame, info kompetisi, cek dokumen) serta login & pendaftaran. */
'use strict';
var Publik = {
  data: null,
  muat: function () { return [['publik.boot', {}]]; },
  ambil: function () { return Q('publik.boot', {}).then(function (d) { Publik.data = d; if (d && d.konfig && d.konfig.tema && window.Tema) Tema.terapkan(d.konfig.tema); try { localStorage.setItem('pb_publik', JSON.stringify(d)); } catch (e) { } return d; }); },
  /** Beranda tampil seketika dari salinan terakhir (data publik non-sensitif), lalu disegarkan di latar. */
  pulih: function () { try { var d = JSON.parse(localStorage.getItem('pb_publik') || 'null'); if (d && d.stat) { Publik.data = d; Data.c[Data.kunci('publik.boot', {})] = { d: d, t: 0, h: hashData(d), basi: true }; } } catch (e) { } },
  ilustrasi: '<img src="./img/mawapres.png" alt="Mahasiswa berprestasi Universitas Sriwijaya" style="display:block;width:100%;height:auto" decoding="async">',
  kartuPrestasi: function (g, lebar) {
    var kls = /inter/i.test(g.tingkat) ? 'internasional' : /nas/i.test(g.tingkat) ? 'nasional' : 'regional', ikn = { 'Debat': 'mic', 'Olahraga': 'medal', 'Seni Budaya': 'sparkles', 'Essay': 'pencil', 'Karya Tulis Ilmiah (KTI)': 'book-open', 'Expo': 'rocket', 'P2MW': 'banknote', 'Pilmapres': 'crown' }[g.kategori] || 'trophy';
    return '<article class="kartu rapat klik" data-prestasi="' + esc(g.id) + '" tabindex="0" style="' + (lebar ? 'min-width:280px;' : '') + 'display:flex;flex-direction:column"><div class="ubin ' + kls + '">' + ik(ikn, 'xxl') + '</div><div style="padding:16px;display:flex;flex-direction:column;gap:8px;flex:1;justify-content:space-between"><div class="kolom xs">' +
      '<div class="baris antara bungkus">' + chipCapaian(g.capaian) + chipTingkat(g.tingkat) + '</div><h3 class="t-h3" style="margin-top:4px">' + esc(g.judul) + '</h3></div><div style="padding-top:8px;border-top:1px solid var(--line)"><p class="t-sm">' + esc(g.nama) + '</p><p class="t-cap muted">' + esc(g.fakultas) + ' · ' + esc(tgl(g.tgl)) + '</p></div></div></article>';
  },
  kartuKompetisi: function (k, tombol) {
    var s = k.deadline ? sisaHari(k.deadline) : null, wj = { Lomba: 'biru', Beasiswa: 'mint', Penghargaan: 'kuning', Pelatihan: 'verif' }[k.jenis] || 'biru';
    return '<article class="kartu" style="display:flex;flex-direction:column;justify-content:space-between;gap:16px"><header class="kolom xs"><div class="baris antara"><span class="chip ' + wj + '">' + esc(k.jenis) + '</span>' + (s == null ? '' : '<span class="chip ' + (s < 0 ? 'tolak' : s <= 7 ? 'perbaikan' : 'verif') + '">' + (s < 0 ? 'Lewat deadline' : s === 0 ? 'Hari ini' : s + ' hari lagi') + '</span>') + '</div>' +
      '<h3 class="t-h3" style="margin-top:4px">' + esc(k.judul) + '</h3><p class="t-cap muted">' + esc(k.penyelenggara) + (k.deadline ? ' · deadline ' + esc(tgl(k.deadline)) : '') + '</p></header>' +
      (tombol === false ? '' : '<footer style="padding-top:8px;border-top:1px solid var(--line);display:flex;justify-content:flex-end"><button class="btn kecil" data-kompetisi="' + esc(k.id) + '" style="min-height:40px">Lihat Detail' + ik('arrow-right', 'sm') + '</button></footer>') + '</article>';
  },
  detailKompetisi: function (k) {
    modal({ judul: k.judul, isi: (k.poster ? '<img src="' + esc(k.poster) + '" alt="Poster ' + esc(k.judul) + '" style="border-radius:12px;border:1px solid var(--line);max-height:320px;object-fit:contain;margin:0 auto" loading="lazy">' : '') +
      '<div class="baris bungkus"><span class="chip biru">' + esc(k.jenis) + '</span>' + (k.deadline ? '<span class="chip garis">' + ik('calendar', 'sm') + 'Deadline ' + esc(tgl(k.deadline)) + '</span>' : '') + '</div><p class="t-sm muted">' + ik('building-2', 'sm') + ' ' + esc(k.penyelenggara) + '</p><p style="white-space:pre-line">' + esc(k.deskripsi || 'Belum ada deskripsi.') + '</p>',
      kaki: '<button class="btn netral" data-tutup>Tutup</button>' + (k.tautan ? '<a class="btn" href="' + esc(k.tautan) + '" target="_blank" rel="noopener">Buka Laman Resmi' + ik('external-link', 'sm') + '</a>' : '') });
  },
  detailPrestasi: function (g) {
    modal({ judul: 'Detail Prestasi', isi: '<div class="baris bungkus">' + chipCapaian(g.capaian) + chipTingkat(g.tingkat) + (g.kategori ? '<span class="chip garis">' + esc(g.kategori) + '</span>' : '') + '</div><h3 class="t-h2">' + esc(g.judul) + '</h3>' +
      '<dl class="dl"><div><dt>Peraih</dt><dd>' + esc(g.nama) + '</dd></div><div><dt>Program Studi</dt><dd>' + esc(g.prodi || '-') + '</dd></div><div><dt>Fakultas</dt><dd>' + esc(g.fakultas) + '</dd></div><div><dt>Tanggal</dt><dd>' + esc(tgl(g.tgl)) + '</dd></div><div class="penuh"><dt>Penyelenggara</dt><dd>' + esc(g.penyelenggara || '-') + '</dd></div></dl>', kaki: '<button class="btn" data-tutup>Tutup</button>' });
  },
  pasangKlik: function (ctx, d) {
    ctx.on('click', '[data-kompetisi]', function (e, t) { var k = d.kompetisi.filter(function (x) { return x.id === t.getAttribute('data-kompetisi'); })[0]; if (k) Publik.detailKompetisi(k); });
    ctx.on('click', '[data-prestasi]', function (e, t) { var g = d.galeri.filter(function (x) { return x.id === t.getAttribute('data-prestasi'); })[0]; if (g) Publik.detailPrestasi(g); });
    ctx.on('keydown', '[data-prestasi]', function (e, t) { if (e.key === 'Enter') t.click(); });
  }
};

Router.daftar('', { judul: 'Beranda', tata: 'publik', muat: Publik.muat, render: function (ctx) {
  return Publik.ambil().then(function (d) {
    if (ctx.basi()) return; var s = d.stat, hof = d.hof.slice(0, 3);
    var stat = [['trophy', '', angka(s.total), 'Total Prestasi ' + d.tahun], ['globe', 'kuning', angka(s.internasional), 'Juara Internasional'], ['medal', 'mint', angka(s.nasional), 'Juara Nasional'], ['building-2', '', angka(s.fakultas), 'Fakultas Terlibat']];
    ctx.el.innerHTML = '<section class="hero"><div class="wadah grid g1-md2" style="align-items:center;gap:24px"><div class="kolom"><span class="chip garis" style="align-self:flex-start;color:var(--ink);box-shadow:var(--sh)">' + ik('sparkles', 'sm') + 'Direktorat Kemahasiswaan Unsri</span>' +
      '<h1 class="t-display">Rayakan Prestasi Mahasiswa Unsri</h1><p class="muted" style="max-width:60ch">Platform resmi pendataan, verifikasi, dan publikasi prestasi akademik maupun nonakademik mahasiswa Universitas Sriwijaya menuju capaian IKU 3 unggul.</p>' +
      '<div class="baris bungkus"><a class="btn aksen" href="' + (Sesi.me ? Sesi.rumah() : '#/masuk') + '">' + (Sesi.me ? 'Buka Dashboard' : 'Masuk ke Portal') + ik('arrow-right', 'sm') + '</a><a class="btn garis" href="#/galeri">Lihat Prestasi</a></div></div><div class="hero-gambar">' + Publik.ilustrasi + '</div></div></section>' +
      '<section class="wadah" aria-label="Statistik Prestasi" style="padding-bottom:32px"><div class="grid g4">' + stat.map(function (x) { return '<article class="kartu kolom rapat"><div class="ikon-kotak ' + x[1] + '">' + ik(x[0], 'lg') + '</div><div><p class="t-h1 num">' + x[2] + '</p><p class="t-cap muted">' + x[3] + '</p></div></article>'; }).join('') + '</div></section>' +
      '<section class="wadah kolom" style="padding-bottom:32px"><div class="baris antara"><h2 class="t-h2">Prestasi Terbaru</h2><a class="tautan" href="#/galeri">Semua' + ik('chevron-right', 'sm') + '</a></div>' +
      (d.galeri.length ? '<div class="gulir-x md-grid3">' + d.galeri.slice(0, 3).map(function (g) { return Publik.kartuPrestasi(g, true); }).join('') + '</div>' : '<div class="kartu">' + kosong('trophy', 'Belum ada prestasi yang dipublikasikan', 'Prestasi yang disetujui dan ditandai tampil di publik akan muncul di sini.') + '</div>') + '</section>' +
      (hof.length ? '<section class="wadah kolom" style="padding-bottom:32px"><h2 class="t-h2">Hall of Fame Unsri</h2><div class="grid g1-md3">' + hof.map(function (h, i) { return '<article class="kartu baris" style="gap:16px' + (i === 0 ? ';border:2px solid var(--accent)' : '') + '"><div class="podium p' + (i + 1) + '">' + (i + 1) + '</div><div class="tumbuh"><p class="t-h3 potong">' + esc(h.nama) + '</p><p class="t-cap muted">' + esc(h.fakultas) + ' · ' + des(h.poin) + ' Poin</p></div></article>'; }).join('') + '</div></section>' : '') +
      '<section class="wadah kolom" style="padding-bottom:48px"><div class="baris antara"><h2 class="t-h2">Info Kompetisi Terdekat</h2><a class="tautan" href="#/kompetisi">Lihat Semua' + ik('chevron-right', 'sm') + '</a></div>' +
      (d.kompetisi.length ? '<div class="grid g1-md3">' + d.kompetisi.slice(0, 3).map(function (k) { return Publik.kartuKompetisi(k); }).join('') + '</div>' : '<div class="kartu">' + kosong('calendar', 'Belum ada info kompetisi', 'Info lomba, beasiswa, dan penghargaan terbaru akan tampil di sini.') + '</div>') + '</section>';
    Publik.pasangKlik(ctx, d);
  });
} });

Router.daftar('galeri', { judul: 'Galeri Prestasi', tata: 'publik', muat: Publik.muat, render: function (ctx) {
  return Publik.ambil().then(function (d) {
    if (ctx.basi()) return; var st = ctx.st; st.tingkat = st.tingkat || ''; st.fak = st.fak || ''; st.q = st.q || ''; st.tahun = st.tahun || '';
    var tahun = {}; d.galeri.forEach(function (g) { tahun[String(g.tgl).slice(0, 4)] = 1; });
    function daftar() {
      var q = st.q.toLowerCase(), a = d.galeri.filter(function (g) { return (!st.tingkat || g.tingkat === st.tingkat) && (!st.fak || g.fakultas === st.fak) && (!st.tahun || String(g.tgl).slice(0, 4) === st.tahun) && (!q || (g.judul + ' ' + g.nama + ' ' + g.prodi).toLowerCase().indexOf(q) > -1); });
      return a.length ? '<p class="t-cap muted">' + a.length + ' prestasi</p><div class="grid g1-md3">' + a.slice(0, 60).map(function (g) { return Publik.kartuPrestasi(g); }).join('') + '</div>' : '<div class="kartu">' + kosong('search', 'Tidak ada prestasi yang cocok', 'Coba ubah kata kunci atau saringan.') + '</div>';
    }
    ctx.el.innerHTML = '<div class="wadah kolom" style="padding-top:24px;padding-bottom:48px"><div><h1 class="t-h1">Galeri Prestasi</h1><p class="muted">Prestasi mahasiswa Universitas Sriwijaya yang telah diverifikasi dan disetujui Ditmawa.</p></div>' +
      '<div class="saring"><div class="dgn-ikon cari tumbuh">' + ik('search') + '<input class="input" id="gq" placeholder="Cari nama, kegiatan, atau prodi…" value="' + esc(st.q) + '" aria-label="Cari prestasi"></div>' +
      '<select class="input" id="gt" aria-label="Tingkat"><option value="">Semua Tingkat</option>' + ['Regional', 'Nasional', 'Internasional'].map(function (t) { return '<option value="' + t + '"' + (st.tingkat === t ? ' selected' : '') + '>' + (t === 'Regional' ? 'Provinsi/Wilayah' : t) + '</option>'; }).join('') + '</select>' +
      '<select class="input" id="gf" aria-label="Fakultas"><option value="">Semua Fakultas</option>' + d.fakultas.map(function (f) { return '<option' + (st.fak === f.nama ? ' selected' : '') + '>' + esc(f.nama) + '</option>'; }).join('') + '</select>' +
      '<select class="input" id="gy" aria-label="Tahun" style="max-width:140px"><option value="">Semua Tahun</option>' + Object.keys(tahun).sort().reverse().map(function (t) { return '<option' + (st.tahun === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
      '<div id="gd" class="kolom">' + daftar() + '</div>' +
      (d.hof.length ? '<section class="kolom" style="margin-top:16px"><h2 class="t-h2">Hall of Fame ' + esc(d.tahun) + '</h2><div class="kartu rapat"><div class="tabel-wadah"><table class="tabel"><thead><tr><th class="c">Peringkat</th><th>Nama</th><th>Fakultas</th><th class="r">Prestasi</th><th class="r">Poin</th></tr></thead><tbody>' +
        d.hof.map(function (h, i) { return '<tr><td class="c sempit"><span class="podium p' + (i + 1) + '" style="width:32px;height:32px;font-size:14px;display:inline-flex">' + (i + 1) + '</span></td><td class="tebal">' + esc(h.nama) + '</td><td>' + esc(h.fakultas) + '</td><td class="r">' + h.n + '</td><td class="r tebal">' + des(h.poin) + '</td></tr>'; }).join('') + '</tbody></table></div></div></section>' : '') + '</div>';
    var segar = function () { $('#gd', ctx.el).innerHTML = daftar(); };
    $('#gq', ctx.el).addEventListener('input', debounce(function (e) { st.q = e.target.value; segar(); }, 150));
    $('#gt', ctx.el).onchange = function (e) { st.tingkat = e.target.value; segar(); }; $('#gf', ctx.el).onchange = function (e) { st.fak = e.target.value; segar(); }; $('#gy', ctx.el).onchange = function (e) { st.tahun = e.target.value; segar(); };
    Publik.pasangKlik(ctx, d);
  });
} });

function halamanKompetisi(ctx, d, judulHtml) {
  var st = ctx.st; st.jenis = st.jenis || ''; st.q = st.q || '';
  function daftar() {
    var q = st.q.toLowerCase(), a = d.kompetisi.filter(function (k) { return (!st.jenis || k.jenis === st.jenis) && (!q || (k.judul + ' ' + k.penyelenggara).toLowerCase().indexOf(q) > -1); });
    return a.length ? '<div class="grid g1-md3">' + a.map(function (k) { return Publik.kartuKompetisi(k); }).join('') + '</div>' : '<div class="kartu">' + kosong('calendar', 'Belum ada info yang cocok', 'Info yang melewati deadline otomatis disembunyikan. Cek lagi nanti, ya!') + '</div>';
  }
  var jenis = ['', 'Lomba', 'Beasiswa', 'Penghargaan', 'Pelatihan'];
  ctx.el.innerHTML = judulHtml + '<div class="saring"><div class="seg" role="tablist" aria-label="Jenis info" id="kj">' + jenis.map(function (j) { return '<button role="tab" data-j="' + j + '" aria-selected="' + (st.jenis === j) + '">' + (j || 'Semua') + '</button>'; }).join('') + '</div>' +
    '<div class="dgn-ikon cari tumbuh">' + ik('search') + '<input class="input" id="kq" placeholder="Cari judul atau penyelenggara…" value="' + esc(st.q) + '" aria-label="Cari kompetisi"></div></div><div id="kd">' + daftar() + '</div>';
  var segar = function () { $('#kd', ctx.el).innerHTML = daftar(); };
  ctx.on('click', '#kj button', function (e, t) { st.jenis = t.getAttribute('data-j'); $$('#kj button', ctx.el).forEach(function (b) { b.setAttribute('aria-selected', b === t); }); segar(); });
  $('#kq', ctx.el).addEventListener('input', debounce(function (e) { st.q = e.target.value; segar(); }, 150));
  ctx.on('click', '[data-kompetisi]', function (e, t) { var k = d.kompetisi.filter(function (x) { return x.id === t.getAttribute('data-kompetisi'); })[0]; if (k) Publik.detailKompetisi(k); });
}
Router.daftar('kompetisi', { judul: 'Info Kompetisi', tata: 'publik', muat: Publik.muat, render: function (ctx) {
  return Publik.ambil().then(function (d) {
    if (ctx.basi()) return; var w = document.createElement('div'); w.className = 'wadah kolom'; w.style.cssText = 'padding-top:24px;padding-bottom:48px';
    var c2 = Object.assign({}, ctx, { el: w }); halamanKompetisi(c2, d, '<div><h1 class="t-h1">Info Kompetisi</h1><p class="muted">Lomba, beasiswa, penghargaan, dan peluang pengembangan diri untuk mahasiswa Unsri.</p></div>');
    ctx.el.appendChild(w);
    ctx.on('click', '#kj button, [data-kompetisi]', function () { });       // delegasi sudah dipasang pada elemen anak lewat ctx.on di atas
  });
} });

/* ============================== cek keaslian dokumen ============================== */
Router.daftar('cek', { judul: 'Verifikasi Dokumen', tata: 'publik', render: function (ctx) {
  var kode = (ctx.arg || '').toUpperCase();
  var kepala = '<div class="wadah kolom" style="padding-top:32px;padding-bottom:48px;max-width:640px"><div><h1 class="t-h1">Verifikasi Dokumen</h1><p class="muted">Periksa keaslian rekap ber-QR yang diterbitkan Portal Mahasiswa Berprestasi.</p></div>' +
    '<form class="baris" id="fc"><input class="input tabular" name="kode" placeholder="DOK-XXXXXXXXXX" value="' + esc(kode) + '" aria-label="Kode dokumen" style="text-transform:uppercase"><button class="btn">' + ik('search') + 'Periksa</button></form><div id="hc"></div></div>';
  ctx.el.innerHTML = kepala;
  $('#fc', ctx.el).onsubmit = function (e) { e.preventDefault(); location.hash = '#/cek/' + encodeURIComponent($('[name=kode]', ctx.el).value.trim().toUpperCase()); };
  if (!kode) return;
  return Q('dok.cek', { kode: kode }).then(function (r) {
    if (ctx.basi()) return;
    $('#hc', ctx.el).innerHTML = r.sah ? '<div class="kartu kolom rapat" style="border:2px solid var(--success)"><div class="baris"><div class="ikon-kotak hijau">' + ik('shield-check', 'lg') + '</div><div><h2 class="t-h3">Dokumen asli dan terdaftar</h2><p class="t-cap muted">Kode ' + esc(r.kode) + '</p></div></div>' +
      '<dl class="dl"><div class="penuh"><dt>Judul</dt><dd>' + esc(r.judul) + '</dd></div><div><dt>Jenis</dt><dd>' + esc(r.jenis) + '</dd></div><div><dt>Diterbitkan</dt><dd>' + esc(tglWaktu(r.dibuat)) + ' oleh ' + esc(r.oleh) + '</dd></div><div class="penuh"><dt>Ringkasan isi</dt><dd>' + esc(r.ringkasan) + '</dd></div></dl>' +
      '<p class="hint">Cocokkan ringkasan di atas dengan angka pada dokumen yang Anda pegang.</p></div>'
      : '<div class="kartu baris" style="border:2px solid var(--danger)"><div class="ikon-kotak" style="background:var(--danger-c);color:var(--on-danger-c)">' + ik('x-circle', 'lg') + '</div><div><h2 class="t-h3">Dokumen tidak ditemukan</h2><p class="t-sm muted">Kode ' + esc(kode) + ' tidak terdaftar atau isinya telah diubah.</p></div></div>';
  });
} });

/* ============================== login ============================== */
var Otp = {
  html: function (id) { var s = ''; for (var i = 1; i <= 6; i++) s += '<input type="text" inputmode="numeric" maxlength="1" placeholder="•" aria-label="Digit ' + i + '" autocomplete="' + (i === 1 ? 'one-time-code' : 'off') + '">'; return '<div class="otp" id="' + id + '" role="group" aria-label="Kode OTP 6 digit">' + s + '</div>'; },
  pasang: function (root, saatLengkap) {
    var kotak = $$('input', root);
    kotak.forEach(function (inp, i) {
      inp.addEventListener('input', function () { var v = inp.value.replace(/\D/g, ''); if (v.length > 1) { Otp.isi(root, v); if (v.length >= 6 && saatLengkap) saatLengkap(); return; } inp.value = v; if (v && kotak[i + 1]) kotak[i + 1].focus(); if (Otp.nilai(root).length === 6 && saatLengkap) saatLengkap(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !inp.value && kotak[i - 1]) { kotak[i - 1].focus(); kotak[i - 1].value = ''; } });
      inp.addEventListener('paste', function (e) { var t = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, ''); if (t) { e.preventDefault(); Otp.isi(root, t); if (t.length >= 6 && saatLengkap) saatLengkap(); } });
      inp.addEventListener('focus', function () { inp.select(); });
    });
  },
  isi: function (root, kode) { $$('input', root).forEach(function (inp, i) { inp.value = kode[i] || ''; }); var k = $$('input', root)[Math.min(5, kode.length)]; if (k) k.focus(); },
  nilai: function (root) { return $$('input', root).map(function (i) { return i.value; }).join(''); },
  /** Hitung mundur masa berlaku + jeda kirim ulang. */
  jam: function (elBerlaku, btnUlang, detik, jedaUlang) {
    var habis = Date.now() + detik * 1000, boleh = Date.now() + (jedaUlang || 60) * 1000, t;
    function tik() {
      if (!document.body.contains(elBerlaku)) { clearInterval(t); return; }
      var s = Math.max(0, Math.round((habis - Date.now()) / 1000)), u = Math.max(0, Math.round((boleh - Date.now()) / 1000));
      elBerlaku.textContent = s ? 'Berlaku ' + ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2) : 'Kedaluwarsa';
      if (btnUlang) { btnUlang.disabled = u > 0; btnUlang.textContent = u > 0 ? 'Kirim ulang (' + u + ' dtk)' : 'Kirim ulang OTP'; btnUlang.style.opacity = u > 0 ? '.5' : '1'; }
      if (!s && !u) clearInterval(t);
    }
    tik(); t = setInterval(tik, 1000);
  }
};
/** Masuk: simpan sesi + terapkan boot dari `_sesudah` (login → halaman awal dalam 1 panggilan). */
function masukDengan(aksi, payload, peranDuga) {
  Data.hapusSemua();
  var awal = peranDuga === 'MH' ? 'm' : 's', muat = (Halaman[awal].muat || function () { return []; })({});
  return T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
    Sesi.simpan(res.data.token, res.data.me);
    var boot = res.sesudah && res.sesudah[0];
    if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); Data.isi('auth.boot', {}, boot.data); (res.sesudah || []).forEach(function (r, i) { if (i > 0 && r.ok) Data.isi(muat[i - 1][0], muat[i - 1][1], r.data); }); return boot.data; }
    return Sesi.muatBoot();
  }).then(function () { Shell.tata = ''; location.hash = Sesi.rumah(); toast('Selamat datang, ' + namaDepan(Sesi.me.nama) + '!', 'ok'); setelahMasuk(); });
}
function atasAuth(kanan) { return '<header class="auth-atas"><a class="merek" href="#/" style="color:var(--ink)"><img src="' + LOGO + '" alt="Logo Universitas Sriwijaya"><span><b>Portal Mahasiswa Berprestasi</b><small class="muted">Universitas Sriwijaya</small></span></a>' + kanan + '</header>'; }

Router.daftar('masuk', { judul: 'Masuk', tata: 'auth', tanpaSegar: true, muat: Publik.muat, render: function (ctx) {
  API.hangatkan('masuk');
  return Publik.ambil().catch(function () { return Publik.data || { konfig: {} }; }).then(function (d) {
    if (ctx.basi()) return; var st = ctx.st, kf = d.konfig || {}; st.tab = st.tab || 'mhs';
    ctx.el.style.display = 'contents';
    ctx.el.innerHTML = atasAuth('<a class="btn netral kecil" href="#/" style="min-height:40px">' + ik('arrow-left', 'sm') + '<span>Beranda</span></a>') +
      '<main class="auth-isi"><div class="auth-kartu dua"><div class="auth-kiri"><div class="kolom"><span class="chip" style="align-self:flex-start;background:rgba(255,255,255,.15);color:#fff">' + ik('award', 'sm') + 'IKU 3 Universitas Sriwijaya</span><h1 class="t-h1">Selamat Datang Kembali!</h1>' +
      '<p style="opacity:.92">Masuk untuk melaporkan prestasi lomba mandiri, memantau verifikasi petugas, atau mengelola rekap resmi Ditmawa.</p></div><div class="hiasan"><div class="podium p1" style="width:56px;height:56px">' + ik('trophy', 'lg') + '</div><div><p class="t-h3">Satu portal, semua prestasi</p><p class="t-cap" style="opacity:.9">Ajukan · Verifikasi · Rekap otomatis</p></div></div></div>' +
      '<div class="auth-kanan"><div><h2 class="t-h2">Masuk Akun</h2><p class="t-sm muted">Pilih peran Anda untuk melanjutkan ke portal.</p></div>' +
      '<div class="seg lebar" role="tablist" aria-label="Pilih Jenis Akun"><button role="tab" data-tab="mhs" aria-selected="' + (st.tab === 'mhs') + '">Mahasiswa</button><button role="tab" data-tab="staf" aria-selected="' + (st.tab === 'staf') + '">Staf (Petugas / Admin)</button></div>' +
      '<div id="pMhs" class="kolom"' + (st.tab === 'mhs' ? '' : ' hidden') + '><form id="fMinta" class="kolom" novalidate><div class="grid g1-md2">' + F.teks('nim', 'NIM', { mode: 'numeric', placeholder: 'Contoh: 03051282429045', tabular: true, value: st.nim || '', auto: 'username' }) + F.teks('hp', 'No. HP / WhatsApp', { type: 'tel', mode: 'tel', placeholder: '0812xxxxxxxx', ikon: 'smartphone', tabular: true, value: st.hp || '', auto: 'tel' }) + '</div>' +
      '<button class="btn blok">' + ik('send', 'sm') + 'Kirim OTP ke WhatsApp</button></form>' +
      '<div id="bOtp" class="kolom rapat" hidden style="padding-top:12px;border-top:1px solid var(--line)"><div class="catatan sukses" id="iOtp" role="status"></div><div class="baris antara"><span class="t-sm">Kode Verifikasi OTP (6 Digit)</span><span class="chip tunggu num" id="jOtp">Berlaku 05:00</span></div>' + Otp.html('kOtp') +
      '<div class="baris antara"><button type="button" class="tautan t-cap" id="uOtp">Kirim ulang OTP</button><button class="btn aksen" id="mOtp">Verifikasi &amp; Masuk</button></div></div>' +
      '<p class="tengah t-sm muted">Belum punya akun? <a href="#/daftar" class="t-label">Daftar Mahasiswa Baru</a></p>' +
      (DEMO ? '<button class="btn garis blok" data-demo="MH">' + ik('sparkles', 'sm') + 'Coba sebagai mahasiswa (demo)</button>' : '') + '</div>' +
      '<div id="pStaf" class="kolom"' + (st.tab === 'staf' ? '' : ' hidden') + '><div class="catatan info">' + ik('shield-check') + '<span>Akses khusus Petugas, Admin, dan Superadmin Ditmawa. Hanya email Google yang sudah terdaftar di sistem yang dapat masuk.</span></div>' +
      (DEMO ? ['PT|Petugas', 'AD|Admin', 'SA|Superadmin'].map(function (x) { var p = x.split('|'); return '<button class="btn netral blok" data-demo="' + p[0] + '">' + ik('user') + 'Masuk sebagai ' + p[1] + ' (demo)</button>'; }).join('')
        : (kf.googleClientId ? '<div id="gBtn" style="display:flex;justify-content:center;min-height:44px"></div>' : '<div class="catatan warn">' + ik('alert-triangle') + '<span>Login Google belum disetel. Superadmin perlu mengisi Client ID lewat akses darurat (Pengaturan → Integrasi).</span></div>')) +
      (!DEMO && kf.darurat ? '<details><summary class="t-cap muted" style="cursor:pointer">Akses darurat Superadmin</summary><form id="fDarurat" class="kolom rapat" style="margin-top:12px" novalidate>' + F.teks('user', 'Nama pengguna', { value: 'darurat', auto: 'username' }) + F.teks('sandi', 'Kata sandi darurat', { type: 'password', auto: 'current-password' }) + '<button class="btn netral">' + ik('key') + 'Masuk Darurat</button></form></details>' : '') +
      '</div></div></div></main>';
    var el = ctx.el;
    ctx.on('click', '[data-tab]', function (e, t) { st.tab = t.getAttribute('data-tab'); $$('[data-tab]', el).forEach(function (b) { b.setAttribute('aria-selected', b === t); }); $('#pMhs', el).hidden = st.tab !== 'mhs'; $('#pStaf', el).hidden = st.tab !== 'staf'; if (st.tab === 'staf') pasangGoogle(); });
    function minta(btn) {
      var v = F.ambil($('#fMinta', el)); st.nim = v.nim; st.hp = v.hp; F.bersih(el);
      if (!/^\d{8,16}$/.test(v.nim.replace(/\D/g, ''))) return F.galat(el, { nim: 'Isi NIM (angka saja).' });
      if (!/^(\+?62|0)8\d{7,12}$/.test(v.hp.replace(/[\s-]/g, ''))) return F.galat(el, { hp: 'Isi nomor HP yang didaftarkan. Contoh: 081234567890.' });
      sibuk(btn, T('auth.mintaOtp', { nim: v.nim, hp: v.hp })).then(function (r) {
        $('#bOtp', el).hidden = false; $('#iOtp', el).innerHTML = ik('check-circle') + '<span>Kode OTP dikirim ke WhatsApp <b>' + esc(r.wa) + '</b>.' + (r.kodeUji ? ' <b>Mode uji:</b> kode Anda ' + r.kodeUji + '.' : '') + '</span>';
        Otp.jam($('#jOtp', el), $('#uOtp', el), r.detik, r.jeda); if (r.kodeUji) Otp.isi($('#kOtp', el), r.kodeUji); else $('#kOtp input', el).focus();
      }).catch(function (er) { if (er.fields) F.galat(el, er.fields); galat(er); });
    }
    $('#fMinta', el).onsubmit = function (e) { e.preventDefault(); minta($('button', e.target)); };
    $('#uOtp', el).onclick = function (e) { minta(e.target); };
    function verifikasi() { var kode = Otp.nilai($('#kOtp', el)); if (kode.length < 6) { toast('Lengkapi 6 digit kode OTP.', 'warn'); return; } sibuk($('#mOtp', el), masukDengan('auth.masukOtp', { nim: st.nim, kode: kode }, 'MH')).catch(function (er) { galat(er); Otp.isi($('#kOtp', el), ''); }); }
    $('#mOtp', el).onclick = verifikasi; Otp.pasang($('#kOtp', el), null);
    ctx.on('click', '[data-demo]', function (e, t) {
      var p = t.getAttribute('data-demo');
      if (p === 'MH') sibuk(t, T('auth.mintaOtp', { nim: '03051282429045', hp: '081278904567' }).then(function (r) { return masukDengan('auth.masukOtp', { nim: '03051282429045', kode: r.kodeUji }, 'MH'); })).catch(galat);
      else sibuk(t, masukDengan('auth.google', { credential: 'DEMO:' + { PT: 'petugas', AD: 'admin', SA: 'superadmin' }[p] + '@unsri.ac.id' }, p)).catch(galat);
    });
    var fd = $('#fDarurat', el); if (fd) fd.onsubmit = function (e) { e.preventDefault(); var v = F.ambil(fd); sibuk($('button', fd), masukDengan('auth.darurat', v, 'SA')).catch(galat); };
    function pasangGoogle() {
      var w = $('#gBtn', el); if (!w || w.firstChild || !kf.googleClientId) return;
      var siap = function () { try { google.accounts.id.initialize({ client_id: kf.googleClientId, callback: function (r) { Muat.mulai(); masukDengan('auth.google', { credential: r.credential }, 'AD').catch(galat).then(function () { Muat.selesai(); }); }, ux_mode: 'popup' }); google.accounts.id.renderButton(w, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', logo_alignment: 'center', width: Math.min(340, w.offsetWidth || 320), locale: 'id' }); } catch (e) { w.innerHTML = '<span class="galat">Tombol Google gagal dimuat. Muat ulang halaman.</span>'; } };
      if (window.google && google.accounts) return siap();
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = siap; s.onerror = function () { w.innerHTML = '<span class="galat">Tidak dapat memuat layanan Google. Periksa koneksi.</span>'; }; document.head.appendChild(s);
    }
    ctx.nanti(function () { if (st.tab === 'staf') pasangGoogle(); });
  });
} });

/* ============================== pendaftaran mahasiswa (3 langkah) ============================== */
Router.daftar('daftar', { judul: 'Pendaftaran Mahasiswa', tata: 'auth', tanpaSegar: true, render: function (ctx) {
  API.hangatkan('masuk'); var st = ctx.st, el = ctx.el; st.langkah = st.langkah || 1; st.data = st.data || {};
  el.style.display = 'contents';
  function gambar() {
    var d = st.data, L = st.langkah, titik = function (i, t) { return '<button type="button" class="' + (L === i ? 'kini' : L > i ? 'beres' : '') + '" ' + (i < L && L < 3 ? 'data-ke="' + i + '"' : 'disabled') + '><span class="titik">' + (L > i ? ik('check', 'sm') : i) + '</span><span>' + t + '</span></button>'; };
    var isi = L === 1 ? '<form id="fD" class="kolom" novalidate><div class="grid g1-md2">' + F.teks('nama', 'Nama Lengkap', { placeholder: 'Sesuai KTM Unsri', value: d.nama, auto: 'name' }) + F.teks('nim', 'NIM', { mode: 'numeric', placeholder: 'Contoh: 03051282429045', tabular: true, value: d.nim }) +
        F.teks('email', 'Email', { type: 'email', placeholder: 'nama@student.unsri.ac.id', value: d.email, auto: 'email' }) + F.teks('wa', 'Nomor WhatsApp Aktif', { type: 'tel', mode: 'tel', placeholder: 'Contoh: 0812xxxxxxxx', tabular: true, value: d.wa, hint: 'Kode OTP dan status verifikasi dikirim ke nomor ini.', auto: 'tel' }) + '</div>' +
        '<div class="baris antara bungkus" style="padding-top:12px;border-top:1px solid var(--line)"><span class="t-cap muted">NIM dan nomor WhatsApp bersifat unik per mahasiswa.</span><button class="btn">Lanjut &amp; Kirim OTP' + ik('arrow-right', 'sm') + '</button></div></form>'
      : L === 2 ? '<div class="kolom"><div class="catatan mint">' + ik('message-circle') + '<span>Masukkan 6 digit kode OTP yang dikirim ke WhatsApp <b>' + esc(st.wa || '') + '</b>.' + (st.kodeUji ? ' <b>Mode uji:</b> kode Anda ' + st.kodeUji + '.' : '') + '</span></div><div style="max-width:420px;margin:0 auto;width:100%">' + Otp.html('kD') + '</div>' +
        '<div class="baris antara bungkus" style="padding-top:12px;border-top:1px solid var(--line)"><button type="button" class="btn netral" data-ke="1">Ubah Data</button><div class="baris"><span class="t-cap muted num" id="jD"></span><button type="button" class="tautan t-cap" id="uD">Kirim ulang OTP</button><button class="btn" id="vD">Verifikasi &amp; Aktifkan</button></div></div></div>'
      : '<div class="kolom tengah" style="align-items:center;padding:16px 0"><div class="kosong" style="padding:0"><div class="bulat" style="background:var(--success-c);color:var(--on-success-c)">' + ik('party-popper', 'xl') + '</div></div><div><h2 class="t-h2">Akun Mahasiswa Aktif!</h2><p class="muted">Selamat bergabung, <b>' + esc(d.nama) + '</b> (' + esc(d.nim) + '). Kamu kini dapat mengajukan prestasi dan memantau status verifikasi.</p></div><a class="btn aksen" href="#/m" id="keDash">Masuk ke Dashboard Mahasiswa' + ik('arrow-right', 'sm') + '</a></div>';
    el.innerHTML = atasAuth('<a class="btn netral kecil" href="#/masuk" style="min-height:40px">Sudah punya akun? Masuk</a>') + '<main class="auth-isi"><div class="auth-kartu lebar"><div class="baris antara atas"><div><h1 class="t-h1">Pendaftaran Mahasiswa</h1><p class="muted">Daftarkan NIM dan nomor WhatsApp aktif untuk mulai melaporkan prestasi.</p></div><span class="chip kuning">3 Langkah</span></div>' +
      '<nav class="langkah" aria-label="Tahapan Pendaftaran" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + titik(1, 'Data Diri') + titik(2, 'Verifikasi OTP') + titik(3, 'Selesai') + '</nav>' + isi + '</div></main>';
    if (L === 2) { Otp.pasang($('#kD', el)); Otp.jam($('#jD', el), $('#uD', el), st.detik || 300, st.jeda || 60); if (st.kodeUji) Otp.isi($('#kD', el), st.kodeUji); else setTimeout(function () { var i = $('#kD input', el); if (i) i.focus(); }, 50); }
  }
  function kirim(btn) {
    return sibuk(btn, T('auth.daftar', st.data)).then(function (r) { st.wa = r.wa; st.kodeUji = r.kodeUji || ''; st.detik = r.detik; st.jeda = r.jeda; st.langkah = 2; gambar(); toast('Kode OTP dikirim ke WhatsApp.', 'ok'); });
  }
  ctx.on('submit', '#fD', function (e, f) {
    e.preventDefault(); var v = F.ambil(f), g = {}; st.data = v;
    if (v.nama.length < 3) g.nama = 'Isi nama lengkap sesuai KTM.'; if (!/^\d{8,16}$/.test(v.nim)) g.nim = 'NIM harus 8–16 digit angka.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) g.email = 'Format email tidak valid.'; if (!/^(\+?62|0)8\d{7,12}$/.test(v.wa.replace(/[\s-]/g, ''))) g.wa = 'Nomor WhatsApp tidak valid. Contoh: 081234567890.';
    if (Object.keys(g).length) return F.galat(f, g);
    kirim($('button', f)).catch(function (er) { if (er.fields) F.galat(f, er.fields); galat(er); });
  });
  ctx.on('click', '[data-ke]', function (e, t) { st.langkah = +t.getAttribute('data-ke'); gambar(); });
  ctx.on('click', '#uD', function (e, t) { kirim(t).catch(galat); });
  ctx.on('click', '#vD', function (e, t) {
    var kode = Otp.nilai($('#kD', el)); if (kode.length < 6) return toast('Lengkapi 6 digit kode OTP.', 'warn');
    Data.hapusSemua();
    sibuk(t, T('auth.daftarOtp', { nim: st.data.nim, kode: kode }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(Halaman.m.muat({})) })).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me); var b = res.sesudah && res.sesudah[0]; if (b && b.ok) { Sesi.terapkanBoot(b.data); Data.isi('auth.boot', {}, b.data); }
      st.langkah = 3; gambar(); setelahMasuk();
    }).catch(function (er) { galat(er); Otp.isi($('#kD', el), ''); });
  });
  ctx.on('click', '#keDash', function () { Shell.tata = ''; HST.daftar = {}; });
  gambar();
}, bebas: true });
