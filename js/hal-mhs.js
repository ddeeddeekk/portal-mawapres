/* hal-mhs.js — Ruang mahasiswa: dashboard, daftar & detail pengajuan, form pengajuan bertahap (dipakai juga staf), kompetisi, profil. */
'use strict';
var TAHUN_INI = hariIni().slice(0, 4);
function barAtas(judul, kanan, kembali) { return '<div class="bar-atas"><a class="btn halus ikon" href="' + (kembali || '#/m') + '" ' + (kembali ? '' : 'data-kembali') + ' aria-label="Kembali">' + ik('arrow-left') + '</a><h1 class="t-h3 tumbuh potong">' + esc(judul) + '</h1>' + (kanan || '') + '</div>'; }
function kartuPengajuan(r, dasar) {
  return '<a class="kartu klik kolom rapat" href="#/' + dasar + '/' + encodeURIComponent(r.id) + '"><div class="baris antara atas"><div class="tumbuh"><h3 class="t-h3">' + esc(r.kegiatan) + '</h3><p class="t-cap muted">' + esc([r.capaian, r.kategori, r.status === 'Disetujui' ? des(r.poin) + ' Poin' : tgl(r.tgl)].filter(function (x) { return x && x !== '-'; }).join(' · ')) + (r.milikku === false ? ' · sebagai anggota' : '') + '</p></div>' + chipStatus(r.status) + '</div>' +
    (r.catatan && (r.status === 'Perlu Perbaikan' || r.status === 'Ditolak') ? '<p class="t-cap" style="background:' + (r.status === 'Ditolak' ? 'var(--danger-c);color:var(--on-danger-c)' : '#FFF3E3;color:var(--on-warning-c)') + ';border-radius:8px;padding:6px 10px">Catatan petugas: ' + esc(r.catatan) + '</p>' : '') + '</a>';
}

Router.daftar('m', {
  judul: 'Beranda', tata: 'mhs', kerangka: 'mhs', muat: function () { return [['prestasi.daftar', {}], ['kompetisi.daftar', {}]]; }, render: function (ctx) {
    return Promise.all([Q('prestasi.daftar', {}), Q('kompetisi.daftar', {})]).then(function (h) {
      if (ctx.basi()) return; var p = h[0], k = h[1].baris, me = Sesi.me || {}, r = p.ringkas, perlu = p.baris.filter(function (x) { return x.status === 'Perlu Perbaikan'; }).length;
      var kartu = [['Total Prestasi', 'trophy', 'var(--primary)', angka(r.total)], ['Menunggu', 'clock', 'var(--warning)', angka(r.menunggu)], ['Disetujui', 'check-circle', 'var(--i-sukses)', angka(r.disetujui)], ['Total Poin', 'star', 'var(--mint)', des(r.poin)]];
      ctx.el.style.display = 'contents';
      ctx.el.innerHTML = '<header class="mhs-kepala"><div class="baris antara" style="margin-bottom:16px"><div class="merek"><img src="' + LOGO + '" alt="Logo Unsri"><span class="t-cap">Portal Mahasiswa Berprestasi</span></div>' +
        '<a class="btn ikon" href="#/m/prestasi" aria-label="' + (perlu ? perlu + ' pengajuan perlu perbaikan' : 'Pengajuan saya') + '" style="background:rgba(255,255,255,.15);box-shadow:none;border-radius:50%;position:relative">' + ik('bell') + (perlu ? '<span style="position:absolute;top:9px;right:9px;width:10px;height:10px;border-radius:50%;background:var(--accent);border:2px solid var(--deep)"></span>' : '') + '</a></div>' +
        '<div class="baris" style="gap:16px"><div class="avatar">' + esc(inisial(me.nama)) + '</div><div class="tumbuh"><h1 class="t-h2">Halo, ' + esc(namaDepan(me.nama)) + '!</h1><p class="t-sm potong" style="color:var(--primary-c)">' + esc(me.nim || me.id) + (me.prodi ? ' · ' + esc(me.prodi) : '') + '</p></div></div></header>' +
        '<main class="mhs-isi"><section aria-label="Ringkasan Prestasi Pribadi" class="grid g4" style="gap:8px">' + kartu.map(function (x) { return '<article class="kartu kolom xs"><div class="baris antara"><span class="t-cap muted">' + x[0] + '</span><span style="color:' + x[2] + '">' + ik(x[1], 'sm') + '</span></div><p class="t-h1 num">' + x[3] + '</p></article>'; }).join('') + '</section>' +
        '<a class="cta-kuning" href="#/m/ajukan"><div class="kolom xs"><h2 class="t-h2">Ajukan Prestasi</h2><p class="t-sm">Laporkan juara lombamu &amp; unggah sertifikat resmi.</p></div><div class="bulat">' + ik('trophy', 'lg') + '</div></a>' +
        '<section aria-label="Pengajuan Terbaru" class="kolom rapat"><div class="baris antara"><h2 class="t-h2">Pengajuan Terbaru</h2><a class="tautan" href="#/m/prestasi">Lihat Semua</a></div>' +
        (p.baris.length ? '<div class="kolom rapat">' + p.baris.slice(0, 3).map(function (x) { return kartuPengajuan(x, x.status === 'Draf' && x.milikku ? 'm/ajukan' : 'm/detail'); }).join('') + '</div>' : '<div class="kartu">' + kosong('trophy', 'Belum ada pengajuan', 'Ayo ajukan prestasi pertamamu!', '<a class="btn aksen" href="#/m/ajukan">' + ik('plus', 'sm') + 'Ajukan Sekarang</a>') + '</div>') + '</section>' +
        '<section aria-label="Rekomendasi Kompetisi" class="kolom rapat"><div class="baris antara"><h2 class="t-h2">Rekomendasi Kompetisi</h2><a class="tautan" href="#/m/kompetisi">Semua</a></div>' +
        (k.length ? '<div class="gulir-x">' + k.slice(0, 6).map(function (x) { return '<div style="min-width:260px;max-width:300px;display:flex" data-kompetisi="' + esc(x.id) + '" role="button" tabindex="0">' + Publik.kartuKompetisi(x, false).replace('class="kartu"', 'class="kartu klik" style="width:100%"') + '</div>'; }).join('') + '</div>' : '<div class="kartu"><p class="t-sm muted tengah">Belum ada info kompetisi baru.</p></div>') + '</section></main>';
      Foto.pasang($('.avatar', ctx.el), me);
      ctx.on('click', '[data-kompetisi]', function (e, t) { var x = k.filter(function (y) { return y.id === t.getAttribute('data-kompetisi'); })[0]; if (x) Publik.detailKompetisi(x); });
    });
  }
});

