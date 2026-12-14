/* hal-staf.js — Ruang staf: dashboard IKU 3, antrean verifikasi, data prestasi, Diktisaintek, rekap & ekspor, kandidat, info kompetisi, mahasiswa. */
'use strict';
function kepalaStaf(judul, sub, kanan) {
  var me = Sesi.me || {};
  return '<header class="staf-kepala"><div><h1 class="t-h2">' + esc(judul) + '</h1>' + (sub ? '<p class="t-cap muted">' + esc(sub) + '</p>' : '') + '</div><div class="saring" style="justify-content:flex-end">' + (kanan || '') +
    '<span class="chip-aku" title="' + esc(me.id) + '">' + ik('shield-check', 'sm') + '<span class="potong">' + esc(me.nama) + ' · ' + esc(me.peranLabel || '') + '</span></span></div></header>';
}
function opsiPilih(daftar, nilai, kosong) { return (kosong ? '<option value="">' + esc(kosong) + '</option>' : '') + daftar.map(function (d) { var v = typeof d === 'object' ? d.v : d, t = typeof d === 'object' ? d.t : d; return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join(''); }
function refFak() { return (Sesi.boot && Sesi.boot.ref.fakultas) || []; }
/** Tabel umum. kolom: [{ l, f(row, i) → html, k: kelas }] */
function tabelHtml(kolom, baris, o) {
  o = o || {};
  return '<div class="tabel-wadah"><table class="tabel"><thead><tr>' + kolom.map(function (k) { return '<th class="' + (k.k || '') + '">' + k.l + '</th>'; }).join('') + '</tr></thead><tbody>' +
    baris.map(function (r, i) { return '<tr' + (o.klik ? ' class="klik" data-baris="' + esc(o.klik(r)) + '"' : '') + '>' + kolom.map(function (k) { return '<td class="' + (k.k || '') + '">' + k.f(r, i) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
}
var PER_OPSI = [{ v: 'semua', t: 'Semua' }, { v: '10', t: '10' }, { v: '20', t: '20' }, { v: '50', t: '50' }, { v: '100', t: '100' }];
function halamanNav(st, total, perDefault) {
  if (st.per === undefined || st.per === null || st.per === '') st.per = String(perDefault || 20);
  var semua = st.per === 'semua', per = semua ? Math.max(1, total) : (Number(st.per) || 20);
  var jmlHal = semua ? 1 : (Math.ceil(total / per) || 1);
  var hal = semua ? 1 : Math.max(1, Math.min(st.hal || 1, jmlHal));
  st.hal = hal;
  var mulai = (hal - 1) * per, akhir = semua ? total : Math.min(total, hal * per), html = '';
  if (total > 10) {
    html = '<div class="halaman-nav"><span class="t-cap muted">' + (semua ? 'Menampilkan semua ' + angka(total) + ' data' : angka(mulai + 1) + '–' + angka(akhir) + ' dari ' + angka(total)) + '</span>' +
      '<div class="baris bungkus" style="gap:10px"><label class="baris t-cap muted" style="gap:6px">Tampilkan<select class="input pilih-per" data-per aria-label="Jumlah baris per halaman">' + opsiPilih(PER_OPSI, String(st.per)) + '</select></label>' +
      (!semua && total > per ? '<div class="baris" style="gap:6px"><button class="btn netral kecil" data-hal="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + '>' + ik('chevron-left', 'sm') + 'Sebelumnya</button>' +
        '<span class="t-cap muted num">' + hal + ' / ' + jmlHal + '</span>' +
        '<button class="btn netral kecil" data-hal="' + (hal + 1) + '"' + (hal >= jmlHal ? ' disabled' : '') + '>Berikutnya' + ik('chevron-right', 'sm') + '</button></div>' : '') + '</div></div>';
  }
  return { mulai: mulai, per: per, semua: semua, hal: hal, html: html };
}
function potongBaris(a, n) { return n.semua ? a : a.slice(n.mulai, n.mulai + n.per); }
function gulirTabelAtas(el) { var w = $('.tabel-wadah', el); if (w) w.scrollTop = 0; }
function terapkanBootDari(res, i) { var b = res.sesudah && res.sesudah[i]; if (b && b.ok) { Sesi.terapkanBoot(b.data); Shell.gambarMenu(); } }

/* ============================== warna fakultas (grafik & tabel dashboard) ============================== */
function warnaFak(kode) { return (typeof FAKULTAS_WARNA !== 'undefined' && FAKULTAS_WARNA[kode]) || '#8A94A6'; }
function rgbaHex(h, a) { var n = parseInt(String(h).slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
/** Tabel ringkasan fakultas. Gaya 'standar' = seperti biasa; 'fakultas' = baris & header ikut warna fakultas. */
function tabelFakHtml(R, tot) {
  var ikut = Tema.saatIni().tabel === 'fakultas', n = R.fakultas.length;
  var tunggal = n === 1 ? warnaFak(R.fakultas[0].kode) : '';
  var gayaTh = ikut && tunggal ? ' style="background:' + tunggal + ';color:' + Tema.teksDi(tunggal) + '"' : '';
  var pita = 'linear-gradient(90deg,' + R.fakultas.map(function (f, i) { return warnaFak(f.kode) + ' ' + (i / n * 100) + '% ' + ((i + 1) / n * 100) + '%'; }).join(',') + ')';
  var baris = R.fakultas.map(function (f, i) {
    var c = warnaFak(f.kode), latar = '', kiri = '';
    if (ikut) { latar = ' style="background:' + rgbaHex(c, tunggal ? (i % 2 ? .3 : .14) : .28) + '"'; kiri = ' style="border-left:6px solid ' + c + '"'; }
    return '<tr' + latar + '><td class="tebal"' + kiri + '>' + esc(f.nama) + '</td><td class="r">' + angka(f.mandiri) + '</td><td class="r">' + angka(f.dikti) + '</td><td class="r tebal">' + angka(f.mandiri + f.dikti) + '</td></tr>';
  }).join('');
  var head = '<thead><tr><th' + gayaTh + '>Fakultas</th><th class="r"' + gayaTh + '>Mandiri</th><th class="r"' + gayaTh + '>Diktisaintek</th><th class="r"' + gayaTh + '>Total</th></tr>' +
    (ikut && !tunggal ? '<tr><td colspan="4" style="padding:0;height:6px;background:' + pita + '"></td></tr>' : '') + '</thead>';
  return '<div class="tabel-wadah"><table class="tabel' + (ikut ? ' warna-fak' : '') + '">' + head + '<tbody>' + baris + '</tbody><tfoot><tr><td>Jumlah</td><td class="r">' + angka(R.mandiri) + '</td><td class="r">' + angka(R.dikti) + '</td><td class="r">' + angka(tot) + '</td></tr></tfoot></table></div>';
}

/* ============================== dashboard ============================== */
Router.daftar('s', { judul: 'Dashboard', tata: 'staf', kerangka: 'dashboard', muat: function () { return [['rekap.unit', { tahun: (HST.s && HST.s.tahun) || TAHUN_INI }]]; }, render: function (ctx) {
  var st = ctx.st; st.tahun = st.tahun || TAHUN_INI; st.tw = st.tw || 0; st.fak = st.fak || ''; st.sumber = st.sumber || 'gabungan';
  return Q('rekap.unit', { tahun: st.tahun }).then(function (u) {
    if (ctx.basi()) return; var ref = refFak(), el = ctx.el, b = (Sesi.boot && Sesi.boot.badge) || {};
    function gambar() {
      var R = Rekap.ringkas(u, { triwulan: st.tw, fakultas: st.fak, sumber: st.sumber }, ref), pM = R.pakaiM, pD = R.pakaiD, tot = R.mandiri + R.dikti;
      var kpi = '<article class="kartu kolom xs"><span class="t-cap muted">Disetujui</span><p class="t-h1 num">' + angka(R.total) + '</p><span class="t-cap" style="color:var(--t-sukses)">Total Prestasi</span></article>' +
        '<article class="kartu kolom xs"><span class="t-cap muted">Lomba Mandiri</span><p class="t-h1 num" style="color:var(--tautan,var(--primary))">' + angka(R.mandiri) + '</p><span class="t-cap muted">' + (tot ? des(R.mandiri / tot * 100, 1) : '0') + '% dari total</span></article>' +
        '<article class="kartu kolom xs"><span class="t-cap muted">Diktisaintek</span><p class="t-h1 num" style="color:var(--t-dikti)">' + angka(R.dikti) + '</p><span class="t-cap muted">' + (tot ? des(R.dikti / tot * 100, 1) : '0') + '% dari total</span></article>' +
        '<article class="kartu kolom xs"><span class="t-cap muted">Total Juara</span><p class="t-h1 num">' + angka(R.juara) + '</p><span class="t-cap muted">Juara 1, 2, 3 (Mandiri)</span></article>' +
        '<a class="kartu klik kolom xs" href="#/s/verifikasi" style="background:var(--pending-c);border-color:var(--warning);color:var(--on-pending-c)"><span class="t-cap">Menunggu Verifikasi</span><p class="t-h1 num">' + angka(b.antre || 0) + '</p><span class="t-cap">' + (b.antre ? 'Perlu ditindaklanjuti' : 'Semua beres') + '</span></a>' +
        '<article class="kartu kolom xs"><span class="t-cap muted">Capaian IKU 3</span><p class="t-h1 num" style="color:var(--tautan,var(--primary))">' + (R.mhs ? des(R.capaian * 100, 3) + '%' : '–') + '</p><span class="t-cap muted">' + (R.mhs ? des(R.poin) + ' poin / ' + angka(R.mhs) + ' mhs aktif' : 'Isi mahasiswa aktif di Pengaturan') + '</span></article>';
      var maks = Math.max.apply(null, R.fakultas.map(function (f) { return f.total; }).concat([1]));
      var batang = R.fakultas.map(function (f) { var c = warnaFak(f.kode), hM = pM ? f.mandiri / maks * 130 : 0, hD = pD ? f.dikti / maks * 130 : 0; return '<div class="b" title="' + esc(f.nama) + ': Mandiri ' + f.mandiri + ', Diktisaintek ' + f.dikti + '"><span class="n">' + (f.total || '') + '</span><div class="tumpuk">' + (pD ? '<i style="height:' + hD + 'px;background:' + rgbaHex(c, .4) + '"></i>' : '') + (pM ? '<i style="height:' + hM + 'px;background:' + c + '"></i>' : '') + '</div><span class="x">' + esc(f.kode) + '</span></div>'; }).join('');
      var lgFak = pM && pD ? '<div class="baris"><span class="legenda"><i style="background:var(--ink)"></i>Pekat: Mandiri</span><span class="legenda"><i style="background:var(--ink);opacity:.4"></i>Pudar: Diktisaintek</span></div>' : '';
      var tT = R.tingkat.Regional + R.tingkat.Nasional + R.tingkat.Internasional || 1, palang = function (l, n, w) { return '<div class="palang"><div class="baris antara t-sm"><span>' + l + '</span><span class="num">' + angka(n) + ' (' + des(n / tT * 100, 1) + '%)</span></div><div class="rel"><i class="' + w + '" style="width:' + (n / tT * 100) + '%"></i></div></div>'; };
      var mTw = Math.max.apply(null, R.triwulan.map(function (t) { return (pM ? t[0] : 0) + (pD ? t[1] : 0); }).concat([1]));
      var tren = R.triwulan.map(function (t, i) { var n = (pM ? t[0] : 0) + (pD ? t[1] : 0); return '<div class="b" title="Triwulan ' + Rekap.ROM[i] + '"><span class="n">' + (n || '') + '</span><div class="tumpuk" style="width:44px">' + (pD ? '<i class="w-mint" style="height:' + (t[1] / mTw * 130) + 'px"></i>' : '') + (pM ? '<i class="w-primary" style="height:' + (t[0] / mTw * 130) + 'px"></i>' : '') + '</div><span class="x">TW ' + Rekap.ROM[i] + '</span></div>'; }).join('');
      var kel = Sesi.boot.ref.kelompok, mK = Math.max.apply(null, kel.map(function (k) { return R.kelompok[k]; }).concat([1])), WK = ['w-accent', 'w-abu', 'w-warn', 'w-primary', 'w-mint', 'w-deep'];
      var sebar = kel.map(function (k, i) { return '<div class="b"><span class="n">' + (R.kelompok[k] || '') + '</span><div class="tumpuk" style="width:36px"><i class="' + WK[i] + '" style="height:' + (R.kelompok[k] / mK * 130) + 'px"></i></div><span class="x">' + esc(k) + '</span></div>'; }).join('');
      var lg = '<div class="baris">' + (pM ? '<span class="legenda"><i class="w-primary"></i>Mandiri</span>' : '') + (pD ? '<span class="legenda"><i class="w-mint"></i>Diktisaintek</span>' : '') + '</div>';
      var kartuG = function (judul, isi, kanan) { return '<article class="kartu kolom"><div class="baris antara bungkus"><h2 class="t-h3">' + judul + '</h2>' + (kanan || '') + '</div>' + isi + '</article>'; };
      $('#dIsi', el).innerHTML = '<div class="baris antara bungkus"><div class="seg" role="tablist" aria-label="Sumber Data Prestasi" id="dSumber">' + [['mandiri', 'Umum (Mandiri)'], ['dikti', 'Kemendiktisaintek'], ['gabungan', 'Gabungan']].map(function (x) { return '<button role="tab" data-s="' + x[0] + '" aria-selected="' + (st.sumber === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<a class="btn" href="#/s/rekap">' + ik('download', 'sm') + 'Ekspor Rekap</a></div><section aria-label="Indikator Kinerja Utama" class="grid g6">' + kpi + '</section>' +
        (tot ? '<section aria-label="Grafik Capaian" class="grid g1-md2">' + kartuG('Prestasi per Fakultas', '<div class="batang">' + batang + '</div>', lgFak) +
          kartuG('Sebaran per Tingkat <span class="t-cap muted">(Mandiri)</span>', '<div class="kolom" style="justify-content:center;flex:1">' + palang('Provinsi / Wilayah', R.tingkat.Regional, 'w-mint') + palang('Nasional', R.tingkat.Nasional, 'w-primary') + palang('Internasional', R.tingkat.Internasional, 'w-accent') + '</div>') +
          kartuG('Tren per Triwulan', '<div class="batang" style="grid-auto-columns:minmax(60px,1fr)">' + tren + '</div>', lg) + kartuG('Sebaran Capaian <span class="t-cap muted">(Mandiri)</span>', '<div class="batang" style="grid-auto-columns:minmax(54px,1fr)">' + sebar + '</div>') + '</section>' +
          '<section aria-label="Ringkasan Rekap" class="kartu rapat"><div class="kartu-kepala"><h2 class="t-h3">Ringkasan Rekap per Fakultas</h2><a class="tautan" href="#/s/rekap">Lihat Rekap Lengkap' + ik('arrow-right', 'sm') + '</a></div>' +
          tabelFakHtml(R, tot) + '</section>'
          : '<div class="kartu">' + kosong('bar-chart', 'Belum ada prestasi disetujui untuk saringan ini', 'Grafik muncul setelah ada prestasi berstatus Disetujui atau data Kemendiktisaintek.', Sesi.pimpinan() ? '<a class="btn garis" href="#/s/impor">' + ik('upload', 'sm') + 'Impor Data Lama</a>' : '') + '</div>');
    }
    el.style.display = 'contents';
    el.innerHTML = kepalaStaf('Dashboard Capaian IKU 3', 'Pemantauan prestasi Mandiri & Kemendiktisaintek Universitas Sriwijaya',
      '<select class="input sempit-th" id="dTahun" aria-label="Filter Tahun" title="Filter Tahun">' + opsiPilih(u.tahunAda, st.tahun) + '</select><select class="input" id="dTw" aria-label="Filter Periode">' + opsiPilih([{ v: 0, t: 'Semua Triwulan' }, { v: 1, t: 'Triwulan I' }, { v: 2, t: 'Triwulan II' }, { v: 3, t: 'Triwulan III' }, { v: 4, t: 'Triwulan IV' }], st.tw) + '</select>' +
      '<select class="input" id="dFak" aria-label="Filter Fakultas">' + opsiPilih(ref.map(function (f) { return { v: f.kode, t: f.nama }; }), st.fak, 'Semua Fakultas') + '</select>') + '<main class="staf-isi" id="dIsi"></main>';
    gambar();
    $('#dTahun', el).onchange = function (e) { st.tahun = e.target.value; ctx.muatUlang(); };
    $('#dTw', el).onchange = function (e) { st.tw = +e.target.value; gambar(); }; $('#dFak', el).onchange = function (e) { st.fak = e.target.value; gambar(); };
    ctx.on('click', '#dSumber button', function (e, t) { st.sumber = t.getAttribute('data-s'); gambar(); });
  });
} });

/* ============================== antrean verifikasi ============================== */
function kolomPengajuan(pilih) {
  return (pilih ? [{ l: '<input type="checkbox" class="cek" data-semua aria-label="Pilih semua">', k: 'sempit', f: function (r) { return '<input type="checkbox" class="cek" data-pilih="' + esc(r.id) + '" aria-label="Pilih ' + esc(r.nama) + '">'; } }] : []).concat([
    { l: 'Mahasiswa', f: function (r) { return '<span class="tebal" style="font-weight:700">' + esc(r.nama) + '</span><br><span class="t-cap muted num">' + esc(r.nim) + ' · ' + esc(kodeFak(r.fakultas)) + '</span>'; } },
    { l: 'Kegiatan', f: function (r) { return esc(r.kegiatan) + (r.jenis === 'Kelompok' ? ' <span class="chip garis">Tim</span>' : ''); } },
    { l: 'Capaian', f: function (r) { return '<div class="baris bungkus">' + (r.capaian ? chipCapaian(r.capaian) : '') + (r.kategori ? chipTingkat(r.kategori) : '') + '</div>'; } },
    { l: 'Tanggal', k: 'sempit', f: function (r) { return '<span class="num">' + esc(tgl(r.tgl)) + '</span>'; } },
    { l: 'Bukti', k: 'sempit', f: function (r) { return r.lengkap ? '<span class="chip setuju">' + ik('check', 'sm') + 'Lengkap</span>' : '<span class="chip perbaikan">Belum lengkap</span>'; } },
    { l: 'Status', k: 'sempit', f: function (r) { return chipStatus(r.status); } }]);
}
Router.daftar('s/verifikasi', { judul: 'Verifikasi', tata: 'staf', kerangka: 'tabel', muat: function () { return [['prestasi.daftar', { lingkup: 'antre' }]]; }, render: function (ctx) {
  return Q('prestasi.daftar', { lingkup: 'antre' }).then(function (p) {
    if (ctx.basi()) return; var st = ctx.st, el = ctx.el, pim = Sesi.pimpinan(); st.tab = st.tab || (pim && !p.baris.some(function (r) { return r.status === 'Menunggu Verifikasi'; }) && p.baris.some(function (r) { return r.status === 'Terverifikasi Petugas'; }) ? 'Terverifikasi Petugas' : 'Menunggu Verifikasi'); st.q = st.q || ''; st.pilih = {};
    var TAB = ['Menunggu Verifikasi', 'Terverifikasi Petugas', 'Perlu Perbaikan'], hit = function (s) { return p.baris.filter(function (r) { return r.status === s; }).length; };
    function isi() {
      var q = st.q.toLowerCase(), a = p.baris.filter(function (r) { return r.status === st.tab && (!q || (r.nama + ' ' + r.nim + ' ' + r.kegiatan).toLowerCase().indexOf(q) > -1); }), bisaPilih = st.tab !== 'Perlu Perbaikan' && (pim || st.tab === 'Menunggu Verifikasi'), n = halamanNav(st, a.length);
      st.urut = a.map(function (r) { return r.id; });
      return a.length ? tabelHtml(kolomPengajuan(bisaPilih), potongBaris(a, n), { klik: function (r) { return r.id; } }) + n.html : kosong('clipboard-check', st.tab === 'Menunggu Verifikasi' ? 'Antrean kosong. Kerja bagus!' : 'Tidak ada pengajuan di sini', st.q ? 'Tidak ada yang cocok dengan pencarian.' : 'Pengajuan baru dari mahasiswa akan muncul di sini.');
    }
    el.style.display = 'contents';
    el.innerHTML = kepalaStaf('Antrean Verifikasi', 'Tahap 1: petugas memeriksa kelengkapan bukti · Tahap 2: admin memberi persetujuan akhir') + '<main class="staf-isi"><div class="saring"><div class="seg" role="tablist" id="vTab">' + TAB.map(function (t) { return '<button role="tab" data-t="' + t + '" aria-selected="' + (st.tab === t) + '">' + t + '<span class="hit">' + hit(t) + '</span></button>'; }).join('') + '</div>' +
      '<div class="dgn-ikon cari tumbuh">' + ik('search') + '<input class="input" id="vQ" placeholder="Cari nama, NIM, atau kegiatan…" value="' + esc(st.q) + '" aria-label="Cari pengajuan"></div></div>' +
      '<div class="kartu rapat"><div id="vMassal" class="kartu-kepala" hidden style="background:var(--primary-c)"><span class="t-label" id="vJml"></span><div class="baris"><button class="btn kecil" id="vAksi"></button></div></div><div id="vIsi">' + isi() + '</div></div></main>';
    function massal() { var n = Object.keys(st.pilih).length, b = $('#vMassal', el); b.hidden = !n; $('#vJml', el).textContent = n + ' pengajuan dipilih'; $('#vAksi', el).innerHTML = ik('check', 'sm') + (pim ? 'Setujui Terpilih' : 'Loloskan Terpilih'); }
    function segar() { st.pilih = {}; $('#vIsi', el).innerHTML = isi(); massal(); }
    ctx.on('click', '#vTab button', function (e, t) { st.tab = t.getAttribute('data-t'); st.hal = 1; $$('#vTab button', el).forEach(function (b) { b.setAttribute('aria-selected', b === t); }); segar(); });
    $('#vQ', el).addEventListener('input', debounce(function (e) { st.q = e.target.value; st.hal = 1; segar(); }, 150));
    ctx.on('change', '[data-per]', function (e, t) { st.per = t.value; st.hal = 1; segar(); });
    ctx.on('click', '[data-hal]', function (e, t) { st.hal = +t.getAttribute('data-hal'); segar(); gulirTabelAtas(el); });
    ctx.on('change', '[data-pilih]', function (e, t) { if (t.checked) st.pilih[t.getAttribute('data-pilih')] = 1; else delete st.pilih[t.getAttribute('data-pilih')]; massal(); });
    ctx.on('change', '[data-semua]', function (e, t) { $$('[data-pilih]', el).forEach(function (c) { c.checked = t.checked; if (t.checked) st.pilih[c.getAttribute('data-pilih')] = 1; else delete st.pilih[c.getAttribute('data-pilih')]; }); massal(); });
    ctx.on('click', 'tr[data-baris]', function (e, t) { if (e.target.closest('input,button,a')) return; HST['s/detail'] = { urut: st.urut, dari: '#/s/verifikasi' }; location.hash = '#/s/detail/' + encodeURIComponent(t.getAttribute('data-baris')); });
    ctx.on('click', '#vAksi', function (e, t) {
      var ids = Object.keys(st.pilih), aksi = pim ? 'setuju' : 'lolos';
      konfirmasi((pim ? 'Setujui' : 'Loloskan verifikasi untuk') + ' <b>' + ids.length + ' pengajuan</b> terpilih? Pastikan buktinya sudah diperiksa.', { ok: pim ? 'Setujui' : 'Loloskan', centang: pim ? { label: 'Tampilkan di galeri publik', nilai: false } : null }).then(function (y) {
        if (!y) return;
        sibuk(t, T('prestasi.verifikasi', { ids: ids, aksi: aksi, publik: y.centang ? true : undefined }, { lengkap: true, sesudah: [['prestasi.daftar', { lingkup: 'antre' }], ['auth.boot', {}]] })).then(function (res) { terapkanBootDari(res, 1); toast(res.data.pesan, 'ok'); ctx.muatUlang(); }).catch(galat);
      });
    });
  });
} });

Router.daftar('s/detail', { judul: 'Detail Pengajuan', tata: 'staf', kerangka: 'tabel', muat: function (q, arg) { return arg ? [['prestasi.detail', { id: decodeURIComponent(arg) }]] : []; }, render: function (ctx) {
  var id = decodeURIComponent(ctx.arg), st = ctx.st, dari = st.dari || '#/s/prestasi';
  return Q('prestasi.detail', { id: id }).then(function (x) {
    if (ctx.basi()) return; var d = x.data, h = x.hak, el = ctx.el, pim = Sesi.pimpinan(), urut = st.urut || [], ix = urut.indexOf(id), berikut = ix > -1 ? urut[ix + 1] : '';
    var aksi = '';
    if (h.ubah) aksi += '<a class="btn netral" href="#/s/input/' + encodeURIComponent(id) + '">' + ik('pencil', 'sm') + '<span>Ubah Data</span></a>';
    if (h.verif) aksi += '<button class="btn bahaya-halus" data-v="perbaikan">' + ik('alert-circle', 'sm') + '<span>Minta Perbaikan</span></button>';
    if (h.setuju) aksi += '<button class="btn bahaya-halus" data-v="tolak">' + ik('x-circle', 'sm') + '<span>Tolak</span></button>';
    if (h.verif && d.status === 'Menunggu Verifikasi' && !pim) aksi += '<button class="btn sukses tumbuh" data-v="lolos">' + ik('shield-check', 'sm') + 'Loloskan Verifikasi</button>';
    if (h.setuju) aksi += '<button class="btn sukses tumbuh" data-v="setuju">' + ik('check-circle', 'sm') + 'Setujui</button>';
    if (h.batal) aksi += '<button class="btn netral" data-v="batal">' + ik('undo', 'sm') + '<span>Batalkan Persetujuan</span></button>';
    if (h.publik) aksi += '<button class="btn ' + (d.publik === 'YA' ? 'netral' : '') + ' tumbuh" id="pub">' + ik(d.publik === 'YA' ? 'eye-off' : 'globe', 'sm') + (d.publik === 'YA' ? 'Sembunyikan dari Publik' : 'Tampilkan di Galeri Publik') + '</button>';
    if (h.hapus) aksi += '<button class="btn bahaya-halus ikon" id="hps" aria-label="Hapus pengajuan">' + ik('trash', 'sm') + '</button>';
    el.style.display = 'contents';
    el.innerHTML = '<header class="staf-kepala"><div class="baris"><a class="btn netral ikon kecil" href="' + dari + '" aria-label="Kembali">' + ik('arrow-left') + '</a><div><h1 class="t-h2">Detail Pengajuan</h1><p class="t-cap muted">' + esc(d.id) + (ix > -1 ? ' · ' + (ix + 1) + ' dari ' + urut.length + ' di antrean' : '') + '</p></div></div>' +
      (berikut ? '<a class="btn netral kecil" href="#/s/detail/' + encodeURIComponent(berikut) + '">Berikutnya' + ik('chevron-right', 'sm') + '</a>' : '') + '</header><main class="staf-isi" style="max-width:960px;width:100%;margin:0 auto;gap:16px">' + Detail.html(x) + (aksi ? '<div class="aksi-lengket baris bungkus">' + aksi + '</div>' : '') + '</main>';
    ctx.on('click', '[data-berkas]', function (e, t) { bukaBerkas(d.id, t.getAttribute('data-berkas'), t); });
    function setelah(res) { terapkanBootDari(res, 1); toast(res.data.pesan, 'ok'); if (berikut && /lolos|setuju|perbaikan|tolak/.test(res.aksi)) location.hash = '#/s/detail/' + encodeURIComponent(berikut); else ctx.muatUlang(); }
    ctx.on('click', '[data-v]', function (e, t) {
      var a = t.getAttribute('data-v'), perluCatatan = a === 'perbaikan' || a === 'tolak';
      var teks = { lolos: 'Bukti sudah lengkap dan sesuai? Pengajuan diteruskan ke Admin untuk persetujuan akhir.', setuju: (x.lengkap ? '' : '<div class="catatan warn" style="margin-bottom:12px">' + ik('alert-triangle') + '<span>Bukti belum lengkap (sertifikat, surat tugas, atau SK). Tetap setujui?</span></div>') + 'Setujui prestasi ini? Data langsung masuk rekap, dashboard, dan perhitungan poin.',
        perbaikan: 'Kembalikan pengajuan ke mahasiswa untuk diperbaiki. Catatan Anda dikirim lewat WhatsApp dan email.', tolak: 'Tolak pengajuan ini? Mahasiswa menerima catatan Anda lewat WhatsApp dan email.', batal: 'Batalkan persetujuan? Prestasi keluar dari rekap dan kembali ke status Terverifikasi Petugas.' }[a];
      konfirmasi(teks, { judul: { lolos: 'Loloskan Verifikasi', setuju: 'Setujui Prestasi', perbaikan: 'Minta Perbaikan', tolak: 'Tolak Pengajuan', batal: 'Batalkan Persetujuan' }[a], ok: { lolos: 'Loloskan', setuju: 'Setujui', perbaikan: 'Kirim Catatan', tolak: 'Tolak', batal: 'Batalkan Persetujuan' }[a], bahaya: a === 'tolak',
        catatan: perluCatatan ? { label: 'Catatan untuk mahasiswa', wajib: true, placeholder: 'Mis. Mohon unggah ulang surat tugas yang sudah ditandatangani.' } : a === 'batal' ? { label: 'Alasan pembatalan', wajib: false } : null, centang: a === 'setuju' ? { label: 'Tampilkan di galeri publik', nilai: d.publik === 'YA' } : null }).then(function (y) {
        if (!y) return;
        sibuk(t, T('prestasi.verifikasi', { id: id, aksi: a, catatan: y.catatan || '', publik: a === 'setuju' ? !!y.centang : undefined }, { lengkap: true, sesudah: [['prestasi.daftar', { lingkup: 'antre' }], ['auth.boot', {}], ['prestasi.detail', { id: id }]].concat(berikut ? [['prestasi.detail', { id: berikut }]] : []) })).then(function (res) { res.aksi = a; setelah(res); }).catch(galat);
      });
    });
    ctx.on('click', '#pub', function (e, t) { sibuk(t, T('prestasi.publik', { id: id, publik: d.publik !== 'YA' }, { lengkap: true, sesudah: [['prestasi.detail', { id: id }]] })).then(function (res) { toast(res.data.pesan, 'ok'); ctx.muatUlang(); }).catch(galat); });
    ctx.on('click', '#hps', function (e, t) { konfirmasi('Hapus pengajuan <b>' + esc(d.kegiatan || d.id) + '</b> beserta daftar anggotanya? Tindakan ini tidak dapat dibatalkan.', { bahaya: true, ok: 'Hapus', judul: 'Hapus Pengajuan' }).then(function (y) { if (y) sibuk(t, T('prestasi.hapus', { id: id })).then(function (r) { toast(r.pesan, 'ok'); location.hash = dari; }).catch(galat); }); });
  });
} });

/* ============================== data prestasi (semua) + input atas nama mahasiswa ============================== */
Router.daftar('s/prestasi', { judul: 'Data Prestasi', tata: 'staf', kerangka: 'tabel', muat: function () { return [['prestasi.daftar', { lingkup: (HST['s/prestasi'] && HST['s/prestasi'].tahun) || TAHUN_INI }]]; }, render: function (ctx) {
  var st = ctx.st; st.tahun = st.tahun || TAHUN_INI; st.status = st.status || ''; st.fak = st.fak || ''; st.q = st.q || '';
  return Q('prestasi.daftar', { lingkup: st.tahun }).then(function (p) {
    if (ctx.basi()) return; var el = ctx.el;
    function isi() {
      var q = st.q.toLowerCase(), a = p.baris.filter(function (r) { return (!st.status || r.status === st.status) && (!st.fak || r.fakultas === st.fak) && (!q || (r.nama + ' ' + r.nim + ' ' + r.kegiatan + ' ' + r.id).toLowerCase().indexOf(q) > -1); }), n = halamanNav(st, a.length);
      st.urut = a.slice(0, 300).map(function (r) { return r.id; });
      return a.length ? '<div class="kartu-kepala"><span class="t-cap muted">' + angka(a.length) + ' data · ' + angka(a.filter(function (r) { return r.status === 'Disetujui'; }).length) + ' disetujui</span></div>' + tabelHtml(kolomPengajuan(false), potongBaris(a, n), { klik: function (r) { return r.id; } }) + n.html
        : kosong('trophy', 'Belum ada data prestasi', st.q || st.status || st.fak ? 'Tidak ada yang cocok dengan saringan.' : 'Data muncul setelah mahasiswa mengajukan, staf menginput, atau data lama diimpor.', '<a class="btn" href="#/s/input">' + ik('plus', 'sm') + 'Input Prestasi</a>');
    }
    el.style.display = 'contents';
    el.innerHTML = kepalaStaf('Data Prestasi', 'Seluruh pengajuan Lomba Mandiri tahun ' + st.tahun, '<a class="btn" href="#/s/input">' + ik('plus', 'sm') + 'Input Prestasi</a>') + '<main class="staf-isi"><div class="saring"><select class="input sempit-th" id="pT" aria-label="Tahun" title="Tahun">' + opsiPilih(p.tahunAda, st.tahun) + '</select><select class="input" id="pS" aria-label="Status">' + opsiPilih(Sesi.boot.ref.pilihan.status, st.status, 'Semua Status') + '</select>' +
      '<select class="input" id="pF" aria-label="Fakultas">' + opsiPilih(opsiFakultas(), st.fak, 'Semua Fakultas') + '</select><div class="dgn-ikon cari tumbuh">' + ik('search') + '<input class="input" id="pQ" placeholder="Cari nama, NIM, kegiatan, atau ID…" value="' + esc(st.q) + '" aria-label="Cari"></div></div><div class="kartu rapat" id="pIsi">' + isi() + '</div></main>';
    var segar = function () { $('#pIsi', el).innerHTML = isi(); };
    $('#pT', el).onchange = function (e) { st.tahun = e.target.value; st.hal = 1; ctx.muatUlang(); };
    $('#pS', el).onchange = function (e) { st.status = e.target.value; st.hal = 1; segar(); }; $('#pF', el).onchange = function (e) { st.fak = e.target.value; st.hal = 1; segar(); };
    $('#pQ', el).addEventListener('input', debounce(function (e) { st.q = e.target.value; st.hal = 1; segar(); }, 150));
    ctx.on('change', '[data-per]', function (e, t) { st.per = t.value; st.hal = 1; segar(); });
    ctx.on('click', '[data-hal]', function (e, t) { st.hal = +t.getAttribute('data-hal'); segar(); gulirTabelAtas(el); });
    ctx.on('click', 'tr[data-baris]', function (e, t) { HST['s/detail'] = { urut: st.urut, dari: '#/s/prestasi' }; location.hash = '#/s/detail/' + encodeURIComponent(t.getAttribute('data-baris')); });
  });
} });
Router.daftar('s/input', { judul: 'Input Prestasi', tata: 'staf', kerangka: 'tabel', tanpaSegar: true, muat: function (q, arg) { return arg ? [['prestasi.detail', { id: decodeURIComponent(arg) }]] : []; }, render: function (ctx) {
  var id = ctx.arg ? decodeURIComponent(ctx.arg) : '';
  return FormPrestasi.pasang(ctx, { staf: true, id: id, kembali: id ? '#/s/detail/' + encodeURIComponent(id) : '#/s/prestasi', sesudahKirim: function (idBaru) { location.hash = '#/s/detail/' + encodeURIComponent(idBaru); } });
} });

/* ============================== Kemendiktisaintek ============================== */
Router.daftar('s/dikti', { judul: 'Diktisaintek', tata: 'staf', kerangka: 'tabel', muat: function () { return [['dikti.daftar', { tahun: (HST['s/dikti'] && HST['s/dikti'].tahun) || TAHUN_INI }]]; }, render: function (ctx) {
  var st = ctx.st; st.tahun = st.tahun || TAHUN_INI; st.jenis = st.jenis || ''; st.q = st.q || '';
  return Q('dikti.daftar', { tahun: st.tahun }).then(function (p) {
    if (ctx.basi()) return; var el = ctx.el, JENIS = Sesi.boot.ref.pilihan.jenis_dikti; st.pilih = {};
    function isi() {
      var q = st.q.toLowerCase(), a = p.baris.filter(function (r) { return (!st.jenis || r.jenis === st.jenis) && (!q || (r.nama + ' ' + r.nim + ' ' + r.no_st).toLowerCase().indexOf(q) > -1); }), n = halamanNav(st, a.length);
      return a.length ? tabelHtml([{ l: '<input type="checkbox" class="cek" data-semua aria-label="Pilih semua">', k: 'sempit', f: function (r) { return '<input type="checkbox" class="cek" data-pilih="' + esc(r.id) + '" aria-label="Pilih">'; } }, { l: 'Kegiatan', k: 'sempit', f: function (r) { return '<span class="chip mint">' + esc(r.jenis) + '</span>'; } },
        { l: 'Mahasiswa', f: function (r) { return '<span style="font-weight:700">' + esc(r.nama) + '</span><br><span class="t-cap muted num">' + esc(r.nim) + '</span>'; } }, { l: 'Fakultas / Prodi', f: function (r) { return esc(kodeFak(r.fakultas)) + '<br><span class="t-cap muted">' + esc(r.prodi) + '</span>'; } },
        { l: 'Surat Tugas', f: function (r) { return '<span class="num">' + esc(r.no_st || '-') + '</span><br><span class="t-cap muted">' + esc(r.penyelenggara) + '</span>'; } }, { l: 'Tanggal', k: 'sempit', f: function (r) { return '<span class="num">' + esc(tgl(r.tgl)) + '</span><br><span class="t-cap muted">TW ' + (Rekap.ROM[r.triwulan - 1] || '-') + '</span>'; } },
        { l: 'Berita', k: 'sempit c', f: function (r) { return r.tautan ? '<a href="' + esc(r.tautan) + '" target="_blank" rel="noopener" aria-label="Buka tautan pemberitaan">' + ik('external-link') + '</a>' : '-'; } }, { l: '', k: 'sempit', f: function (r) { return '<button class="btn netral ikon kecil" data-ubah="' + esc(r.id) + '" aria-label="Ubah">' + ik('pencil', 'sm') + '</button>'; } }], potongBaris(a, n)) + n.html
        : kosong('database', 'Belum ada data ' + (st.jenis || 'Kemendiktisaintek') + ' ' + st.tahun, 'Tambahkan satu per satu atau impor daftar mahasiswa dari Excel.', '<div class="baris"><button class="btn" data-tambah>' + ik('plus', 'sm') + 'Tambah Data</button><a class="btn garis" href="#/s/impor?target=dikti">' + ik('upload', 'sm') + 'Impor Excel</a></div>');
    }
    el.style.display = 'contents';
    el.innerHTML = kepalaStaf('Lomba Kemendiktisaintek', 'Daftar mahasiswa per kegiatan · triwulan dihitung otomatis dari tanggal pelaksanaan', '<a class="btn garis" href="#/s/impor?target=dikti">' + ik('upload', 'sm') + 'Impor Excel</a><button class="btn" data-tambah>' + ik('plus', 'sm') + 'Tambah Data</button>') +
      '<main class="staf-isi"><div class="saring"><select class="input sempit-th" id="kT" aria-label="Tahun" title="Tahun">' + opsiPilih(p.tahunAda, st.tahun) + '</select><select class="input" id="kJ" aria-label="Jenis kegiatan">' + opsiPilih(JENIS, st.jenis, 'Semua Kegiatan') + '</select><div class="dgn-ikon cari tumbuh">' + ik('search') + '<input class="input" id="kQ" placeholder="Cari nama, NIM, atau nomor surat tugas…" value="' + esc(st.q) + '" aria-label="Cari"></div></div>' +
      '<div class="baris bungkus">' + JENIS.map(function (j) { var n = p.baris.filter(function (r) { return r.jenis === j; }).length; return n ? '<span class="chip garis">' + esc(j) + ' <b style="color:var(--ink)">' + n + '</b></span>' : ''; }).join('') + '<span class="chip biru">Total <b>' + p.baris.length + '</b></span></div>' +
      '<div class="kartu rapat"><div id="kMassal" class="kartu-kepala" hidden style="background:var(--danger-c)"><span class="t-label" id="kJml"></span><button class="btn bahaya kecil" id="kHapus">' + ik('trash', 'sm') + 'Hapus Terpilih</button></div><div id="kIsi">' + isi() + '</div></div></main>';
    var segar = function () { st.pilih = {}; $('#kIsi', el).innerHTML = isi(); massal(); }, massal = function () { var n = Object.keys(st.pilih).length; $('#kMassal', el).hidden = !n; $('#kJml', el).textContent = n + ' data dipilih'; };
    $('#kT', el).onchange = function (e) { st.tahun = e.target.value; st.hal = 1; ctx.muatUlang(); }; $('#kJ', el).onchange = function (e) { st.jenis = e.target.value; st.hal = 1; segar(); };
    $('#kQ', el).addEventListener('input', debounce(function (e) { st.q = e.target.value; st.hal = 1; segar(); }, 150));
    ctx.on('change', '[data-per]', function (e, t) { st.per = t.value; st.hal = 1; segar(); });
    ctx.on('click', '[data-hal]', function (e, t) { st.hal = +t.getAttribute('data-hal'); segar(); gulirTabelAtas(el); });
    ctx.on('change', '[data-pilih]', function (e, t) { if (t.checked) st.pilih[t.getAttribute('data-pilih')] = 1; else delete st.pilih[t.getAttribute('data-pilih')]; massal(); });
    ctx.on('change', '[data-semua]', function (e, t) { $$('[data-pilih]', el).forEach(function (c) { c.checked = t.checked; if (t.checked) st.pilih[c.getAttribute('data-pilih')] = 1; else delete st.pilih[c.getAttribute('data-pilih')]; }); massal(); });
    var sesudah = [['dikti.daftar', { tahun: st.tahun }]];
    function form(r) {
      r = r || { jenis: st.jenis || '', tgl: '' };
      var m = modal({ judul: r.id ? 'Ubah Data Diktisaintek' : 'Tambah Data Diktisaintek', isi: '<form id="fK" class="kolom" novalidate>' + F.pilih('jenis', 'Jenis kegiatan', JENIS, { value: r.jenis }) + '<div class="grid g1-md2" style="gap:12px 16px">' + F.teks('nama', 'Nama mahasiswa', { value: r.nama }) + F.teks('nim', 'NIM', { value: r.nim, mode: 'numeric', tabular: true, hint: 'Fakultas terisi otomatis dari NIM bila dikosongkan.' }) +
        F.pilih('fakultas', 'Fakultas', opsiFakultas(), { value: r.fakultas, kosong: 'Otomatis dari NIM' }) + '<label class="field"><span>Program Studi</span><select class="input" name="prodi" data-v="' + esc(r.prodi) + '"></select></label>' + F.teks('no_st', 'Nomor surat tugas', { value: r.no_st, wajib: false }) + F.teks('tgl', 'Tanggal pelaksanaan', { type: 'date', value: r.tgl }) + '</div>' +
        F.teks('penyelenggara', 'Penyelenggara', { value: r.penyelenggara || 'Kemendiktisaintek' }) + F.teks('tautan', 'Tautan pemberitaan', { type: 'url', value: r.tautan, placeholder: 'https://…', wajib: false }) + '</form>', kaki: '<button class="btn netral" data-tutup>Batal</button><button class="btn" id="sK">' + ik('save', 'sm') + 'Simpan</button>' });
      pilihFakProdi(m.el, 'fakultas', 'prodi');
      $('#sK', m.el).onclick = function (e) { var v = F.ambil($('#fK', m.el)); v.id = r.id; sibuk(e.currentTarget, T('dikti.simpan', v, { sesudah: sesudah })).then(function (h) { m.tutup(); toast(h.pesan, 'ok'); ctx.muatUlang(); }).catch(function (er) { if (er.fields) F.galat(m.el, er.fields); galat(er); }); };
    }
    ctx.on('click', '[data-tambah]', function () { form(null); });
    ctx.on('click', '[data-ubah]', function (e, t) { form(p.baris.filter(function (r) { return r.id === t.getAttribute('data-ubah'); })[0]); });
    ctx.on('click', '#kHapus', function (e, t) { var ids = Object.keys(st.pilih); konfirmasi('Hapus <b>' + ids.length + ' data</b> Kemendiktisaintek terpilih? Rekap ikut berubah.', { bahaya: true, ok: 'Hapus', judul: 'Hapus Data' }).then(function (y) { if (y) sibuk(t, T('dikti.hapus', { ids: ids }, { sesudah: sesudah })).then(function (h) { toast(h.pesan, 'ok'); ctx.muatUlang(); }).catch(galat); }); });
  });
} });

/* ============================== rekap & ekspor ============================== */
function rekapHtml(t, ref, o) {
  o = o || {};
  var grup = {}; (t.grup || []).forEach(function (g) { grup[g] = 1; }); var rata = t.rata || [], n = t.baris.length ? t.baris[0].length : (t.kaki && t.kaki[0] ? t.kaki[0].length : 1);
  var ikut = Tema.saatIni().tabel === 'fakultas', peta = {}; (ref || []).forEach(function (f) { peta[f.nama] = f.kode; });
  var dataIdx = [], grpAktif = -1;
  t.baris.forEach(function (b, i) { if (grup[i]) grpAktif = i; else dataIdx.push({ i: i, g: grpAktif }); });
  var isiBaris = dataIdx.map(function (d) { return t.baris[d.i]; }), fakBaris = isiBaris.filter(function (b) { return peta[b[0]] !== undefined; });
  var faktabel = ikut && isiBaris.length > 0 && fakBaris.length === isiBaris.length;          // tabel per fakultas: setiap baris = satu fakultas
  var tunggal = faktabel && fakBaris.length === 1 ? warnaFak(peta[fakBaris[0][0]]) : '';
  var pita = faktabel && fakBaris.length > 1 ? 'linear-gradient(90deg,' + fakBaris.map(function (b, i) { return warnaFak(peta[b[0]]) + ' ' + (i / fakBaris.length * 100) + '% ' + ((i + 1) / fakBaris.length * 100) + '%'; }).join(',') + ')' : '';
  var gayaTh = tunggal ? ' style="background:' + tunggal + ';color:' + Tema.teksDi(tunggal) + '"' : '';
  var sel = function (v, i, kiri) { var r = rata[i] || (i === 0 ? 'l' : 'r'), gaya = kiri ? ' style="border-left:6px solid ' + kiri + '"' : '';
    return '<td class="' + (r === 'l' ? '' : r) + (v === 0 ? ' nol' : '') + '"' + gaya + '>' + (typeof v === 'number' ? angka(v) : /^https?:\/\//.test(v) ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">tautan</a>' : esc(v == null ? '' : v)) + '</td>'; };
  var nav = o.st ? halamanNav(o.st, dataIdx.length) : { mulai: 0, per: dataIdx.length, semua: true, html: '' };
  var tampil = [];
  if (!o.st || nav.semua || dataIdx.length <= nav.per) {
    t.baris.forEach(function (b, i) { tampil.push({ b: b, i: i, isGrup: !!grup[i] }); });
  } else {
    var lastG = -1;
    dataIdx.slice(nav.mulai, nav.mulai + nav.per).forEach(function (d) {
      if (d.g > -1 && d.g !== lastG) { tampil.push({ b: t.baris[d.g], i: d.g, isGrup: true }); lastG = d.g; }
      tampil.push({ b: t.baris[d.i], i: d.i, isGrup: false });
    });
  }
  var cur = '';                                                                      // warna fakultas grup yang sedang berlaku
  var badan = tampil.length ? tampil.map(function (row) {
    var b = row.b, i = row.i;
    if (row.isGrup) {
      var nm = String(b[0]).replace(/ \(\d+\)$/, ''), fk = peta[nm];
      if (ikut && fk !== undefined) { var gc = warnaFak(fk); cur = gc; return '<tr class="grup"><td colspan="' + n + '" style="background:' + gc + ';color:' + Tema.teksDi(gc) + '">' + esc(b[0]) + '</td></tr>'; }
      cur = ''; return '<tr class="grup"><td colspan="' + n + '">' + esc(b[0]) + '</td></tr>';
    }
    var c = null, pos = -1;
    if (ikut) { for (var j = 0; j < b.length; j++) { if (peta[b[j]] !== undefined) { c = warnaFak(peta[b[j]]); pos = j; break; } } if (!c && cur) c = cur; }
    var latar = c ? ' style="background:' + rgbaHex(c, faktabel ? (i % 2 ? .3 : .22) : .12) + '"' : '';
    return '<tr' + latar + '>' + b.map(function (v, j) { return sel(v, j, j === pos ? c : null); }).join('') + '</tr>';
  }).join('') : '<tr><td colspan="' + n + '" class="c muted" style="padding:24px">Belum ada data untuk saringan ini.</td></tr>';
  var kepala = t.kepala.map(function (bar) { return '<tr>' + bar.map(function (c) { return '<th' + (c.cs ? ' colspan="' + c.cs + '"' : '') + (c.rs ? ' rowspan="' + c.rs + '"' : '') + gayaTh + '>' + esc(c.t) + '</th>'; }).join('') + '</tr>'; }).join('') +
    (pita ? '<tr><td colspan="' + n + '" style="padding:0;height:6px;background:' + pita + '"></td></tr>' : '');
  var kaki = (t.kaki || []).length ? '<tfoot>' + (t.kaki || []).map(function (b) { return '<tr>' + b.map(function (v, j) { return sel(v, j, null); }).join('') + '</tr>'; }).join('') + '</tfoot>' : '';
  return '<div class="tabel-wadah' + (o.tanpaBatas ? ' tanpa-batas' : '') + '"><table class="tabel rekap' + (ikut && (faktabel || fakBaris.length) ? ' warna-fak' : '') + '"><thead>' + kepala + '</thead><tbody>' + badan + '</tbody>' + kaki + '</table></div>' + nav.html;
}
function lembarRekap(t) { var L = Rekap.keLarik(t); return { nama: t.label, larik: L.larik, gabung: L.gabung, kepalaMulai: L.kepalaMulai, kepalaAkhir: L.kepalaAkhir, kakiMulai: L.kakiMulai, dataAkhir: L.dataAkhir, grup: L.grup, lebar: L.lebar, lebarKolom: t.lebar }; }
Router.daftar('s/rekap', { judul: 'Rekap & IKU 3', tata: 'staf', kerangka: 'tabel', muat: function () { return [['rekap.unit', { tahun: (HST['s/rekap'] && HST['s/rekap'].tahun) || TAHUN_INI }]]; }, render: function (ctx) {
  var st = ctx.st; st.tahun = st.tahun || TAHUN_INI; st.jenis = st.jenis || 'gabungan'; st.bulan = Number(st.bulan) || 0; st.fak = st.fak || '';
  return Q('rekap.unit', { tahun: st.tahun }).then(function (u) {
    if (ctx.basi()) return; var el = ctx.el, ref = refFak(), opsi = function () { return { bulan: st.bulan, fakultas: st.fak, ref: ref, hari: hariIni() }; }, susun = function (id) { return Rekap.susun(id || st.jenis, u, opsi()); };
    var opsiBln = [{ v: 0, t: 'Semua Bulan' }].concat(Rekap.BLN_PANJANG.map(function (nm, i) { return { v: i + 1, t: nm }; }));
    function gambar() {
      var t = susun(), tambah = t.tambahan ? '<h3 class="t-h3" style="padding:16px 16px 0">' + esc(t.tambahan.judul) + '</h3><div style="max-width:680px;padding:8px 16px 16px">' + rekapHtml(t.tambahan, ref, { tanpaBatas: true }) + '</div>' : '';
      $('#rIsi', el).innerHTML = '<div class="kartu-kepala" style="flex-direction:column;align-items:flex-start;gap:2px"><h2 class="t-h3">' + esc(t.judul) + '</h2><p class="t-cap muted">' + esc(t.sub) + (st.fak ? ' · ' + esc(st.fak) : '') + ' · ' + (u.hitung === 'prestasi' ? 'dihitung per prestasi' : 'dihitung per mahasiswa (ketua + anggota)') + '</p></div>' + rekapHtml(t, ref, { st: st }) + tambah +
        '<div style="padding:16px;display:flex;justify-content:flex-end"><div class="t-sm" style="min-width:240px">' + esc(t.ttd.kota + ', ' + t.ttd.tanggal) + '<br>' + esc(t.ttd.jabatan) + (t.ttd.unit ? '<br><span class="muted">' + esc(t.ttd.unit) + '</span>' : '') + '<br><br><br><b>' + esc(t.ttd.nama || '(nama penandatangan — isi di Pengaturan → Parameter)') + '</b>' + (t.ttd.nip ? '<br>NIP ' + esc(t.ttd.nip) : '') + '</div></div>';
      var s = $('#rPilih', el); if (s) s.value = st.jenis;
    }
    var kel = {}; Rekap.JENIS.forEach(function (j) { (kel[j.kel] = kel[j.kel] || []).push(j); });
    el.style.display = 'contents';
    el.innerHTML = kepalaStaf('Rekap Data Dukung IKU 3', 'Dihitung otomatis dari prestasi berstatus Disetujui dan data Kemendiktisaintek · diperbarui ' + tglWaktu(u.dibuat)) + '<main class="staf-isi"><div class="saring rekap-bar">' +
      '<select class="input sempit-th" id="rT" aria-label="Tahun" title="Tahun">' + opsiPilih(u.tahunAda, st.tahun) + '</select>' +
      '<select class="input sempit-bln" id="rB" aria-label="Bulan" title="Filter Bulan">' + opsiPilih(opsiBln, st.bulan) + '</select>' +
      '<select class="input saring-fak" id="rF" aria-label="Fakultas">' + opsiPilih(ref.map(function (f) { return { v: f.kode, t: f.nama }; }), st.fak, 'Semua Fakultas') + '</select>' +
      '<select class="input saring-jenis" id="rPilih" aria-label="Jenis rekap">' + Object.keys(kel).map(function (k) { return '<optgroup label="' + esc(k) + '">' + kel[k].map(function (j) { return '<option value="' + j.id + '">' + esc(j.label) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>' +
      '<div class="rekap-aksi"><div class="menu-turun" id="rEksMenu"><button type="button" class="btn kecil" id="rEksBtn" aria-haspopup="menu" aria-expanded="false">' + ik('download', 'sm') + 'Ekspor' + ik('chevron-down', 'sm') + '</button>' +
      '<div class="menu-isi" id="rEksIsi" role="menu" hidden>' +
      '<button type="button" role="menuitem" data-eks="xlsx">' + ik('file-spreadsheet', 'sm') + '<span>Excel (.xlsx)<small>Rekap yang sedang tampil</small></span></button>' +
      '<button type="button" role="menuitem" data-eks="semua">' + ik('download', 'sm') + '<span>Excel (10 Rekap)<small>Semua jenis dalam 1 berkas</small></span></button>' +
      '<button type="button" role="menuitem" data-eks="csv">' + ik('file-text', 'sm') + '<span>CSV<small>Format teks dipisah titik koma</small></span></button>' +
      '<button type="button" role="menuitem" data-eks="sheets">' + ik('sheet', 'sm') + '<span>Google Sheets<small>Simpan langsung ke Google Drive</small></span></button>' +
      '<div class="menu-batas" role="separator"></div>' +
      '<button type="button" role="menuitem" data-eks="pdf">' + ik('printer', 'sm') + '<span>PDF Resmi ber-QR<small>Cetak dokumen dengan kode verifikasi</small></span></button>' +
      '</div></div><button type="button" class="btn netral ikon kecil" id="rSegar" title="Segarkan data dari server" aria-label="Segarkan data dari server">' + ik('refresh', 'sm') + '</button></div></div>' +
      '<div class="kartu rapat" id="rIsi"></div></main>';
    gambar();
    var eksBtn = $('#rEksBtn', el), eksIsi = $('#rEksIsi', el), eksMenu = $('#rEksMenu', el);
    function tutupEks() { if (!eksIsi || eksIsi.hidden) return; eksIsi.hidden = true; eksBtn.setAttribute('aria-expanded', 'false'); }
    function luarEks(e) { if (!document.body.contains(eksMenu)) { document.removeEventListener('click', luarEks); document.removeEventListener('keydown', eskEks); return; } if (!eksMenu.contains(e.target)) tutupEks(); }
    function eskEks(e) { if (!document.body.contains(eksMenu)) { document.removeEventListener('click', luarEks); document.removeEventListener('keydown', eskEks); return; } if (e.key === 'Escape') { tutupEks(); eksBtn.focus(); } }
    document.addEventListener('click', luarEks); document.addEventListener('keydown', eskEks);
    eksBtn.onclick = function (e) { e.stopPropagation(); var buka = eksIsi.hidden; eksIsi.hidden = !buka; eksBtn.setAttribute('aria-expanded', String(buka)); };
    $('#rT', el).onchange = function (e) { st.tahun = e.target.value; st.hal = 1; ctx.muatUlang(); };
    $('#rB', el).onchange = function (e) { st.bulan = +e.target.value; st.hal = 1; gambar(); };
    $('#rF', el).onchange = function (e) { st.fak = e.target.value; st.hal = 1; gambar(); };
    $('#rPilih', el).onchange = function (e) { st.jenis = e.target.value; st.hal = 1; gambar(); };
    ctx.on('change', '[data-per]', function (e, t) { st.per = t.value; st.hal = 1; gambar(); });
    ctx.on('click', '[data-hal]', function (e, t) { st.hal = +t.getAttribute('data-hal'); gambar(); gulirTabelAtas(el); });
    ctx.on('click', '#rSegar', function (e, t) { sibuk(t, Q('rekap.unit', { tahun: st.tahun }, { paksa: true })).then(function () { toast('Rekap disegarkan dari server.', 'ok'); ctx.muatUlang(); }).catch(galat); });
    ctx.on('click', '[data-eks]', function (e, tb) {
      tutupEks();
      var mode = tb.getAttribute('data-eks'), t = susun(), namaBln = st.bulan ? ' ' + Rekap.BLN_PANJANG[st.bulan - 1] : '';
      var nama = (t.label + ' ' + u.tahun + namaBln).replace(/[^\w \-]/g, '');
      if (mode === 'xlsx') { unduh(nama + '.xlsx', Xlsx.buat([lembarRekap(t)])); toast('Excel diunduh.', 'ok'); }
      else if (mode === 'semua') { unduh(('Rekap Data Dukung IKU 3 ' + u.tahun + namaBln).replace(/[^\w \-]/g, '') + '.xlsx', Xlsx.buat(Rekap.JENIS.map(function (j) { return lembarRekap(susun(j.id)); }))); toast('10 rekap diunduh dalam satu berkas Excel.', 'ok'); }
      else if (mode === 'csv') { unduh(nama + '.csv', Csv.buat(Rekap.keLarik(t).larik)); toast('CSV diunduh.', 'ok'); }
      else if (mode === 'sheets') sibuk(eksBtn, T('ekspor.sheets', { judul: 'Rekap Data Dukung IKU 3 ' + u.tahun + namaBln, lembar: Rekap.JENIS.map(function (j) { return lembarRekap(susun(j.id)); }) }, { batasMs: 120000 })).then(function (r) { if (r.url) { toast(r.pesan, 'ok', { label: 'Buka', fn: function () { window.open(r.url, '_blank', 'noopener'); } }); window.open(r.url, '_blank', 'noopener'); } else toast(r.pesan, 'warn'); }).catch(galat);
      else if (mode === 'pdf') { var jml = t.kaki && t.kaki[0] ? t.kaki[0][t.kaki[0].length - 1] : ''; sibuk(eksBtn, T('dok.terbit', { jenis: t.label, judul: t.judul, ringkasan: 'Jumlah ' + angka(jml) + (t.angka ? ' · ' + des(t.angka.poin) + ' poin · capaian ' + des(t.angka.capaian * 100, 3) + '%' : '') + (st.bulan ? ' · Bulan ' + Rekap.BLN_PANJANG[st.bulan - 1] : '') + (st.fak ? ' · ' + st.fak : '') })).then(function (d) {
        var tabel = [t]; if (t.tambahan) { var x = Object.assign({}, t.tambahan); x.judulKecil = t.tambahan.judul; tabel.push(x); } Cetak.dokumen({ judul: t.judul, sub: t.sub, tabel: tabel, kode: d.kode, dibuat: d.dibuat, ttd: t.ttd }); }).catch(galat); }
    });
  });
} });

/* ============================== kandidat mahasiswa berpotensi ============================== */
Router.daftar('s/kandidat', { judul: 'Kandidat', tata: 'staf', kerangka: 'tabel', muat: function () { return [['rekap.unit', { tahun: (HST['s/kandidat'] && HST['s/kandidat'].tahun) || TAHUN_INI }], ['kandidat.daftar', {}]]; }, render: function (ctx) {
  var st = ctx.st; st.tahun = st.tahun || TAHUN_INI; st.tab = st.tab || 'cari'; st.fak = st.fak || ''; st.tingkat = st.tingkat || ''; st.bidang = st.bidang || ''; st.poin = st.poin || ''; st.q = st.q || '';
  return Promise.all([Q('rekap.unit', { tahun: st.tahun }), Q('kandidat.daftar', {})]).then(function (h) {
    if (ctx.basi()) return; var u = h[0], kd = h[1].baris, el = ctx.el, ref = refFak(), semua = Rekap.perMahasiswa(u, ref), bidang = {}, TK = ['Regional', 'Nasional', 'Internasional'];
    semua.forEach(function (m) { m.bidang.forEach(function (b) { bidang[b] = 1; }); });
    function isi() {
      if (st.tab === 'daftar') {
        var nd = halamanNav(st, kd.length);
        return kd.length ? tabelHtml([{ l: 'Mahasiswa', f: function (r) { return '<span style="font-weight:700">' + esc(r.nama) + '</span><br><span class="t-cap muted num">' + esc(r.nim) + ' · ' + esc(kodeFak(r.fakultas)) + '</span>'; } }, { l: 'Jenis Seleksi', f: function (r) { return '<span class="chip kuning">' + esc(r.jenis) + '</span>'; } }, { l: 'Periode', k: 'sempit', f: function (r) { return esc(r.periode); } },
          { l: 'Catatan', f: function (r) { return esc(r.catatan || '-'); } }, { l: 'Ditetapkan', f: function (r) { return esc(r.oleh) + '<br><span class="t-cap muted">' + esc(tglWaktu(r.dibuat)) + '</span>'; } }, { l: '', k: 'sempit', f: function (r) { return '<button class="btn bahaya-halus ikon kecil" data-hapus="' + esc(r.id) + '" aria-label="Hapus kandidat">' + ik('trash', 'sm') + '</button>'; } }], potongBaris(kd, nd)) + nd.html : kosong('users', 'Belum ada kandidat', 'Cari mahasiswa berprestasi lalu tetapkan sebagai kandidat penghargaan, delegasi lomba, atau perwakilan institusi.');
      }
      var q = st.q.toLowerCase(), minT = TK.indexOf(st.tingkat), a = semua.filter(function (m) { return (!st.fak || m.kode === st.fak) && (minT < 0 || m.terbaik >= minT) && (!st.bidang || m.bidang.indexOf(st.bidang) > -1) && (!st.poin || m.poin >= Number(st.poin)) && (!q || (m.nama + ' ' + m.nim + ' ' + m.prodi).toLowerCase().indexOf(q) > -1); }), n = halamanNav(st, a.length);
      return a.length ? '<div class="kartu-kepala"><span class="t-cap muted">' + angka(a.length) + ' mahasiswa berprestasi · diurutkan dari poin tertinggi</span></div>' + tabelHtml([{ l: '#', k: 'sempit c', f: function (r, i) { return n.mulai + i + 1; } }, { l: 'Mahasiswa', f: function (r) { return '<span style="font-weight:700">' + esc(r.nama) + '</span><br><span class="t-cap muted num">' + esc(r.nim) + '</span>'; } }, { l: 'Fakultas / Prodi', f: function (r) { return esc(r.kode) + '<br><span class="t-cap muted">' + esc(r.prodi) + '</span>'; } },
        { l: 'Prestasi', k: 'r', f: function (r) { return r.n; } }, { l: 'Tingkat Tertinggi', f: function (r) { return chipTingkat(TK[r.terbaik]); } }, { l: 'Bidang', f: function (r) { return '<span class="t-cap">' + esc(r.bidang.slice(0, 3).join(', ') || '-') + '</span>'; } }, { l: 'Total Poin', k: 'r tebal', f: function (r) { return des(r.poin); } },
        { l: '', k: 'sempit', f: function (r) { var sdh = kd.some(function (k) { return k.nim === r.nim; }); return '<button class="btn ' + (sdh ? 'netral' : 'garis') + ' kecil" data-tetap="' + esc(r.nim || r.nama) + '">' + ik(sdh ? 'check' : 'flag', 'sm') + (sdh ? 'Kandidat' : 'Tetapkan') + '</button>'; } }], potongBaris(a, n)) + n.html : kosong('search', 'Tidak ada mahasiswa yang cocok', 'Longgarkan saringan atau pilih tahun lain.');
    }
    el.style.display = 'contents';
    el.innerHTML = kepalaStaf('Kandidat Mahasiswa Berpotensi', 'Cari mahasiswa berprestasi untuk penghargaan, delegasi lomba, atau perwakilan institusi') + '<main class="staf-isi"><div class="seg" role="tablist" id="cTab"><button role="tab" data-t="cari" aria-selected="' + (st.tab === 'cari') + '">Cari Mahasiswa</button><button role="tab" data-t="daftar" aria-selected="' + (st.tab === 'daftar') + '">Daftar Kandidat<span class="hit">' + kd.length + '</span></button></div>' +
      '<div class="saring" id="cSaring"' + (st.tab === 'cari' ? '' : ' hidden') + '><select class="input sempit-th" id="cT" aria-label="Tahun" title="Tahun">' + opsiPilih(u.tahunAda, st.tahun) + '</select><select class="input" id="cF" aria-label="Fakultas">' + opsiPilih(ref.map(function (f) { return { v: f.kode, t: f.nama }; }), st.fak, 'Semua Fakultas') + '</select>' +
      '<select class="input" id="cL" aria-label="Tingkat minimal">' + opsiPilih([{ v: 'Regional', t: 'Min. Provinsi/Wilayah' }, { v: 'Nasional', t: 'Min. Nasional' }, { v: 'Internasional', t: 'Internasional' }], st.tingkat, 'Semua Tingkat') + '</select><select class="input" id="cB" aria-label="Bidang">' + opsiPilih(Object.keys(bidang).sort(), st.bidang, 'Semua Bidang') + '</select>' +
      '<input class="input" id="cP" type="number" step="0.1" min="0" placeholder="Poin minimal" value="' + esc(st.poin) + '" style="max-width:140px" aria-label="Poin minimal"><div class="dgn-ikon cari tumbuh">' + ik('search') + '<input class="input" id="cQ" placeholder="Cari nama, NIM, atau prodi…" value="' + esc(st.q) + '" aria-label="Cari"></div></div><div class="kartu rapat" id="cIsi">' + isi() + '</div></main>';
    var segar = function () { $('#cIsi', el).innerHTML = isi(); };
    ctx.on('click', '#cTab button', function (e, t) { st.tab = t.getAttribute('data-t'); st.hal = 1; $$('#cTab button', el).forEach(function (b) { b.setAttribute('aria-selected', b === t); }); $('#cSaring', el).hidden = st.tab !== 'cari'; segar(); });
    $('#cT', el).onchange = function (e) { st.tahun = e.target.value; st.hal = 1; ctx.muatUlang(); };
    [['#cF', 'fak'], ['#cL', 'tingkat'], ['#cB', 'bidang']].forEach(function (x) { $(x[0], el).onchange = function (e) { st[x[1]] = e.target.value; st.hal = 1; segar(); }; });
    $('#cP', el).addEventListener('input', debounce(function (e) { st.poin = e.target.value; st.hal = 1; segar(); }, 200)); $('#cQ', el).addEventListener('input', debounce(function (e) { st.q = e.target.value; st.hal = 1; segar(); }, 150));
    ctx.on('change', '[data-per]', function (e, t) { st.per = t.value; st.hal = 1; segar(); });
    ctx.on('click', '[data-hal]', function (e, t) { st.hal = +t.getAttribute('data-hal'); segar(); gulirTabelAtas(el); });
    ctx.on('click', '[data-tetap]', function (e, t) {
      var m = semua.filter(function (x) { return (x.nim || x.nama) === t.getAttribute('data-tetap'); })[0]; if (!m) return;
      var md = modal({ judul: 'Tetapkan Kandidat', isi: '<div class="kartu" style="background:var(--bg);box-shadow:none"><p class="t-h3">' + esc(m.nama) + '</p><p class="t-cap muted">' + esc(m.nim) + ' · ' + esc(m.prodi) + ' · ' + m.n + ' prestasi · ' + des(m.poin) + ' poin</p><ul class="t-cap" style="margin:8px 0 0;padding-left:18px">' + m.daftar.slice(0, 5).map(function (x) { return '<li>' + esc(x.capaian + ' ' + x.tingkat + ' — ' + x.kegiatan) + '</li>'; }).join('') + '</ul></div>' +
        '<form id="fC" class="kolom" novalidate>' + F.pilih('jenis', 'Jenis seleksi', Sesi.boot.ref.pilihan.jenis_kandidat, {}) + F.teks('periode', 'Periode', { value: String(+st.tahun + 1), placeholder: 'Mis. 2027 atau 2027 Ganjil' }) + F.area('catatan', 'Catatan', { wajib: false, placeholder: 'Alasan penetapan, lomba tujuan, dsb.' }) + '</form>', kaki: '<button class="btn netral" data-tutup>Batal</button><button class="btn" id="sC">' + ik('flag', 'sm') + 'Tetapkan</button>' });
      $('#sC', md.el).onclick = function (ev) { var v = F.ambil($('#fC', md.el)); sibuk(ev.currentTarget, T('kandidat.simpan', Object.assign(v, { nim: m.nim, nama: m.nama, fakultas: m.fakultas, prodi: m.prodi }), { sesudah: [['kandidat.daftar', {}]] })).then(function (r) { md.tutup(); toast(r.pesan, 'ok'); ctx.muatUlang(); }).catch(function (er) { if (er.fields) F.galat(md.el, er.fields); galat(er); }); };
    });
    ctx.on('click', '[data-hapus]', function (e, t) { konfirmasi('Hapus kandidat ini dari daftar?', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) sibuk(t, T('kandidat.hapus', { id: t.getAttribute('data-hapus') }, { sesudah: [['kandidat.daftar', {}]] })).then(function (r) { toast(r.pesan, 'ok'); ctx.muatUlang(); }).catch(galat); }); });
  });
} });

/* ============================== info kompetisi (kelola) ============================== */
Router.daftar('s/kompetisi', { judul: 'Info Kompetisi', tata: 'staf', kerangka: 'tabel', muat: function () { return [['kompetisi.kelola', {}]]; }, render: function (ctx) {
  return Q('kompetisi.kelola', {}).then(function (p) {
    if (ctx.basi()) return; var el = ctx.el, hari = p.hari, st = ctx.st; st.q = st.q || '';
    function isi() {
      var q = st.q.toLowerCase(), a = p.baris.filter(function (r) { return !q || (r.judul + ' ' + r.penyelenggara).toLowerCase().indexOf(q) > -1; }), n = halamanNav(st, a.length);
      return a.length ? tabelHtml([{ l: 'Judul', f: function (r) { return '<span style="font-weight:700">' + esc(r.judul) + '</span><br><span class="t-cap muted">' + esc(r.penyelenggara) + '</span>'; } }, { l: 'Jenis', k: 'sempit', f: function (r) { return '<span class="chip biru">' + esc(r.jenis) + '</span>'; } },
        { l: 'Deadline', k: 'sempit', f: function (r) { return '<span class="num">' + esc(tgl(r.deadline)) + '</span>'; } }, { l: 'Status', k: 'sempit', f: function (r) { return !r.tayang ? '<span class="chip draf">Disembunyikan</span>' : r.deadline && r.deadline < hari ? '<span class="chip tolak">Lewat deadline</span>' : '<span class="chip setuju">Tayang</span>'; } },
        { l: '', k: 'sempit', f: function (r) { return '<div class="baris"><button class="btn netral ikon kecil" data-ubah="' + esc(r.id) + '" aria-label="Ubah">' + ik('pencil', 'sm') + '</button><button class="btn bahaya-halus ikon kecil" data-hapus="' + esc(r.id) + '" aria-label="Hapus">' + ik('trash', 'sm') + '</button></div>'; } }], potongBaris(a, n)) + n.html
        : kosong('calendar', 'Belum ada info kompetisi', 'Tambahkan info lomba, beasiswa, penghargaan, atau pelatihan untuk mahasiswa.', '<button class="btn" data-tambah>' + ik('plus', 'sm') + 'Tambah Info</button>');
    }
    el.style.display = 'contents';
    el.innerHTML = kepalaStaf('Kelola Info Kompetisi', 'Info yang melewati deadline otomatis disembunyikan dari mahasiswa', '<button class="btn" data-tambah>' + ik('plus', 'sm') + 'Tambah Info</button>') + '<main class="staf-isi"><div class="saring"><div class="dgn-ikon cari tumbuh">' + ik('search') + '<input class="input" id="oQ" placeholder="Cari judul atau penyelenggara…" value="' + esc(st.q) + '" aria-label="Cari"></div></div><div class="kartu rapat" id="oIsi">' + isi() + '</div></main>';
    var segar = function () { $('#oIsi', el).innerHTML = isi(); };
    $('#oQ', el).addEventListener('input', debounce(function (e) { st.q = e.target.value; st.hal = 1; segar(); }, 150));
    ctx.on('change', '[data-per]', function (e, t) { st.per = t.value; st.hal = 1; segar(); });
    ctx.on('click', '[data-hal]', function (e, t) { st.hal = +t.getAttribute('data-hal'); segar(); gulirTabelAtas(el); });
    function form(r) {
      r = r || { jenis: 'Lomba', tayang: true }; var poster = r.poster || '';
      var m = modal({ judul: r.id ? 'Ubah Info Kompetisi' : 'Tambah Info Kompetisi', kelas: 'lebar', isi: '<form id="fO" class="kolom" novalidate>' + F.teks('judul', 'Judul', { value: r.judul }) + '<div class="grid g1-md2" style="gap:12px 16px">' + F.pilih('jenis', 'Jenis', Sesi.boot.ref.pilihan.jenis_kompetisi, { value: r.jenis, kosong: false }) + F.teks('deadline', 'Deadline', { type: 'date', value: r.deadline }) + '</div>' +
        F.teks('penyelenggara', 'Penyelenggara', { value: r.penyelenggara }) + F.area('deskripsi', 'Deskripsi', { value: r.deskripsi, wajib: false, placeholder: 'Syarat, hadiah, cara mendaftar…' }) + F.teks('tautan', 'Tautan laman resmi', { type: 'url', value: r.tautan, placeholder: 'https://…', wajib: false }) +
        '<div class="field"><span>Poster <span class="opsional">(opsional, JPG/PNG)</span></span><div class="unggah ' + (poster ? 'ada' : '') + '" id="uP">' + (poster ? '<img src="' + esc(poster) + '" alt="Poster" style="width:56px;height:56px;object-fit:cover;border-radius:8px">' : '<span class="muted">' + ik('image', 'lg') + '</span>') + '<div class="tumbuh"><p class="t-sm" id="tP">' + (poster ? 'Poster terpasang' : 'Belum ada poster') + '</p></div><label class="btn garis kecil" tabindex="0">Pilih Gambar<input type="file" accept="image/jpeg,image/png,image/webp"></label></div></div>' +
        '<label class="baris" style="cursor:pointer"><span class="saklar"><input type="checkbox" name="tayang"' + (r.tayang !== false ? ' checked' : '') + '><span></span></span><span class="t-sm">Tayangkan ke mahasiswa &amp; halaman publik</span></label></form>', kaki: '<button class="btn netral" data-tutup>Batal</button><button class="btn" id="sO">' + ik('save', 'sm') + 'Simpan</button>' });
      $('#uP input', m.el).onchange = function (e) { var f = e.target.files[0]; if (!f) return; $('#tP', m.el).textContent = 'Mengunggah…'; perkecilGambar(f, 1400).then(function (g) { return T('berkas.poster', g); }).then(function (h) { poster = h.url; $('#tP', m.el).textContent = 'Poster terunggah ✓'; $('#uP', m.el).classList.add('ada'); }).catch(function (er) { $('#tP', m.el).textContent = 'Gagal mengunggah'; galat(er); }); };
      $('#sO', m.el).onclick = function (e) { var v = F.ambil($('#fO', m.el)); v.id = r.id; v.poster = poster; sibuk(e.currentTarget, T('kompetisi.simpan', v, { sesudah: [['kompetisi.kelola', {}]] })).then(function (h) { m.tutup(); toast(h.pesan, 'ok'); ctx.muatUlang(); }).catch(function (er) { if (er.fields) F.galat(m.el, er.fields); galat(er); }); };
    }
    ctx.on('click', '[data-tambah]', function () { form(null); });
    ctx.on('click', '[data-ubah]', function (e, t) { form(p.baris.filter(function (r) { return r.id === t.getAttribute('data-ubah'); })[0]); });
    ctx.on('click', '[data-hapus]', function (e, t) { konfirmasi('Hapus info kompetisi ini?', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) sibuk(t, T('kompetisi.hapus', { id: t.getAttribute('data-hapus') }, { sesudah: [['kompetisi.kelola', {}]] })).then(function (r) { toast(r.pesan, 'ok'); ctx.muatUlang(); }).catch(galat); }); });
  });
} });

/* ============================== data mahasiswa ============================== */
Router.daftar('s/mahasiswa', { judul: 'Mahasiswa', tata: 'staf', kerangka: 'tabel', muat: function () { var s = HST['s/mahasiswa'] || {}; return [['mhs.daftar', { q: s.q || '', fakultas: s.fak || '', hal: s.hal || 1, per: s.per || '20' }]]; }, render: function (ctx) {
  var st = ctx.st; st.q = st.q || ''; st.fak = st.fak || ''; st.hal = st.hal || 1; st.per = st.per || '20'; var par = { q: st.q, fakultas: st.fak, hal: st.hal, per: st.per };
  return Q('mhs.daftar', par).then(function (p) {
    if (ctx.basi()) return; var el = ctx.el, n = halamanNav(st, p.total, 20);
    el.style.display = 'contents';
    el.innerHTML = kepalaStaf('Data Mahasiswa', angka(p.total) + ' akun terdaftar · ' + angka(p.aktif) + ' aktif', '<a class="btn garis" href="#/s/impor?target=mahasiswa">' + ik('upload', 'sm') + 'Impor Excel</a><button class="btn" data-tambah>' + ik('user-plus', 'sm') + 'Tambah</button>') +
      '<main class="staf-isi"><div class="saring"><select class="input" id="mF" aria-label="Fakultas">' + opsiPilih(opsiFakultas(), st.fak, 'Semua Fakultas') + '</select><div class="dgn-ikon cari tumbuh">' + ik('search') + '<input class="input" id="mQ" placeholder="Cari NIM, nama, atau email…" value="' + esc(st.q) + '" aria-label="Cari mahasiswa"></div></div><div class="kartu rapat">' +
      (p.baris.length ? tabelHtml([{ l: 'Mahasiswa', f: function (r) { return '<span style="font-weight:700">' + esc(r.nama) + '</span><br><span class="t-cap muted num">' + esc(r.nim) + '</span>'; } }, { l: 'Fakultas / Prodi', f: function (r) { return esc(kodeFak(r.fakultas)) + '<br><span class="t-cap muted">' + esc(r.prodi || '-') + '</span>'; } },
        { l: 'Kontak', f: function (r) { return '<span class="num">' + esc(r.wa) + '</span>' + (r.status_wa === 'Tidak Terdaftar' ? ' <span class="chip tolak">Bukan WA</span>' : '') + (r.opt_out ? ' <span class="chip draf">Stop siaran</span>' : '') + '<br><span class="t-cap muted">' + esc(r.email) + '</span>'; } },
        { l: 'Status', k: 'sempit', f: function (r) { return '<span class="chip ' + (r.status === 'Aktif' ? 'setuju' : r.status === 'Nonaktif' ? 'tolak' : 'tunggu') + '">' + esc(r.status) + '</span>'; } }, { l: 'Terdaftar', k: 'sempit', f: function (r) { return '<span class="t-cap num">' + esc(tgl(r.daftar)) + '</span>'; } },
        { l: '', k: 'sempit', f: function (r) { return '<button class="btn netral ikon kecil" data-ubah="' + esc(r.nim) + '" aria-label="Ubah">' + ik('pencil', 'sm') + '</button>'; } }], p.baris) + n.html : kosong('graduation-cap', 'Belum ada mahasiswa', st.q ? 'Tidak ada yang cocok dengan pencarian.' : 'Mahasiswa muncul setelah mendaftar dengan OTP WhatsApp, atau impor daftar dari Excel.')) + '</div></main>';
    $('#mF', el).onchange = function (e) { st.fak = e.target.value; st.hal = 1; ctx.muatUlang(); };
    $('#mQ', el).addEventListener('input', debounce(function (e) { st.q = e.target.value; st.hal = 1; Router.tampilkan({ diam: true }); setTimeout(function () { var i = $('#mQ'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 60); }, 350));
    ctx.on('change', '[data-per]', function (e, t) { st.per = t.value; st.hal = 1; ctx.muatUlang(); });
    ctx.on('click', '[data-hal]', function (e, t) { st.hal = +t.getAttribute('data-hal'); ctx.muatUlang(); });
    function form(r) {
      var baru = !r; r = r || {};
      var m = modal({ judul: baru ? 'Tambah Mahasiswa' : 'Ubah Data Mahasiswa', isi: '<form id="fM" class="kolom" novalidate><div class="grid g1-md2" style="gap:12px 16px">' + F.teks('nim', 'NIM', { value: r.nim, mode: 'numeric', tabular: true, readonly: !baru }) + F.teks('nama', 'Nama lengkap', { value: r.nama }) + F.teks('email', 'Email', { type: 'email', value: r.email, wajib: false }) + F.teks('wa', 'No. WhatsApp (untuk login OTP)', { type: 'tel', value: r.wa, tabular: true }) +
        F.pilih('fakultas', 'Fakultas', opsiFakultas(), { value: r.fakultas }) + '<label class="field"><span>Program Studi</span><select class="input" name="prodi" data-v="' + esc(r.prodi) + '"></select></label></div><input type="hidden" name="jenjang" value="' + esc(r.jenjang) + '">' + (baru ? '' : F.radio('status', 'Status akun', ['Aktif', 'Nonaktif'], { value: r.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif', hint: 'Menonaktifkan akun langsung mengakhiri sesi login mahasiswa.' })) + '</form>', kaki: '<button class="btn netral" data-tutup>Batal</button><button class="btn" id="sM">' + ik('save', 'sm') + 'Simpan</button>' });
      pilihFakProdi(m.el, 'fakultas', 'prodi', 'jenjang');
      $('#sM', m.el).onclick = function (e) { var v = F.ambil($('#fM', m.el)); v.baru = baru; sibuk(e.currentTarget, T('mhs.simpan', v, { sesudah: [['mhs.daftar', par]] })).then(function (h) { m.tutup(); toast(h.pesan, 'ok'); ctx.muatUlang(); }).catch(function (er) { if (er.fields) F.galat(m.el, er.fields); galat(er); }); };
    }
    ctx.on('click', '[data-tambah]', function () { form(null); });
    ctx.on('click', '[data-ubah]', function (e, t) { form(p.baris.filter(function (r) { return r.nim === t.getAttribute('data-ubah'); })[0]); });
  });
} });