Router.daftar('m/prestasi', {
  judul: 'Prestasi Saya', tata: 'mhs', kerangka: 'mhs', muat: function () { return [['prestasi.daftar', {}]]; }, render: function (ctx) {
    return Q('prestasi.daftar', {}).then(function (p) {
      if (ctx.basi()) return; var st = ctx.st; st.f = st.f || '';
      var KEL = [['', 'Semua'], ['Draf', 'Draf'], ['proses', 'Diproses'], ['Perlu Perbaikan', 'Perbaikan'], ['Disetujui', 'Disetujui'], ['Ditolak', 'Ditolak']];
      var cocok = function (r, f) { return !f || (f === 'proses' ? (r.status === 'Menunggu Verifikasi' || r.status === 'Terverifikasi Petugas') : r.status === f); };
      function daftar() { var a = p.baris.filter(function (r) { return cocok(r, st.f); }); return a.length ? a.map(function (x) { return kartuPengajuan(x, x.status === 'Draf' && x.milikku ? 'm/ajukan' : 'm/detail'); }).join('') : '<div class="kartu">' + kosong('award', st.f ? 'Tidak ada pengajuan di kelompok ini' : 'Belum ada pengajuan', st.f ? '' : 'Ayo ajukan yang pertama!', st.f ? '' : '<a class="btn aksen" href="#/m/ajukan">' + ik('plus', 'sm') + 'Ajukan Prestasi</a>') + '</div>'; }
      ctx.el.style.display = 'contents';
      ctx.el.innerHTML = barAtas('Prestasi Saya', p.ringkas.disetujui ? '<button class="btn halus kecil" id="rekapPribadi">' + ik('printer', 'sm') + 'Rekap PDF</button>' : '', '#/m') + '<main class="mhs-isi polos" style="gap:16px"><div class="seg" role="tablist" id="sf">' + KEL.map(function (x) { var n = p.baris.filter(function (r) { return cocok(r, x[0]); }).length; return '<button role="tab" data-f="' + x[0] + '" aria-selected="' + (st.f === x[0]) + '">' + x[1] + (n && x[0] ? '<span class="hit">' + n + '</span>' : '') + '</button>'; }).join('') + '</div>' +
        '<div class="kolom rapat" id="dl">' + daftar() + '</div></main>';
      ctx.on('click', '#sf button', function (e, t) { st.f = t.getAttribute('data-f'); $$('#sf button', ctx.el).forEach(function (b) { b.setAttribute('aria-selected', b === t); }); $('#dl', ctx.el).innerHTML = daftar(); });
      ctx.on('click', '#rekapPribadi', function (e, t) {
        var ok = p.baris.filter(function (r) { return r.status === 'Disetujui'; }), me = Sesi.me;
        var tbl = { kepala: [[{ t: 'No' }, { t: 'Nama Kegiatan' }, { t: 'Tingkat' }, { t: 'Capaian' }, { t: 'Tanggal' }, { t: 'Poin' }]], baris: ok.map(function (r, i) { return [i + 1, r.kegiatan, r.kategori, r.capaian, tgl(r.tgl), des(r.poin)]; }), kaki: [['Jumlah', '', '', '', '', des(p.ringkas.poin)]], rata: ['c', 'l', 'l', 'l', 'c', 'r'] };
        sibuk(t, T('dok.terbit', { jenis: 'Rekap Pribadi', judul: 'Rekap Prestasi ' + me.nama + ' (' + me.id + ')', ringkasan: ok.length + ' prestasi disetujui · total ' + des(p.ringkas.poin) + ' poin' })).then(function (d) {
          Cetak.dokumen({ judul: 'REKAP PRESTASI MAHASISWA', sub: me.nama + ' · NIM ' + me.id + (me.prodi ? ' · ' + me.prodi : '') + ' · ' + (me.fakultas || ''), tabel: [tbl], kode: d.kode, dibuat: d.dibuat, ttd: { kota: 'Indralaya', tanggal: Rekap.tglPanjang(hariIni()), jabatan: 'Direktorat Kemahasiswaan', unit: 'Universitas Sriwijaya', nama: '' } });
        }).catch(galat);
      });
    });
  }
});

/* ============================== tampilan detail (dipakai mahasiswa & staf) ============================== */
var Detail = {
  BERKAS: [['f_sertifikat', 'Sertifikat / medali / piala'], ['f_st', 'Surat tugas'], ['f_sk', 'Surat keputusan (SK)'], ['f_foto', 'Foto penyerahan penghargaan'], ['f_undangan', 'Surat undangan'], ['f_rekening', 'Buku rekening']],
  garisWaktu: function (d) {
    var s = d.status, urut = ['Menunggu Verifikasi', 'Terverifikasi Petugas', 'Disetujui'], ke = urut.indexOf(s), item = function (kls, ikon, judul, ket) { return '<div class="tl ' + kls + '"><div class="bola">' + ik(ikon, 'sm') + '</div><div><p class="t-label">' + judul + '</p>' + (ket ? '<p class="t-cap muted">' + ket + '</p>' : '') + '</div></div>'; };
    var h = item(d.diajukan ? 'beres' : 'kini', 'send', d.diajukan ? 'Diajukan' : 'Draf — belum dikirim', d.diajukan ? esc(tglWaktu(d.diajukan)) : 'Lengkapi lalu kirim pengajuan.');
    if (s === 'Perlu Perbaikan') h += item('gagal', 'alert-circle', 'Perlu perbaikan', 'Oleh ' + esc(d.verif_oleh || 'petugas') + (d.verif_pada ? ' · ' + esc(tglWaktu(d.verif_pada)) : ''));
    else if (s === 'Ditolak') h += item('gagal', 'x-circle', 'Ditolak', 'Oleh ' + esc(d.setuju_oleh || 'admin') + (d.setuju_pada ? ' · ' + esc(tglWaktu(d.setuju_pada)) : ''));
    else if (d.diajukan) {
      h += item(ke >= 1 ? 'beres' : 'kini', 'shield-check', 'Verifikasi kelengkapan oleh petugas', ke >= 1 ? 'Lolos' + (d.verif_oleh ? ' · ' + esc(d.verif_oleh) : '') + (d.verif_pada ? ' · ' + esc(tglWaktu(d.verif_pada)) : '') : 'Sedang diperiksa.');
      h += item(ke >= 2 ? 'beres' : ke === 1 ? 'kini' : '', 'check-circle', 'Persetujuan akhir admin', ke >= 2 ? 'Disetujui' + (d.setuju_oleh ? ' · ' + esc(d.setuju_oleh) : '') + (d.setuju_pada ? ' · ' + esc(tglWaktu(d.setuju_pada)) : '') : ke === 1 ? 'Menunggu persetujuan.' : '');
    }
    return '<div class="garis-waktu">' + h + '</div>';
  },
  html: function (x) {
    var d = x.data, dd = function (l, v, penuh) { return v ? '<div' + (penuh ? ' class="penuh"' : '') + '><dt>' + l + '</dt><dd>' + esc(v) + '</dd></div>' : ''; }, url = function (l, v) { return v ? '<div class="penuh"><dt>' + l + '</dt><dd><a href="' + esc(v) + '" target="_blank" rel="noopener">' + esc(v) + '</a></dd></div>' : ''; };
    var berkas = Detail.BERKAS.map(function (b) { var id = d[b[0]]; return '<div class="baris antara" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="baris t-sm">' + ik(id ? 'file-check' : 'file-text') + b[1] + '</span>' + (id ? '<button class="btn netral kecil" data-berkas="' + esc(id) + '">' + ik('eye', 'sm') + 'Lihat</button>' : '<span class="chip draf">Belum ada</span>') + '</div>'; }).join('');
    return '<section class="kartu kolom rapat"><div class="baris antara atas bungkus"><div class="tumbuh"><p class="t-cap muted">' + esc(d.id) + ' · ' + esc(d.sumber === 'Impor' ? 'Data impor' : d.sumber === 'Staf' ? 'Diinput staf' : 'Diajukan mahasiswa') + '</p><h2 class="t-h2">' + esc(d.kegiatan || d.judul || '(belum diberi nama)') + '</h2></div>' + chipStatus(d.status) + '</div>' +
      '<div class="baris bungkus">' + (d.capaian ? chipCapaian(d.capaian) : '') + (d.kategori_kegiatan ? chipTingkat(d.kategori_kegiatan) : '') + (d.triwulan ? '<span class="chip garis">Triwulan ' + (['', 'I', 'II', 'III', 'IV'][d.triwulan] || d.triwulan) + '</span>' : '') + (d.status === 'Disetujui' ? '<span class="chip mint">' + ik('star', 'sm') + des(d.poin) + ' Poin</span>' : '') + (d.publik === 'YA' ? '<span class="chip biru">' + ik('globe', 'sm') + 'Tampil di publik</span>' : '') + (x.lengkap ? '<span class="chip setuju">' + ik('check', 'sm') + 'Bukti lengkap</span>' : '<span class="chip perbaikan">' + ik('alert-triangle', 'sm') + 'Bukti belum lengkap</span>') + '</div>' +
      (d.catatan ? '<div class="catatan ' + (d.status === 'Ditolak' ? 'bahaya' : d.status === 'Perlu Perbaikan' ? 'warn' : 'info') + '">' + ik('message-circle') + '<span><b>Catatan verifikasi:</b> ' + esc(d.catatan) + '</span></div>' : '') + '</section>' +
      '<section class="kartu kolom rapat"><h3 class="t-h3">Status Pengajuan</h3>' + Detail.garisWaktu(d) +
      (d.pernyataan ? '<div class="catatan info" style="margin-top:4px">' + ik('shield-check') + '<span class="t-cap"><b>Pernyataan Kebenaran Data:</b> Mahasiswa menyetujui bahwa seluruh data dan berkas yang diunggah adalah benar serta dapat dipertanggungjawabkan pada ' + esc(tglWaktu(d.pernyataan)) + '.</span></div>' : '') + '</section>' +
      '<section class="kartu kolom rapat"><h3 class="t-h3">Tim &amp; Pembimbing</h3><dl class="dl">' + dd('Jenis kepesertaan', d.jenis_peserta) + dd('No. registrasi keberangkatan', d.no_reg) + dd(d.jenis_peserta === 'Kelompok' ? 'Ketua kelompok' : 'Nama', d.nama) + dd('NIM', d.nim) + dd('Program studi', (d.prodi || '') + (d.jenjang ? ' (' + d.jenjang + ')' : '')) + dd('Fakultas', d.fakultas) + dd('NIK', d.nik) + dd('No. HP/WA', d.wa) + dd('Dosen pembimbing', d.dosen) + dd('NIDN/NUPTK', d.nidn) + '</dl>' +
      (x.anggota.length ? '<div class="tabel-wadah" style="margin-top:8px"><table class="tabel"><thead><tr><th>Anggota</th><th>NIM</th><th>Program Studi</th><th>NIK</th><th>No. HP</th><th>Peran</th></tr></thead><tbody>' + x.anggota.map(function (a) { return '<tr><td class="tebal">' + esc(a.nama) + '</td><td class="num">' + esc(a.nim) + '</td><td>' + esc(a.prodi) + '<br><span class="t-cap muted">' + esc(a.fakultas) + '</span></td><td class="num">' + esc(a.nik) + '</td><td class="num">' + esc(a.wa) + '</td><td>' + (a.peran === 'Anggota Berangkat' ? '<span class="chip mint">Berangkat</span>' : '<span class="chip draf">Tidak berangkat</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + '</section>' +
      '<section class="kartu kolom rapat"><h3 class="t-h3">Data Kegiatan</h3><dl class="dl">' + dd('Judul / tema perlombaan', d.judul, true) + dd('Penyelenggara', d.penyelenggara) + dd('Cabang', d.cabang) + dd('Kategori lomba', d.kategori_lomba) + dd('Bentuk lomba', d.bentuk) + dd('Lokasi', d.lokasi) + dd('Pelaksanaan', (d.tgl_mulai ? tgl(d.tgl_mulai) + ' – ' : '') + (d.tgl_selesai ? tgl(d.tgl_selesai) : '')) + dd('Tahun kegiatan', d.tahun) + dd('Jumlah peserta', d.jml_peserta) + dd('Jumlah PT peserta', d.jml_pt) + dd('Jumlah negara peserta', d.jml_negara) + dd('Sumber dana', d.sumber_dana) + url('Laman penyelenggara', d.url_penyelenggara) + url('Media sosial / berita', d.url_medsos) + '</dl></section>' +
      '<section class="kartu kolom rapat"><h3 class="t-h3">Bukti &amp; Dokumen</h3><div>' + berkas + '</div><dl class="dl">' + dd('Tanggal sertifikat', d.tgl_sertifikat && tgl(d.tgl_sertifikat)) + dd('Jenis surat tugas', d.jenis_st) + dd('Jenis SK', d.jenis_sk) + dd('Nomor SK', d.no_sk) + dd('Tanggal SK', d.tgl_sk && tgl(d.tgl_sk)) + '</dl></section>' +
      (d.rek_no || d.rek_bank ? '<section class="kartu kolom rapat"><h3 class="t-h3">Rekening</h3><dl class="dl">' + dd('Nomor rekening', d.rek_no) + dd('Nama di buku rekening', d.rek_nama) + dd('Bank', d.rek_bank) + '</dl></section>' : '');
  }
};
Router.daftar('m/detail', {
  judul: 'Detail Pengajuan', tata: 'mhs', kerangka: 'mhs', muat: function (q, arg) { return arg ? [['prestasi.detail', { id: decodeURIComponent(arg) }]] : []; }, render: function (ctx) {
    var id = decodeURIComponent(ctx.arg);
    return Q('prestasi.detail', { id: id }).then(function (x) {
      if (ctx.basi()) return; var d = x.data; ctx.el.style.display = 'contents';
      ctx.el.innerHTML = barAtas('Detail Pengajuan', '', '#/m/prestasi') + '<main class="mhs-isi polos" style="gap:16px">' + Detail.html(x) +
        (x.hak.ubah || x.hak.hapus ? '<div class="aksi-lengket">' + (x.hak.hapus ? '<button class="btn bahaya-halus" id="hapus">' + ik('trash') + 'Hapus</button>' : '') + (x.hak.ubah ? '<a class="btn tumbuh" href="#/m/ajukan/' + encodeURIComponent(d.id) + '">' + ik('pencil') + (d.status === 'Perlu Perbaikan' ? 'Perbaiki & Kirim Ulang' : 'Lanjutkan Mengisi') + '</a>' : '') + '</div>' : '') + '</main>';
      ctx.on('click', '[data-berkas]', function (e, t) { bukaBerkas(d.id, t.getAttribute('data-berkas'), t); });
      ctx.on('click', '#hapus', function (e, t) { konfirmasi('Hapus draf <b>' + esc(d.kegiatan || d.id) + '</b>? Tindakan ini tidak dapat dibatalkan.', { bahaya: true, ok: 'Hapus', judul: 'Hapus Draf' }).then(function (y) { if (y) sibuk(t, T('prestasi.hapus', { id: d.id }, { sesudah: [['prestasi.daftar', {}]] })).then(function (r) { toast(r.pesan, 'ok'); location.hash = '#/m/prestasi'; }).catch(galat); }); });
    });
  }
});

/* ============================== form pengajuan bertahap (stepper + draf + unggah satu per satu) ============================== */
var FormPrestasi = {
  LANGKAH: ['Tim & Pembimbing', 'Data Kegiatan', 'Rekening', 'Bukti & Dokumen'],
  KOLOM: [['jenis_peserta', 'no_reg', 'nama', 'nim', 'fakultas', 'prodi', 'jenjang', 'nik', 'wa', 'dosen', 'nidn', 'anggota'],
  ['kategori_kegiatan', 'bentuk', 'kategori_lomba', 'sumber_dana', 'jml_negara', 'jml_pt', 'judul', 'kegiatan', 'penyelenggara', 'cabang', 'lokasi', 'tahun', 'jml_peserta', 'capaian', 'tgl_mulai', 'tgl_selesai'],
  ['f_rekening', 'rek_no', 'rek_nama', 'rek_bank'], ['f_sertifikat', 'tgl_sertifikat', 'url_penyelenggara', 'url_medsos', 'f_foto', 'f_undangan', 'jenis_st', 'f_st', 'jenis_sk', 'f_sk', 'no_sk', 'tgl_sk']],
  unggahHtml: function (S, jenis, label, o) {
    o = o || {}; var k = 'f_' + jenis, id = S.data[k], nama = S.berkasNama[jenis];
    return '<div class="field" data-f="' + k + '"><span>' + esc(label) + (o.wajib === false ? ' <span class="opsional">(opsional)</span>' : '') + '</span><div class="unggah ' + (id ? 'ada' : '') + '" data-unggah="' + jenis + '">' +
      (id ? '<span style="color:var(--success)">' + ik('file-check', 'lg') + '</span><div class="tumbuh"><p class="t-sm potong">' + esc(nama || 'Berkas terunggah') + '</p><p class="t-cap muted">Tersimpan di server</p></div><button type="button" class="btn netral kecil" data-lihat="' + jenis + '">' + ik('eye', 'sm') + 'Lihat</button><label class="btn halus kecil" tabindex="0">Ganti<input type="file" accept="' + (o.gambar ? 'application/pdf,image/jpeg,image/png' : 'application/pdf') + '"></label>'
        : '<span class="muted">' + ik('upload', 'lg') + '</span><div class="tumbuh"><p class="t-sm">' + (o.gambar ? 'PDF, JPG, atau PNG' : 'Berkas PDF') + ' · maks. 2 MB</p><p class="t-cap muted">' + esc(o.hint || 'Ketuk tombol untuk memilih berkas') + '</p></div><label class="btn garis kecil" tabindex="0">Pilih Berkas<input type="file" accept="' + (o.gambar ? 'application/pdf,image/jpeg,image/png' : 'application/pdf') + '"' + (o.gambar ? '' : '') + '></label>') +
      '</div><span class="galat" hidden></span></div>';
  },
  anggotaHtml: function (S) {
    var fak = opsiFakultas();
    return S.anggota.map(function (a, i) {
      return '<div class="kartu kolom rapat" data-anggota="' + i + '" style="background:var(--bg);box-shadow:none"><div class="baris antara"><b class="t-label">Anggota ' + (i + 1) + '</b><button type="button" class="btn bahaya-halus ikon kecil" data-hapus-anggota="' + i + '" aria-label="Hapus anggota ' + (i + 1) + '">' + ik('trash', 'sm') + '</button></div>' +
        '<div class="pilihan">' + ['Anggota Berangkat', 'Anggota Tidak Berangkat'].map(function (p) { return '<label style="min-height:36px"><input type="radio" name="a_peran_' + i + '" value="' + p + '"' + ((a.peran || 'Anggota Berangkat') === p ? ' checked' : '') + '>' + (p === 'Anggota Berangkat' ? 'Berangkat' : 'Tidak berangkat') + '</label>'; }).join('') + '</div>' +
        '<div class="grid g1-md2" style="gap:8px 16px">' + F.teks('a_nama_' + i, 'Nama', { value: a.nama }) + F.teks('a_nim_' + i, 'NIM', { value: a.nim, mode: 'numeric', tabular: true }) + F.pilih('a_fakultas_' + i, 'Fakultas', fak, { value: a.fakultas }) + '<label class="field"><span>Program Studi</span><select class="input" name="a_prodi_' + i + '" data-v="' + esc(a.prodi) + '"></select></label>' +
        F.teks('a_nik_' + i, 'NIK', { value: a.nik, mode: 'numeric', maks: 16, tabular: true }) + F.teks('a_wa_' + i, 'No. HP/WA', { value: a.wa, type: 'tel', mode: 'tel', tabular: true }) + '</div></div>';
    }).join('');
  },
  langkahHtml: function (S, staf) {
    var d = S.data, P = Sesi.boot.ref.pilihan, L = S.langkah, kat = Sesi.boot.ref.kategori, lain = d.kategori_lomba && kat.indexOf(d.kategori_lomba) < 0;
    if (L === 1) return F.radio('jenis_peserta', 'Jenis kepesertaan', P.jenis_peserta, { value: d.jenis_peserta, hint: 'Isian anggota hanya muncul untuk Kelompok.' }) +
      F.teks('no_reg', 'Nomor registrasi keberangkatan', { value: d.no_reg, mode: 'numeric', maks: 3, placeholder: '3 angka, mis. 012', tabular: true, wajib: staf ? false : undefined, hint: 'Belum punya? <a href="' + esc(Sesi.boot.setelan.TAUTAN_REGISTRASI) + '" target="_blank" rel="noopener">Lihat panduan registrasi' + ik('external-link', 'sm') + '</a>' }) +
      '<h3 class="t-h3" style="margin-top:8px">' + (d.jenis_peserta === 'Kelompok' ? 'Ketua kelompok' : 'Data mahasiswa') + '</h3><div class="grid g1-md2" style="gap:12px 16px">' + F.teks('nama', 'Nama', { value: d.nama }) + F.teks('nim', 'NIM', { value: d.nim, mode: 'numeric', tabular: true, readonly: !staf }) +
      F.pilih('fakultas', 'Fakultas', opsiFakultas(), { value: d.fakultas }) + '<label class="field" data-f="prodi"><span>Program Studi (S1/D3)</span><select class="input" name="prodi" data-v="' + esc(d.prodi) + '"></select><span class="galat" hidden></span></label><input type="hidden" name="jenjang" value="' + esc(d.jenjang) + '">' +
      F.teks('nik', 'NIK', { value: d.nik, mode: 'numeric', maks: 16, placeholder: '16 digit', tabular: true, wajib: staf ? false : undefined }) + F.teks('wa', 'No. HP/WA', { value: d.wa, type: 'tel', mode: 'tel', placeholder: '0812xxxxxxxx', tabular: true, wajib: staf ? false : undefined }) + '</div>' +
      '<div data-f="anggota" class="kolom rapat"' + (d.jenis_peserta === 'Kelompok' ? '' : ' hidden') + '><h3 class="t-h3" style="margin-top:8px">Anggota kelompok</h3><p class="hint">Tambahkan semua anggota, lalu tandai yang berangkat dan yang tidak berangkat.</p><div id="daftarAnggota" class="kolom rapat">' + FormPrestasi.anggotaHtml(S) + '</div><button type="button" class="btn garis" id="tambahAnggota">' + ik('user-plus') + 'Tambah Anggota</button><span class="galat" hidden></span></div>' +
      '<h3 class="t-h3" style="margin-top:8px">Dosen pembimbing</h3><div class="grid g1-md2" style="gap:12px 16px">' + F.teks('dosen', 'Nama dosen pembimbing', { value: d.dosen, wajib: staf ? false : undefined }) + F.teks('nidn', 'NIDN/NUPTK', { value: d.nidn, mode: 'numeric', tabular: true, wajib: false }) + '</div>';
    if (L === 2) return F.radio('kategori_kegiatan', 'Kategori kegiatan', P.kategori_kegiatan, { value: d.kategori_kegiatan }) + F.radio('bentuk', 'Bentuk lomba', P.bentuk, { value: d.bentuk }) +
      '<div class="grid g1-md2" style="gap:12px 16px">' + F.pilih('kategori_pilih', 'Kategori lomba', kat.concat([{ v: '__lain', t: 'Lainnya (tulis sendiri)' }]), { value: lain ? '__lain' : d.kategori_lomba }) + '<div data-lain' + (lain ? '' : ' hidden') + '>' + F.teks('kategori_lain', 'Tulis kategori lomba', { value: lain ? d.kategori_lomba : '' }) + '</div></div><div data-f="kategori_lomba"><span class="galat" hidden></span></div>' +
      F.radio('sumber_dana', 'Sumber dana', P.sumber_dana, { value: d.sumber_dana }) + '<div data-negara' + (d.kategori_kegiatan === 'Internasional' ? '' : ' hidden') + '>' + F.radio('jml_negara', 'Jumlah negara peserta', P.jml_negara, { value: d.jml_negara }) + '</div>' + F.radio('jml_pt', 'Jumlah perguruan tinggi peserta', P.jml_pt, { value: d.jml_pt }) +
      F.teks('judul', 'Judul / tema perlombaan', { value: d.judul, wajib: staf ? false : undefined }) + F.teks('kegiatan', 'Nama kegiatan', { value: d.kegiatan, placeholder: 'Mis. Lomba KTI Inovasi Energi Terbarukan 2026' }) +
      '<div class="grid g1-md2" style="gap:12px 16px">' + F.teks('penyelenggara', 'Nama penyelenggara', { value: d.penyelenggara }) + F.teks('cabang', 'Nama cabang', { value: d.cabang, wajib: false }) + F.teks('lokasi', 'Lokasi lomba', { value: d.lokasi }) + F.teks('jml_peserta', 'Jumlah peserta', { value: d.jml_peserta, mode: 'numeric', tabular: true }) +
      F.pilih('capaian', 'Capaian prestasi', P.capaian, { value: d.capaian }) + F.teks('tahun', 'Tahun kegiatan', { value: d.tahun, mode: 'numeric', maks: 4, tabular: true }) + F.teks('tgl_mulai', 'Tanggal mulai pelaksanaan', { type: 'date', value: d.tgl_mulai }) + F.teks('tgl_selesai', 'Tanggal selesai pelaksanaan', { type: 'date', value: d.tgl_selesai }) + '</div>' +
      '<div class="catatan info" id="turunan" hidden></div>';
    if (L === 3) return '<div class="catatan mint">' + ik('sparkles') + '<span>Unggah foto atau PDF buku rekening. AI akan membaca nomor rekening, nama pemilik, dan bank secara otomatis. <b>Periksa lagi hasilnya</b>, ya.</span></div>' +
      FormPrestasi.unggahHtml(S, 'rekening', 'Buku rekening ketua kelompok / individu', { gambar: true, hint: 'Foto halaman depan buku tabungan yang jelas', wajib: staf ? false : undefined }) +
      '<div class="grid g1-md2" style="gap:12px 16px">' + F.teks('rek_no', 'Nomor rekening', { value: d.rek_no, mode: 'numeric', tabular: true, kelasInput: S.ai ? 'ai' : '', hint: S.ai ? ik('sparkles', 'sm') + ' Dibaca AI (' + esc(S.ai) + ') — koreksi bila keliru' : '' }) + F.teks('rek_bank', 'Bank mitra', { value: d.rek_bank, placeholder: 'Mis. Bank Mandiri', kelasInput: S.ai ? 'ai' : '' }) + '</div>' + F.teks('rek_nama', 'Nama di buku rekening', { value: d.rek_nama, kelasInput: S.ai ? 'ai' : '' });
    return '<p class="hint">Semua bukti berformat PDF, maksimal 2 MB per berkas, diunggah satu per satu.</p>' + FormPrestasi.unggahHtml(S, 'sertifikat', 'Sertifikat / medali / piala', { hint: d.jenis_peserta === 'Kelompok' ? 'Gabungkan sertifikat ketua & semua anggota menjadi 1 PDF' : '' }) +
      '<div class="grid g1-md2" style="gap:12px 16px">' + F.teks('tgl_sertifikat', 'Tanggal sertifikat ditandatangani', { type: 'date', value: d.tgl_sertifikat, wajib: staf ? false : undefined }) + F.teks('url_penyelenggara', 'URL laman penyelenggara', { type: 'url', value: d.url_penyelenggara, placeholder: 'https://…', wajib: staf ? false : undefined }) + '</div>' +
      F.teks('url_medsos', 'URL media sosial panitia atau URL berita', { type: 'url', value: d.url_medsos, placeholder: 'https://…', wajib: false }) +
      FormPrestasi.unggahHtml(S, 'foto', 'Foto upacara penyerahan penghargaan', { wajib: false }) + FormPrestasi.unggahHtml(S, 'undangan', 'Surat undangan / invitasi kegiatan', { wajib: false }) +
      '<h3 class="t-h3" style="margin-top:8px">Surat tugas</h3>' + F.radio('jenis_st', 'Jenis surat tugas', P.jenis_st, { value: d.jenis_st }) + FormPrestasi.unggahHtml(S, 'st', 'Surat tugas Dekan/Rektor', { wajib: staf ? false : undefined }) +
      '<h3 class="t-h3" style="margin-top:8px">Surat keputusan <span class="opsional t-sm muted">(boleh menyusul)</span></h3>' + F.radio('jenis_sk', 'Jenis surat keputusan', P.jenis_sk, { value: d.jenis_sk }) + FormPrestasi.unggahHtml(S, 'sk', 'File SK Dekan/Rektor', { wajib: false }) +
      '<div class="grid g1-md2" style="gap:12px 16px">' + F.teks('no_sk', 'Nomor SK Dekan/Rektor', { value: d.no_sk, wajib: false }) + F.teks('tgl_sk', 'Tanggal SK Dekan/Rektor', { type: 'date', value: d.tgl_sk, wajib: false }) + '</div>';
  },
  /** Pasang form ke ctx. opsi: { staf, id, kembali, sesudahKirim(id) } */
  pasang: function (ctx, opsi) {
    var staf = !!opsi.staf, st = ctx.st, kunci = (opsi.id || 'baru') + '|' + Sesi.uid, el = ctx.el, kSesi = 'draf_' + kunci;
    function mulai(x) {
      var S = st.form && st.form.kunci === kunci ? st.form : null;
      if (!S) {
        S = { kunci: kunci, id: opsi.id || '', data: {}, anggota: [], langkah: 1, berkasNama: {}, lokal: {}, kotor: false, status: 'Draf', salah: {} };
        if (x) { S.data = Object.assign({}, x.data); S.anggota = x.anggota.map(function (a) { return Object.assign({}, a); }); S.status = x.data.status; S.catatan = x.data.catatan; }
        else { var me = Sesi.me; if (!staf) S.data = { nama: me.nama, nim: me.id, fakultas: me.fakultas, prodi: me.prodi, jenjang: me.jenjang, wa: me.wa }; S.data.jenis_peserta = 'Individu'; S.data.tahun = TAHUN_INI; }
        try { var b = JSON.parse(sessionStorage.getItem(kSesi) || 'null'); if (b && (!x || b.t > Date.parse(String(x.data.diubah || '').replace(' ', 'T') + '+07:00'))) { S.data = Object.assign(S.data, b.data); S.anggota = b.anggota || S.anggota; S.id = S.id || b.id || ''; S.kotor = true; } } catch (e) { }
        st.form = S;
      }
      gambar(S);
    }
    function cadang(S) { try { sessionStorage.setItem(kSesi, JSON.stringify({ t: Date.now(), id: S.id, data: S.data, anggota: S.anggota })); } catch (e) { } }
    function kumpul(S) {
      var w = $('#isiLangkah', el); if (!w) return; var v = F.ambil(w);
      if (S.langkah === 1) { S.anggota = S.anggota.map(function (a, i) { return { peran: v['a_peran_' + i] || a.peran || 'Anggota Berangkat', nama: v['a_nama_' + i], nim: (v['a_nim_' + i] || '').replace(/\D/g, ''), fakultas: v['a_fakultas_' + i], prodi: v['a_prodi_' + i], nik: (v['a_nik_' + i] || '').replace(/\D/g, ''), wa: v['a_wa_' + i] }; }); }
      if (S.langkah === 2) { v.kategori_lomba = v.kategori_pilih === '__lain' ? v.kategori_lain : v.kategori_pilih; delete v.kategori_pilih; delete v.kategori_lain; if (v.kategori_kegiatan !== 'Internasional') v.jml_negara = ''; }
      Object.keys(v).forEach(function (k) { if (!/^a_/.test(k)) S.data[k] = v[k]; });
    }
    function simpanDraf(S, diam) {
      kumpul(S); cadang(S);
      if (S.menyimpan) return S.menyimpan;
      var data = {}; SKEMA_FORM.forEach(function (k) { if (S.data[k] !== undefined) data[k] = S.data[k]; });
      S.menyimpan = T('prestasi.simpan', { id: S.id, data: data, anggota: S.anggota }, { diam: diam }).then(function (r) { S.menyimpan = null; S.id = r.id; S.kotor = false; cadang(S); var c = $('#statusDraf', el); if (c) c.textContent = 'Draf tersimpan ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); return r; }, function (er) { S.menyimpan = null; throw er; });
      return S.menyimpan;
    }
    function boleDraf(S) { return S.status === 'Draf' || S.status === 'Perlu Perbaikan' || staf; }
    function ke(S, n) {
      kumpul(S); cadang(S); S.langkah = Math.max(1, Math.min(4, n)); gambar(S); window.scrollTo(0, 0);
      if (S.kotor && boleDraf(S)) simpanDraf(S, true).catch(function () { });                       // pindah langkah seketika; draf disimpan diam-diam di latar
    }
    function gambar(S) {
      var L = S.langkah, salahDi = function (i) { return FormPrestasi.KOLOM[i].some(function (k) { return S.salah[k]; }); };
      var stepper = '<nav class="langkah" aria-label="Tahapan pengisian" style="grid-template-columns:repeat(4,minmax(0,1fr))">' + FormPrestasi.LANGKAH.map(function (t, i) { return '<button type="button" data-langkah="' + (i + 1) + '" class="' + (salahDi(i) ? 'salah' : L === i + 1 ? 'kini' : L > i + 1 ? 'beres' : '') + '"' + (L === i + 1 ? ' aria-current="step"' : '') + '><span class="titik">' + (salahDi(i) ? '!' : L > i + 1 ? ik('check', 'sm') : i + 1) + '</span><span>' + t + '</span></button>'; }).join('') + '</nav>' +
        '<div class="progres" role="progressbar" aria-valuenow="' + L + '" aria-valuemin="1" aria-valuemax="4"><i style="width:' + (L * 25) + '%"></i></div>';
      var isi = (S.status === 'Perlu Perbaikan' && S.catatan ? '<div class="catatan warn">' + ik('alert-circle') + '<span><b>Catatan petugas:</b> ' + esc(S.catatan) + '</span></div>' : '') + stepper +
        '<form class="kartu kolom" id="isiLangkah" novalidate autocomplete="off"><div class="baris antara"><h2 class="t-h2">' + ['A', 'B', 'C', 'D'][L - 1] + '. ' + FormPrestasi.LANGKAH[L - 1] + '</h2><span class="t-cap muted" id="statusDraf">' + (S.id ? esc(S.id) : 'Belum disimpan') + '</span></div>' + FormPrestasi.langkahHtml(S, staf) + '</form>' +
        '<div class="aksi-lengket">' + (L > 1 ? '<button type="button" class="btn netral" data-langkah="' + (L - 1) + '">' + ik('arrow-left', 'sm') + '<span>Kembali</span></button>' : '') + '<button type="button" class="btn garis" id="btnDraf">' + ik('save', 'sm') + '<span>Simpan Draf</span></button>' +
        (L < 4 ? '<button type="button" class="btn tumbuh" data-langkah="' + (L + 1) + '">Lanjut' + ik('arrow-right', 'sm') + '</button>' : '<button type="button" class="btn aksen tumbuh" id="btnKirim">' + ik('send', 'sm') + (staf ? 'Simpan & Teruskan ke Admin' : S.status === 'Perlu Perbaikan' ? 'Kirim Ulang' : 'Kirim Pengajuan') + '</button>') + '</div>';
      var judul = S.id && !/^baru/.test(kunci) ? (S.status === 'Perlu Perbaikan' ? 'Perbaiki Pengajuan' : 'Ubah Pengajuan') : (staf ? 'Input Prestasi atas Nama Mahasiswa' : 'Ajukan Prestasi');
      if (staf) el.innerHTML = '<header class="staf-kepala"><div class="baris"><a class="btn netral ikon kecil" href="' + opsi.kembali + '" aria-label="Kembali">' + ik('arrow-left') + '</a><div><h1 class="t-h2">' + judul + '</h1><p class="t-cap muted">Langkah ' + L + ' dari 4 · isian wajib lebih longgar untuk input staf</p></div></div></header><main class="staf-isi" style="max-width:860px;width:100%;margin:0 auto">' + isi + '</main>';
      else { el.style.display = 'contents'; el.innerHTML = barAtas(judul, '<span class="chip garis">Langkah ' + L + '/4</span>', opsi.kembali) + '<main class="mhs-isi polos" style="gap:16px">' + isi + '</main>'; }
      var w = $('#isiLangkah', el);
      if (L === 1) { pilihFakProdi(w, 'fakultas', 'prodi', 'jenjang'); S.anggota.forEach(function (a, i) { pilihFakProdi(w, 'a_fakultas_' + i, 'a_prodi_' + i); }); }
      if (L === 2) turunan(S);
      if (Object.keys(S.salah).length) { var f = {}; FormPrestasi.KOLOM[L - 1].forEach(function (k) { if (S.salah[k]) f[k] = S.salah[k]; }); if (Object.keys(f).length) setTimeout(function () { F.galat(w, f); }, 30); }
    }
    function turunan(S) {
      var t = $('#turunan', el), v = F.ambil($('#isiLangkah', el)); if (!t) return;
      var n = $('[data-negara]', el); if (n) n.hidden = v.kategori_kegiatan !== 'Internasional';
      var l = $('[data-lain]', el); if (l) l.hidden = v.kategori_pilih !== '__lain';
      if (v.kategori_kegiatan && v.tgl_selesai) { t.hidden = false; t.innerHTML = ik('info') + '<span>Dihitung otomatis: tingkat <b>' + esc(tingkatDari_(v.kategori_kegiatan)) + '</b> · triwulan <b>' + (romawi_(triwulanDari_(v.tgl_selesai)) || '-') + '</b> tahun ' + esc(v.tgl_selesai.slice(0, 4)) + '.</span>'; } else t.hidden = true;
    }
    var S0 = function () { return st.form; };
    ctx.on('input', '#isiLangkah', function () { var S = S0(); S.kotor = true; cadangLambat(); });
    var cadangLambat = debounce(function () { var S = S0(); if (S && $('#isiLangkah', el)) { kumpul(S); cadang(S); } }, 800);
    ctx.on('change', '#isiLangkah', function (e) {
      var S = S0(), n = e.target.name; S.kotor = true;
      if (n === 'jenis_peserta') { kumpul(S); if (S.data.jenis_peserta === 'Kelompok' && !S.anggota.length) S.anggota.push({ peran: 'Anggota Berangkat' }); gambar(S); }
      else if (S.langkah === 2) { turunan(S); if (n === 'tgl_selesai' && e.target.value) { var th = $('[name=tahun]', el); if (th && (!th.value || th.value !== e.target.value.slice(0, 4))) th.value = e.target.value.slice(0, 4); } }
      if (e.target.type === 'file' && e.target.files[0]) unggah(S, e.target.closest('[data-unggah]').getAttribute('data-unggah'), e.target.files[0]);
    });
    ctx.on('click', '#tambahAnggota', function () { var S = S0(); kumpul(S); S.anggota.push({ peran: 'Anggota Berangkat' }); S.kotor = true; gambar(S); var k = $$('[data-anggota]', el).pop(); if (k) { k.scrollIntoView({ block: 'center', behavior: 'smooth' }); var i = $('input[type=text]', k); if (i) i.focus({ preventScroll: true }); } });
    ctx.on('click', '[data-hapus-anggota]', function (e, t) { var S = S0(); kumpul(S); S.anggota.splice(+t.getAttribute('data-hapus-anggota'), 1); S.kotor = true; gambar(S); });
    ctx.on('click', '[data-langkah]', function (e, t) { ke(S0(), +t.getAttribute('data-langkah')); });
    ctx.on('click', '#btnDraf', function (e, t) { sibuk(t, simpanDraf(S0(), false)).then(function () { toast('Draf tersimpan.', 'ok'); }).catch(galat); });
    ctx.on('click', '[data-lihat]', function (e, t) { var S = S0(), j = t.getAttribute('data-lihat'); if (S.lokal[j]) window.open(S.lokal[j], '_blank', 'noopener'); else (S.kotor ? simpanDraf(S, true) : Promise.resolve()).then(function () { bukaBerkas(S.id, S.data['f_' + j], t); }); });
    ctx.on('keydown', '.unggah label', function (e, t) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('input', t).click(); } });
    function unggah(S, jenis, file) {
      var kotak = $('[data-unggah="' + jenis + '"]', el), gambarOk = jenis === 'rekening' && /^image\/(jpeg|png)$/.test(file.type);
      if (file.type !== 'application/pdf' && !gambarOk) return toast(jenis === 'rekening' ? 'Buku rekening harus PDF, JPG, atau PNG.' : 'Berkas harus berformat PDF.', 'bad');
      if (!gambarOk && file.size > 2 * 1024 * 1024) return toast('Ukuran berkas maksimal 2 MB. Berkas ini ' + des(file.size / 1048576, 1) + ' MB.', 'bad');
      var henti = function () { };
      if (jenis === 'rekening') henti = pindai(kotak, file.name);
      else { kotak.classList.remove('ada', 'salah'); kotak.innerHTML = '<div class="skel" style="width:40px;height:40px;border-radius:50%"></div><div class="tumbuh"><p class="t-sm">Mengunggah ' + esc(file.name) + '…</p><p class="t-cap muted">Mohon tunggu sebentar</p></div>'; }
      kumpul(S);
      var siap = gambarOk ? perkecilGambar(file) : bacaBerkas(file).then(function (b) { return { b64: b, mime: file.type, nama: file.name }; });
      Promise.all([siap, S.id ? Promise.resolve() : simpanDraf(S, true)]).then(function (h) {
        if (jenis === 'rekening') henti.tahap('Mengunggah dan membaca dengan AI — biasanya 10–30 detik');
        return T('berkas.unggah', { prestasiId: S.id, tahun: S.data.tahun || TAHUN_INI, jenis: jenis, nama: h[0].nama, mime: h[0].mime, b64: h[0].b64, baca: jenis === 'rekening' }, { batasMs: 120000 });
      }).then(function (r) {
        henti(); kumpul(S); S.data['f_' + jenis] = r.id; S.berkasNama[jenis] = file.name; try { S.lokal[jenis] = URL.createObjectURL(file); } catch (e) { } S.kotor = true; delete S.salah['f_' + jenis];
        if (jenis === 'rekening') { if (r.ai && (r.ai.rek_no || r.ai.rek_nama)) { S.data.rek_no = r.ai.rek_no || S.data.rek_no; S.data.rek_nama = r.ai.rek_nama || S.data.rek_nama; S.data.rek_bank = r.ai.rek_bank || S.data.rek_bank; S.ai = r.ai.penyedia || 'AI'; toast('AI selesai membaca buku rekening. Periksa lagi hasilnya.', 'ok'); } else { S.ai = ''; toast('Berkas terunggah. AI belum bisa membaca — isi data rekening secara manual.', 'warn'); } }
        else toast('Berkas terunggah.', 'ok');
        gambar(S); simpanDraf(S, true).catch(function () { });
      }).catch(function (er) { henti(); galat(er); gambar(S); });
    }
    /** Indikator membaca/memindai buku rekening: garis pindai bergerak + penghitung detik. Mengembalikan fungsi penghenti (punya .tahap(teks)). */
    function pindai(kotak, nama) {
      kotak.classList.remove('ada', 'salah'); kotak.classList.add('membaca');
      kotak.innerHTML = '<div class="pindai" role="status" aria-live="polite"><div class="pindai-doc" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="tumbuh"><p class="t-sm"><b>Memindai buku rekening…</b></p><p class="t-cap muted" id="pindaiKet">Menyiapkan ' + esc(nama) + '</p><div class="pindai-bar" aria-hidden="true"></div></div></div>';
      var t0 = Date.now(), tahap = 'Menyiapkan ' + esc(nama), id = setInterval(tampil, 1000);
      function tampil() { var k = $('#pindaiKet', el); if (!k) return clearInterval(id); k.innerHTML = tahap + ' · ' + Math.round((Date.now() - t0) / 1000) + ' dtk'; }
      var stop = function () { clearInterval(id); kotak.classList.remove('membaca'); }; stop.tahap = function (t) { tahap = esc(t); tampil(); };
      return stop;
    }
    ctx.on('click', '#btnKirim', function (e, t) {
      var S = S0(); kumpul(S); cadang(S);
      var data = {}; SKEMA_FORM.forEach(function (k) { if (S.data[k] !== undefined) data[k] = S.data[k]; });
      var ringkas = (data.kegiatan || data.judul) ? '<p class="t-sm">Pengajuan: <b>' + esc(data.kegiatan || data.judul) + '</b>' + (data.capaian ? ' (' + esc(data.capaian) + ')' : '') + '</p>' : '';
      var isiPernyataan = '<div class="kolom rapat">' + ringkas +
        '<div class="catatan info">' + ik('shield-check') + '<div class="kolom xs"><p class="t-label">Pernyataan Kebenaran Data</p>' +
        '<ol style="margin:4px 0 0;padding-left:18px;font-weight:400;font-size:13.5px;line-height:20px">' +
        '<li>Seluruh data prestasi, identitas, dan berkas bukti yang saya unggah adalah <b>benar, asli, dan dapat dipertanggungjawabkan</b>.</li>' +
        '<li>Saya bersedia menerima pembatalan pengajuan dan/atau sanksi sesuai ketentuan Universitas Sriwijaya apabila di kemudian hari ditemukan ketidaksesuaian atau pemalsuan data/dokumen.</li>' +
        '<li>Setelah dikirim, pengajuan diteruskan ke admin/petugas untuk diverifikasi dan <b>tidak dapat diubah</b> kecuali diminta perbaikan.</li>' +
        '</ol></div></div></div>';
      var lanjut = staf ? Promise.resolve(true) : konfirmasi(isiPernyataan, {
        judul: 'Persetujuan & Pernyataan Pengajuan',
        ok: 'Setuju & Kirim',
        centang: {
          label: 'Saya telah membaca dan menyatakan bahwa seluruh data dan berkas yang diunggah adalah benar serta dapat dipertanggungjawabkan.',
          nilai: false,
          wajib: true,
          pesan: 'Anda wajib mencentang pernyataan kebenaran data sebelum mengirim pengajuan.'
        }
      });
      lanjut.then(function (y) {
        if (!y) return;
        var daftar = staf ? [['prestasi.daftar', { lingkup: 'antre' }], ['auth.boot', {}]] : [['prestasi.daftar', {}]];
        return sibuk(t, (S.menyimpan || Promise.resolve()).catch(function () { }).then(function () {
          return T('prestasi.simpan', { id: S.id, data: data, anggota: S.anggota, kirim: true, pernyataan: staf ? undefined : !!(y && y.centang) }, { sesudah: daftar, lengkap: true });
        })).then(function (res) {
          var r = res.data; try { sessionStorage.removeItem(kSesi); } catch (x) { } st.form = null; toast(r.pesan, 'ok');
          if (staf && res.sesudah && res.sesudah[1] && res.sesudah[1].ok) { Sesi.terapkanBoot(res.sesudah[1].data); Shell.gambarMenu(); }
          opsi.sesudahKirim(r.id);
        });
      }).catch(function (er) {
        if (er.fields) { S.salah = er.fields; var i = FormPrestasi.KOLOM.findIndex(function (ks) { return ks.some(function (k) { return er.fields[k]; }); }); S.langkah = i > -1 ? i + 1 : S.langkah; gambar(S); }
        galat(er);
      });
    });
    if (opsi.id) return Q('prestasi.detail', { id: opsi.id }).then(function (x) { if (ctx.basi()) return; if (!x.hak.ubah) { toast('Pengajuan berstatus "' + x.data.status + '" tidak dapat diubah.', 'warn'); location.replace(opsi.kembali); return; } mulai(x); });
    mulai(null);
  }
};
var SKEMA_FORM = [].concat.apply([], FormPrestasi.KOLOM).filter(function (k) { return k !== 'anggota'; });
Router.daftar('m/ajukan', {
  judul: 'Ajukan Prestasi', tata: 'mhs', kerangka: 'mhs', tanpaSegar: true, muat: function (q, arg) { return arg ? [['prestasi.detail', { id: decodeURIComponent(arg) }]] : []; }, render: function (ctx) {
    var id = ctx.arg ? decodeURIComponent(ctx.arg) : '';
    return FormPrestasi.pasang(ctx, { id: id, kembali: id ? '#/m/detail/' + encodeURIComponent(id) : '#/m', sesudahKirim: function (idBaru) { location.hash = '#/m/detail/' + encodeURIComponent(idBaru); } });
  }
});

Router.daftar('m/kompetisi', {
  judul: 'Info Kompetisi', tata: 'mhs', kerangka: 'mhs', muat: function () { return [['kompetisi.daftar', {}]]; }, render: function (ctx) {
    return Q('kompetisi.daftar', {}).then(function (h) {
      if (ctx.basi()) return; ctx.el.style.display = 'contents';
      var w = document.createElement('main'); w.className = 'mhs-isi polos'; w.style.gap = '16px';
      ctx.el.innerHTML = barAtas('Info Kompetisi', '', '#/m'); ctx.el.appendChild(w);
      halamanKompetisi(Object.assign({}, ctx, { el: w }), { kompetisi: h.baris }, '<p class="muted">Lomba, beasiswa, penghargaan, dan pelatihan yang masih dibuka.</p>');
    });
  }
});

Router.daftar('m/profil', {
  judul: 'Profil', tata: 'mhs', kerangka: 'mhs', tanpaSegar: true, render: function (ctx) {
    var me = Sesi.me, el = ctx.el; el.style.display = 'contents';
    el.innerHTML = barAtas('Profil Saya', '', '#/m') + '<main class="mhs-isi polos" style="gap:16px"><section class="kartu baris" style="gap:16px"><div class="avatar" id="fotoAvatar" style="border-color:var(--primary)">' + esc(inisial(me.nama)) + '</div><div class="tumbuh"><h2 class="t-h2">' + esc(me.nama) + '</h2><p class="t-sm muted num">NIM ' + esc(me.id) + '</p><p class="t-cap muted num">' + ik('smartphone', 'sm') + ' ' + esc(me.wa || '-') + ' (nomor login)</p></div></section>' +
      '<section class="kartu kolom" id="kFoto"><h3 class="t-h3">Foto Profil</h3><p class="t-sm">Unggah foto dengan wajah yang jelas.</p>' +
      '<div class="foto-aksi"><label class="btn netral" for="fotoFile">' + ik('image', 'sm') + 'Pilih Foto</label>' +
      '<label class="btn netral" for="fotoKamera">' + ik('camera', 'sm') + 'Swafoto</label>' +
      '<button class="btn bahaya-halus" id="fotoHapus"' + (me.foto ? '' : ' hidden') + '>' + ik('trash', 'sm') + 'Hapus Foto</button></div>' +
      '<input type="file" id="fotoFile" accept="image/jpeg,image/png,image/webp" hidden><input type="file" id="fotoKamera" accept="image/*" capture="user" hidden>' +
      '<button class="btn aksen" id="fotoSimpan" hidden>' + ik('save', 'sm') + 'Simpan Foto</button>' +
      '<p class="t-cap muted" id="fotoInfo" role="status">JPG, PNG, atau WebP.</p></section>' +
      '<form class="kartu kolom" id="fp" novalidate><h3 class="t-h3">Data Akademik &amp; Kontak</h3>' + F.teks('email', 'Email', { type: 'email', value: me.email }) + F.pilih('fakultas', 'Fakultas', opsiFakultas(), { value: me.fakultas }) + '<label class="field"><span>Program Studi</span><select class="input" name="prodi" data-v="' + esc(me.prodi) + '"></select></label><input type="hidden" name="jenjang" value="' + esc(me.jenjang) + '">' +
      '<button class="btn">' + ik('save', 'sm') + 'Simpan Profil</button></form>' +
      '<section class="kartu kolom rapat"><h3 class="t-h3">Aplikasi</h3><button class="btn netral" id="pasangApp" hidden>' + ik('download') + 'Pasang Aplikasi di Perangkat Ini</button><a class="btn netral" href="#/">' + ik('globe') + 'Lihat Halaman Publik</a><button class="btn bahaya-halus" data-keluar>' + ik('log-out') + 'Keluar</button><p class="t-cap muted tengah">Portal Mahasiswa Berprestasi v' + esc(APP.VERSI) + '</p></section></main>';
    pilihFakProdi(el, 'fakultas', 'prodi', 'jenjang'); if (window.PWA) PWA.tombol();
    /* ---- foto profil: pilih → kompres di browser → pratinjau → simpan (asli + kompres ke Drive) ---- */
    var fs = { file: null, kecil: null }, ava = $('#fotoAvatar', el), info = $('#fotoInfo', el), bSimpan = $('#fotoSimpan', el), bHapus = $('#fotoHapus', el), MB = function (n) { return des(n / 1048576, 1) + ' MB'; };
    Foto.pasang(ava, me);
    function pilihFoto(e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return toast('Foto harus berformat JPG, PNG, atau WebP.', 'bad');
      if (f.size > 12 * 1048576) return toast('Ukuran foto maksimal 12 MB. Foto ini ' + MB(f.size) + '.', 'bad');
      info.textContent = 'Memproses foto…';
      kompresFoto(f).then(function (k) {
        fs.file = f; fs.kecil = k; Foto.taruh(ava, k.url, me.nama); bSimpan.hidden = false;
        info.textContent = 'Pratinjau siap. Ukuran asli ' + MB(f.size) + (f.size > k.ukuran * 1.2 ? ' → dikompres menjadi ' + des(k.ukuran / 1024, 0) + ' KB' : ' (' + des(k.ukuran / 1024, 0) + ' KB setelah disesuaikan)') + ' · ' + k.sisi + ' × ' + k.sisi + ' px. Klik Simpan Foto.';
      }).catch(function (er) { info.textContent = er.message; toast(er.message, 'bad'); });
    }
    $('#fotoFile', el).onchange = pilihFoto; $('#fotoKamera', el).onchange = pilihFoto;
    function simpanFoto(btn) {
      if (!fs.file || !fs.kecil) return Promise.resolve(false);
      var f = fs.file, k = fs.kecil;
      return sibuk(btn, bacaBerkas(f).then(function (b64) {
        return T('profil.foto.unggah', { asli: { b64: b64, nama: f.name }, kecil: { b64: k.b64 } }, { batasMs: 120000 });
      }).then(function (r) {
        return T('profil.foto.simpan', { asli_id: r.asli_id, kecil_id: r.kecil_id, tanda: r.tanda }, { sesudah: [['auth.boot', {}]], lengkap: true, batasMs: 60000 });
      }).then(function (res) {
        if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Sesi.terapkanBoot(res.sesudah[0].data);
        else if (Sesi.boot && Sesi.boot.me) { Sesi.boot.me.foto = true; Sesi.boot.me.fotoV = res.data.v; Sesi.terapkanBoot(Sesi.boot); }
        me = Sesi.me || me; Foto.simpanLokal(res.data.v, k.url);
        fs.file = fs.kecil = null; bSimpan.hidden = true; bHapus.hidden = false; info.textContent = 'Foto profil tersimpan.'; toast(res.data.pesan, 'ok');
        return true;
      }));
    }
    bSimpan.onclick = function () { simpanFoto(bSimpan).catch(function (er) { galat(er); }); };
    bHapus.onclick = function () {
      konfirmasi('Lepas foto dari profil?', { ok: 'Hapus Foto' }).then(function (y) {
        if (y) sibuk(bHapus, T('profil.foto.hapus', {}, { sesudah: [['auth.boot', {}]], lengkap: true })).then(function (res) {
          if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Sesi.terapkanBoot(res.sesudah[0].data);
          me = Sesi.me || me; Foto.bersih(); Foto.taruh(ava, '', me.nama); fs.file = fs.kecil = null; bSimpan.hidden = true; bHapus.hidden = true; info.textContent = 'Foto dilepas dari profil.'; toast(res.data.pesan, 'ok');
        }).catch(galat);
      });
    };
    $('#fp', el).onsubmit = function (e) {
      e.preventDefault(); var v = F.ambil(e.target), btn = $('button', e.target);
      var proses = fs.file && fs.kecil ? simpanFoto(bSimpan) : Promise.resolve();
      sibuk(btn, proses.then(function () { return T('profil.simpan', v, { sesudah: [['auth.boot', {}]], lengkap: true }); }).then(function (res) {
        if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Sesi.terapkanBoot(res.sesudah[0].data);
        me = Sesi.me || me; toast(res.data.pesan, 'ok');
      })).catch(function (er) { if (er.fields) F.galat(e.target, er.fields); galat(er); });
    };
  }
});
