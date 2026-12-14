/**
 * L_Data.gs — Data Kemendiktisaintek, info kompetisi, kandidat, mahasiswa, impor/migrasi (pindai dulu, aman diulang),
 * pusat notifikasi (antrean, siaran WA), dan log aktivitas.
 */
function modulData_(CC) {
  var E = CC.env, D = E.db, A = CC.aksi;

  /* ------------------------------ Kemendiktisaintek ------------------------------ */
  function diktiBersih(p) {
    var d = { jenis: CC.rapi(p.jenis, 40), nama: CC.rapi(p.nama, 80), nim: String(p.nim || '').replace(/\D/g, ''), fakultas: CC.rapi(p.fakultas, 80), prodi: CC.rapi(p.prodi, 80), no_st: CC.rapi(p.no_st, 80),
      penyelenggara: CC.rapi(p.penyelenggara, 120), tgl: keTanggal_(p.tgl), tautan: CC.rapi(p.tautan, 300) };
    CC.wajib(d.jenis, 'Pilih jenis kegiatan.', 'jenis'); CC.wajib(d.nama.length >= 3, 'Nama mahasiswa wajib diisi.', 'nama');
    CC.wajib(!d.nim || /^\d{8,16}$/.test(d.nim), 'NIM harus 8–16 digit angka.', 'nim');
    CC.wajib(d.tgl, 'Tanggal pelaksanaan wajib diisi.', 'tgl');
    if (!d.fakultas && d.nim) d.fakultas = CC.fakultasDariNim(d.nim);
    d.triwulan = triwulanDari_(d.tgl); d.tahun = d.tgl.slice(0, 4);
    return d;
  }
  A('dikti.daftar', { peran: 'SA,AD,PT' }, function (ctx, p) {
    var tahun = String(p.tahun || E.hari().slice(0, 4));
    return { tahun: tahun, tahunAda: CC.tahunData(), baris: D.all('Diktisaintek').filter(function (r) { return (String(r.tgl || '').slice(0, 4) || String(r.tahun)) === tahun; })
      .map(function (r) { return { id: r.id, jenis: r.jenis, nama: r.nama, nim: r.nim, fakultas: r.fakultas, prodi: r.prodi, no_st: r.no_st, penyelenggara: r.penyelenggara, tgl: r.tgl, tautan: r.tautan, triwulan: Number(r.triwulan) || triwulanDari_(r.tgl) || 0 }; })
      .sort(function (a, b) { return a.jenis.localeCompare(b.jenis) || a.nama.localeCompare(b.nama); }) };
  });
  A('dikti.simpan', { peran: 'SA,AD,PT', tulis: true }, function (ctx, p) {
    var d = diktiBersih(p);
    if (p.id) { CC.wajib(D.get('Diktisaintek', p.id), 'Data tidak ditemukan.'); D.update('Diktisaintek', p.id, d); }
    else { d.id = CC.id('DKT'); d.kunci_impor = ''; d.dibuat = E.waktu(); d.oleh = ctx.me.nama; D.insert('Diktisaintek', [d]); }
    CC.log(ctx, p.id ? 'DIKTI_UBAH' : 'DIKTI_TAMBAH', p.id || d.id, d.jenis + ' · ' + d.nama);
    return { id: p.id || d.id, pesan: 'Data ' + d.jenis + ' tersimpan.' };
  });
  A('dikti.hapus', { peran: 'SA,AD,PT', tulis: true }, function (ctx, p) {
    var ids = (p.ids || [p.id]).slice(0, 500), n = 0;
    ids.forEach(function (id) { if (D.get('Diktisaintek', id)) { D.hapus('Diktisaintek', id); n++; } });
    CC.log(ctx, 'DIKTI_HAPUS', ids.slice(0, 5).join(','), n + ' baris');
    return { pesan: n + ' data dihapus.' };
  });

  /* ------------------------------ info kompetisi ------------------------------ */
  function kompRingkas(r) { return { id: r.id, judul: r.judul, jenis: r.jenis, penyelenggara: r.penyelenggara, deadline: r.deadline, deskripsi: r.deskripsi, tautan: r.tautan, poster: r.poster, tayang: r.tayang !== 'TIDAK' }; }
  CC.kompetisiTayang = function () {
    var hari = E.hari();
    return D.all('Kompetisi').filter(function (r) { return r.tayang !== 'TIDAK' && (!r.deadline || r.deadline >= hari); })     // lewat deadline → otomatis tersembunyi
      .sort(function (a, b) { return String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')); }).map(kompRingkas);
  };
  A('kompetisi.daftar', { publik: true }, function () { return { baris: CC.kompetisiTayang(), hari: E.hari() }; });
  A('kompetisi.kelola', { peran: 'SA,AD,PT' }, function () {
    return { baris: D.all('Kompetisi').map(kompRingkas).sort(function (a, b) { return String(b.deadline).localeCompare(String(a.deadline)); }), hari: E.hari() };
  });
  A('kompetisi.simpan', { peran: 'SA,AD,PT', tulis: true }, function (ctx, p) {
    var d = { judul: CC.rapi(p.judul, 160), jenis: PILIHAN.jenis_kompetisi.indexOf(p.jenis) > -1 ? p.jenis : 'Lomba', penyelenggara: CC.rapi(p.penyelenggara, 120), deadline: keTanggal_(p.deadline),
      deskripsi: String(p.deskripsi || '').trim().slice(0, 2000), tautan: CC.rapi(p.tautan, 300), poster: CC.rapi(p.poster, 300), tayang: p.tayang === false ? 'TIDAK' : 'YA' };
    CC.wajib(d.judul.length >= 4, 'Judul wajib diisi.', 'judul'); CC.wajib(d.penyelenggara, 'Penyelenggara wajib diisi.', 'penyelenggara');
    CC.wajib(d.deadline, 'Tanggal deadline wajib diisi.', 'deadline'); CC.wajib(!d.tautan || /^https?:\/\//i.test(d.tautan), 'Tautan harus diawali https://', 'tautan');
    if (p.id) { CC.wajib(D.get('Kompetisi', p.id), 'Info tidak ditemukan.'); D.update('Kompetisi', p.id, d); }
    else { d.id = CC.id('KMP'); d.dibuat = E.waktu(); d.oleh = ctx.me.nama; D.insert('Kompetisi', [d]); }
    CC.log(ctx, p.id ? 'KOMPETISI_UBAH' : 'KOMPETISI_TAMBAH', p.id || d.id, d.judul);
    return { id: p.id || d.id, pesan: 'Info kompetisi tersimpan.' };
  });
  A('kompetisi.hapus', { peran: 'SA,AD,PT', tulis: true }, function (ctx, p) {
    var r = D.get('Kompetisi', p.id); CC.wajib(r, 'Info tidak ditemukan.'); D.hapus('Kompetisi', p.id); CC.log(ctx, 'KOMPETISI_HAPUS', p.id, r.judul);
    return { pesan: 'Info kompetisi dihapus.' };
  });
  A('berkas.poster', { peran: 'SA,AD,PT' }, function (ctx, p) {
    var mime = String(p.mime || ''), b64 = String(p.b64 || '');
    CC.wajib(/^image\/(jpeg|png|webp)$/.test(mime), 'Poster harus JPG, PNG, atau WebP.'); CC.wajib(b64.length * 0.75 <= 2 * 1024 * 1024, 'Ukuran poster maksimal 2 MB.');
    return E.berkas.poster({ nama: 'poster_' + CC.rapi(p.nama, 60).replace(/[^\w.\- ]/g, ''), mime: mime, b64: b64 });
  });

  /* ------------------------------ kandidat ------------------------------ */
  A('kandidat.daftar', { peran: 'SA,AD' }, function () { return { baris: D.all('Kandidat').slice().sort(function (a, b) { return String(b.dibuat).localeCompare(String(a.dibuat)); }) }; });
  A('kandidat.simpan', { peran: 'SA,AD', tulis: true }, function (ctx, p) {
    var d = { nim: String(p.nim || '').replace(/\D/g, ''), nama: CC.rapi(p.nama, 80), fakultas: CC.rapi(p.fakultas, 80), prodi: CC.rapi(p.prodi, 80), jenis: CC.rapi(p.jenis, 40), periode: CC.rapi(p.periode, 20), catatan: CC.rapi(p.catatan, 300) };
    CC.wajib(d.nama, 'Nama mahasiswa wajib diisi.'); CC.wajib(PILIHAN.jenis_kandidat.indexOf(d.jenis) > -1, 'Pilih jenis seleksi.', 'jenis'); CC.wajib(d.periode, 'Periode wajib diisi.', 'periode');
    CC.wajib(p.id || !D.all('Kandidat').some(function (k) { return k.nim === d.nim && k.jenis === d.jenis && k.periode === d.periode && d.nim; }), 'Mahasiswa ini sudah menjadi kandidat untuk jenis & periode tersebut.');
    if (p.id) D.update('Kandidat', p.id, d); else { d.id = CC.id('KDT'); d.oleh = ctx.me.nama; d.dibuat = E.waktu(); D.insert('Kandidat', [d]); }
    CC.log(ctx, 'KANDIDAT_TETAPKAN', d.nim, d.jenis + ' ' + d.periode);
    return { id: p.id || d.id, pesan: d.nama + ' ditetapkan sebagai ' + d.jenis + '.' };
  });
  A('kandidat.hapus', { peran: 'SA,AD', tulis: true }, function (ctx, p) { CC.wajib(D.get('Kandidat', p.id), 'Data tidak ditemukan.'); D.hapus('Kandidat', p.id); CC.log(ctx, 'KANDIDAT_HAPUS', p.id, ''); return { pesan: 'Kandidat dihapus.' }; });

  /* ------------------------------ mahasiswa ------------------------------ */
  A('mhs.daftar', { peran: 'SA,AD' }, function (ctx, p) {
    var q = String(p.q || '').toLowerCase().trim(), fak = String(p.fakultas || ''), hal = Math.max(1, Number(p.hal) || 1);
    var semuaBaris = p.per === 'semua' || p.per === 0 || p.per === '0';
    var PER = semuaBaris ? 0 : ([10, 20, 50, 100].indexOf(Number(p.per)) > -1 ? Number(p.per) : 50);
    var semua = D.all('Mahasiswa').filter(function (m) { return (!fak || m.fakultas === fak) && (!q || (m.nim + ' ' + m.nama + ' ' + m.email).toLowerCase().indexOf(q) > -1); });
    semua.sort(function (a, b) { return String(b.daftar).localeCompare(String(a.daftar)); });
    var potongan = PER ? semua.slice((hal - 1) * PER, hal * PER) : semua;
    return { total: semua.length, hal: PER ? hal : 1, per: PER || semua.length || 50, aktif: semua.filter(function (m) { return m.status === 'Aktif'; }).length,
      baris: potongan.map(function (m) { return { nim: m.nim, nama: m.nama, email: m.email, wa: m.wa, fakultas: m.fakultas, prodi: m.prodi, jenjang: m.jenjang, status: m.status, daftar: m.daftar, status_wa: m.status_wa, opt_out: m.opt_out === 'YA' }; }) };
  });
  A('mhs.simpan', { peran: 'SA,AD', tulis: true }, function (ctx, p) {
    var nim = String(p.nim || '').replace(/\D/g, ''), wa = hp08_(p.wa), d = { nama: CC.rapi(p.nama, 80), email: CC.rapi(p.email, 120).toLowerCase(), wa: wa, fakultas: CC.rapi(p.fakultas, 80), prodi: CC.rapi(p.prodi, 80), jenjang: CC.rapi(p.jenjang, 4) };
    CC.wajib(/^\d{8,16}$/.test(nim), 'NIM harus 8–16 digit angka.', 'nim'); CC.wajib(d.nama.length >= 3, 'Nama wajib diisi.', 'nama');
    CC.wajib(!d.email || emailValid_(d.email), 'Format email tidak valid.', 'email'); CC.wajib(hpValid_(wa), 'Nomor WhatsApp tidak valid.', 'wa');
    CC.wajib(!D.all('Mahasiswa').some(function (m) { return m.wa === wa && m.nim !== nim && m.status === 'Aktif'; }), 'Nomor WhatsApp ini sudah dipakai akun lain.', 'wa');
    var ada = D.get('Mahasiswa', nim);
    if (p.baru) CC.wajib(!ada, 'NIM sudah terdaftar.', 'nim');
    if (ada) { if (p.status === 'Aktif' || p.status === 'Nonaktif') { d.status = p.status; if (p.status === 'Nonaktif') CC.cabutSesi(nim); } D.update('Mahasiswa', nim, d); }
    else { d.nim = nim; d.status = 'Aktif'; d.daftar = E.waktu(); d.status_wa = ''; d.opt_out = ''; D.insert('Mahasiswa', [d]); }
    CC.log(ctx, ada ? 'MAHASISWA_UBAH' : 'MAHASISWA_TAMBAH', nim, d.nama);
    return { pesan: 'Data ' + d.nama + ' tersimpan.' };
  });

  /* ------------------------------ impor & migrasi: pindai dulu, upsert berbasis kunci alami ------------------------------ */
  function kunciTeks(a) { return a.map(function (x) { return String(x == null ? '' : x).toLowerCase().replace(/[^a-z0-9]/g, ''); }).join('|'); }
  function nimLama(v) { var s = String(v == null ? '' : v).replace(/\D/g, ''); return s.length === 13 ? '0' + s : s; }      // nol di depan yang hilang di Excel
  function fakLengkap(v, nim) {
    var s = String(v || '').trim(), l = s.toLowerCase().replace(/[^a-z]/g, ''), ref = CC.referensi();
    var f = ref.filter(function (x) { return x.nama.toLowerCase().replace(/[^a-z]/g, '') === l || x.kode.toLowerCase() === l || ('fakultas' + l) === x.nama.toLowerCase().replace(/[^a-z]/g, ''); })[0];
    if (f) return f.nama;
    return s || CC.fakultasDariNim(nim);
  }
  var IMPOR = {
    mandiri: {
      tabel: 'Prestasi', ubah: ['fakultas', 'prodi', 'penyelenggara', 'kategori_lomba', 'lokasi', 'tgl_mulai', 'judul', 'url_penyelenggara', 'no_sk', 'tgl_sk', 'dosen'],
      siap: function (s, catat) {
        var d = { nama: CC.rapi(s.nama, 80), nim: nimLama(s.nim), kegiatan: CC.rapi(s.kegiatan || s.judul, 300), judul: CC.rapi(s.judul, 300), penyelenggara: CC.rapi(s.penyelenggara, 120),
          kategori_kegiatan: normalKategori_(s.kategori_kegiatan || s.tingkat), capaian: normalCapaian_(s.capaian), tgl_mulai: keTanggal_(s.tgl_mulai), tgl_selesai: keTanggal_(s.tgl_selesai || s.tgl),
          tahun: String(s.tahun || '').replace(/\D/g, '').slice(0, 4), kategori_lomba: CC.rapi(s.kategori_lomba, 60), lokasi: CC.rapi(s.lokasi, 120), dosen: CC.rapi(s.dosen, 80), prodi: CC.rapi(s.prodi, 80),
          no_sk: CC.rapi(s.no_sk, 80), tgl_sk: keTanggal_(s.tgl_sk), url_penyelenggara: CC.rapi(s.url, 300), bentuk: CC.rapi(s.bentuk, 20) };
        d.fakultas = fakLengkap(s.fakultas, d.nim);
        if (!d.nama) return 'Nama kosong'; if (!d.kegiatan) return 'Nama kegiatan kosong';
        if (PILIHAN.kategori_kegiatan.indexOf(d.kategori_kegiatan) < 0) return 'Tingkat/kategori kegiatan tidak dikenal: "' + (s.kategori_kegiatan || s.tingkat || '') + '"';
        if (!d.capaian) return 'Capaian kosong';
        if (!d.tgl_selesai && !d.tahun) return 'Tanggal selesai dan tahun sama-sama kosong';
        if (s.kategori_kegiatan && String(s.kategori_kegiatan).trim() !== d.kategori_kegiatan) catat('Tingkat "' + s.kategori_kegiatan + '" → "' + d.kategori_kegiatan + '"');
        if (s.capaian && String(s.capaian).trim() !== d.capaian) catat('Capaian "' + s.capaian + '" → "' + d.capaian + '"');
        d.tahun = d.tahun || d.tgl_selesai.slice(0, 4); d.tingkat = tingkatDari_(d.kategori_kegiatan);
        d.triwulan = triwulanDari_(d.tgl_selesai) || Number(String(s.triwulan || '').replace(/\D/g, '')) || ({ i: 1, ii: 2, iii: 3, iv: 4 })[String(s.triwulan || '').toLowerCase().replace(/[^iv]/g, '')] || '';
        d.bulan = d.tgl_selesai ? Number(d.tgl_selesai.slice(5, 7)) : (Number(s.bulan) || '');
        d.kunci_impor = kunciTeks([d.nim || d.nama, d.kegiatan, d.capaian, d.tgl_selesai || d.tahun, d.kategori_kegiatan]);
        return d;
      },
      baru: function (d, me, waktu, n) {
        d.id = 'IMP-' + d.tahun.slice(2) + '-' + Number(E.now()).toString(36).toUpperCase().slice(-5) + ('000' + n).slice(-4); d.sumber = 'Impor'; d.jenis_peserta = 'Individu'; d.status = 'Disetujui'; d.publik = '';
        d.setuju_oleh = 'Impor · ' + me.nama; d.setuju_pada = waktu; d.diajukan = waktu; d.diubah = waktu;
        d.poin = (CC.bobot(d.tahun)[d.tingkat] || {})[kelompokCapaian_(d.capaian)] || 0;
        return d;
      }
    },
    dikti: {
      tabel: 'Diktisaintek', ubah: ['fakultas', 'prodi', 'no_st', 'penyelenggara', 'tautan'],
      siap: function (s, catat) {
        var jenis = CC.rapi(s.jenis, 40), cocok = PILIHAN.jenis_dikti.filter(function (j) { return j.toLowerCase().replace(/\s/g, '') === jenis.toLowerCase().replace(/\s/g, ''); })[0];
        var d = { jenis: cocok || jenis, nama: CC.rapi(s.nama, 80), nim: nimLama(s.nim), prodi: CC.rapi(s.prodi, 80), no_st: CC.rapi(s.no_st, 80), penyelenggara: CC.rapi(s.penyelenggara, 120),
          tgl: keTanggal_(s.tgl), tautan: CC.rapi(s.tautan, 300), tahun: String(s.tahun || '').replace(/\D/g, '').slice(0, 4) };
        d.fakultas = fakLengkap(s.fakultas, d.nim);
        if (!d.jenis) return 'Jenis kegiatan kosong'; if (!d.nama) return 'Nama kosong';
        if (!d.tgl && !d.tahun) return 'Tanggal pelaksanaan dan tahun sama-sama kosong';
        if (!cocok) catat('Jenis kegiatan "' + jenis + '" di luar daftar baku');
        d.tahun = d.tahun || d.tgl.slice(0, 4); d.triwulan = triwulanDari_(d.tgl) || Number(String(s.triwulan || '').replace(/\D/g, '')) || '';
        d.kunci_impor = kunciTeks([d.jenis, d.nim || d.nama, d.tgl || d.tahun]);
        return d;
      },
      baru: function (d, me, waktu, n) { d.id = 'DKT-' + Number(E.now()).toString(36).toUpperCase().slice(-5) + ('000' + n).slice(-4); d.dibuat = waktu; d.oleh = 'Impor · ' + me.nama; return d; }
    },
    mahasiswa: {
      tabel: 'Mahasiswa', kunci: 'nim', ubah: ['nama', 'email', 'fakultas', 'prodi', 'jenjang'],
      siap: function (s) {
        var d = { nim: nimLama(s.nim), nama: CC.rapi(s.nama, 80), email: CC.rapi(s.email, 120).toLowerCase(), wa: hp08_(s.wa), prodi: CC.rapi(s.prodi, 80), jenjang: CC.rapi(s.jenjang, 4) };
        d.fakultas = fakLengkap(s.fakultas, d.nim);
        if (!/^\d{8,16}$/.test(d.nim)) return 'NIM tidak valid'; if (!d.nama) return 'Nama kosong';
        if (d.wa && !hpValid_(d.wa)) return 'Nomor WA tidak valid';
        d.kunci_impor = d.nim; return d;
      },
      baru: function (d, me, waktu) { delete d.kunci_impor; d.status = d.wa ? 'Aktif' : 'Menunggu OTP'; d.daftar = waktu; d.status_wa = ''; d.opt_out = ''; return d; }
    },
    referensi: {
      tabel: 'Referensi_Fakultas_Prodi', ubah: ['kode', 'kode_nim', 'jenjang', 'aktif'],
      siap: function (s) {
        var d = { fakultas: CC.rapi(s.fakultas, 80), kode: CC.rapi(s.kode, 12).toUpperCase(), kode_nim: ('0' + String(s.kode_nim || '').replace(/\D/g, '')).slice(-2), prodi: CC.rapi(s.prodi, 80), jenjang: (CC.rapi(s.jenjang, 4) || 'S1').toUpperCase(), aktif: /tidak|non|0/i.test(String(s.aktif || '')) ? 'TIDAK' : 'YA' };
        if (!d.fakultas) return 'Fakultas kosong'; if (!d.prodi) return 'Program studi kosong';
        if (d.kode_nim === '0' || d.kode_nim === '00') d.kode_nim = '';
        d.kunci_impor = kunciTeks([d.fakultas, d.prodi, d.jenjang]); return d;
      },
      baru: function (d, me, waktu, n) { delete d.kunci_impor; d.id = 'REF-' + Number(E.now()).toString(36).toUpperCase().slice(-4) + ('00' + n).slice(-3); return d; }
    }
  };
  /** payload: { target, rows:[{kolomSasaran: nilai}], dryRun, ganti (khusus referensi, batch pertama), mulai (nomor baris pertama) } */
  A('impor.proses', { peran: 'SA,AD,PT', tulis: true }, function (ctx, p) {
    var me = ctx.me, cfg = IMPOR[p.target]; CC.wajib(cfg, 'Jenis impor tidak dikenal.');
    if (p.target !== 'dikti' && !CC.pimpinan(me)) throw CC.galat('FORBIDDEN', 'Impor ini hanya untuk Admin/Superadmin.');
    var rows = (p.rows || []).slice(0, 500), mulai = Number(p.mulai) || 1, waktu = E.waktu(), kol = cfg.kunci || 'kunci_impor', indeks = {};
    var hasil = { baru: 0, ubah: 0, lewati: 0, galat: [], normal: [], total: rows.length };
    if (p.target === 'referensi' && p.ganti && !p.dryRun) D.all(cfg.tabel).forEach(function (r) { D.hapus(cfg.tabel, r.id); });
    else D.all(cfg.tabel).forEach(function (r) {
      var k = p.target === 'referensi' ? kunciTeks([r.fakultas, r.prodi, r.jenjang]) : r[kol]; if (k) indeks[k] = r;
      if (p.target === 'mandiri' && !r.kunci_impor && r.status === 'Disetujui') indeks[kunciTeks([r.nim || r.nama, r.kegiatan, r.capaian, r.tgl_selesai || r.tahun, r.kategori_kegiatan])] = r;   // sudah ada lewat form
    });
    var tambah = [], terlihat = {};
    rows.forEach(function (s, i) {
      var no = mulai + i, d = cfg.siap(s, function (c) { if (hasil.normal.length < 40) hasil.normal.push('Baris ' + no + ': ' + c); });
      if (typeof d === 'string') { if (hasil.galat.length < 60) hasil.galat.push({ baris: no, pesan: d }); hasil.lewati++; return; }
      var k = d.kunci_impor; if (terlihat[k]) { hasil.lewati++; return; } terlihat[k] = 1;
      var ada = indeks[k];
      if (ada) {
        var patch = {}, berubah = false;
        cfg.ubah.forEach(function (f) { if (d[f] !== undefined && d[f] !== '' && String(ada[f] || '') === '') { patch[f] = d[f]; berubah = true; } });   // hanya melengkapi yang kosong: keputusan di app baru tidak ditimpa
        if (berubah) { hasil.ubah++; if (!p.dryRun) D.update(cfg.tabel, ada[cfg.kunci || 'id'], patch); } else hasil.lewati++;
      } else { hasil.baru++; if (!p.dryRun) { var b = cfg.baru(d, me, waktu, tambah.length + mulai); (SKEMA[cfg.tabel]).forEach(function (c) { if (b[c] === undefined) b[c] = ''; }); tambah.push(b); } }
    });
    if (tambah.length) D.insert(cfg.tabel, tambah);
    if (!p.dryRun) CC.log(ctx, 'IMPOR_' + p.target.toUpperCase(), cfg.tabel, { baru: hasil.baru, ubah: hasil.ubah, lewati: hasil.lewati, galat: hasil.galat.length });
    hasil.dryRun = !!p.dryRun;
    return hasil;
  });
  /** Baca spreadsheet lama (hanya baca, berbasis nama header) untuk dipetakan di layar Impor. */
  A('migrasi.baca', { peran: 'SA,AD' }, function (ctx, p) { CC.wajib(p.sumber, 'Tempel ID atau URL spreadsheet lama.'); return E.sumberLama(String(p.sumber)); });

  /* ------------------------------ pusat notifikasi ------------------------------ */
  A('notif.kuras', { publik: true }, function () { return E.kuras(); });
  A('notif.data', { peran: 'SA,AD' }, function () {
    var antre = D.all('Antrean_Notifikasi'), hari = E.hari(), s = { antri: 0, gagal: 0, terkirim: 0 };
    antre.forEach(function (r) { if (r.status === 'Antri') s.antri++; else if (r.status === 'Gagal') s.gagal++; else if (r.status === 'Terkirim' && String(r.dikirim).slice(0, 10) === hari) s.terkirim++; });
    return { matriks: CC.matriks(), saklar: { wa: CC.ya('NOTIF_WA_AKTIF'), email: CC.ya('NOTIF_EMAIL_AKTIF') }, fonnte: { ada: !!E.prop('FONNTE_TOKEN'), samar: E.samar(E.prop('FONNTE_TOKEN')) },
      waAdmin: CC.setelan('WA_NOTIF_ADMIN'),
      stafWa: D.all('Users').filter(function (u) { return u.aktif === 'YA' && hpValid_(u.wa); }).map(function (u) { return { nama: u.nama, peran: PERAN[u.peran] || u.peran, wa: samarTengah_(u.wa, 4, 3) }; }),
      siaran: { batch: CC.setelan('SIARAN_BATCH'), jeda: CC.setelan('SIARAN_JEDA') }, ringkas: s,
      terbaru: antre.slice(-80).reverse().map(function (r) { return { id: r.id, kanal: r.kanal, tujuan: samarTengah_(r.tujuan, 5, 3), nama: r.nama, event: r.event, status: r.status, coba: r.coba, respon: r.respon, dibuat: r.dibuat, dikirim: r.dikirim,
        pesan: r.event === 'OTP' ? '(kode OTP disamarkan)' : String(r.pesan).slice(0, 140) }; }) };
  });
  A('notif.simpan', { peran: 'SA,AD', tulis: true }, function (ctx, p) {
    if (p.saklar) { CC.setSetelan('NOTIF_WA_AKTIF', p.saklar.wa ? 'YA' : 'TIDAK'); CC.setSetelan('NOTIF_EMAIL_AKTIF', p.saklar.email ? 'YA' : 'TIDAK'); }
    if (p.matriks) {
      var m = {}; Object.keys(NOTIF_EVENTS).forEach(function (k) { var x = p.matriks[k]; if (!x || NOTIF_EVENTS[k].kunci) return; m[k] = { wa: !!x.wa, email: !!x.email, subjek: CC.rapi(x.subjek, 120), pesan: String(x.pesan || '').slice(0, 1000) }; });
      CC.setSetelan('NOTIF_MATRIKS', JSON.stringify(m));
    }
    if (p.waAdmin !== undefined) {
      var daftarWa = [], lihatWa = {};
      String(p.waAdmin || '').split(/[,;\n]+/).forEach(function (x) {
        var t = String(x || '').trim(); if (!t) return;
        var hp = hp08_(t); CC.wajib(hpValid_(hp), 'Nomor WA admin tidak valid: ' + t, 'waAdmin');
        if (!lihatWa[hp]) { lihatWa[hp] = 1; daftarWa.push(hp); }
      });
      CC.setSetelan('WA_NOTIF_ADMIN', daftarWa.join(', '));
    }
    if (p.siaran) { CC.setSetelan('SIARAN_BATCH', String(Math.min(50, Math.max(5, Number(p.siaran.batch) || 20)))); CC.setSetelan('SIARAN_JEDA', String(Math.min(30, Math.max(2, Number(p.siaran.jeda) || 5)))); }
    CC.log(ctx, 'NOTIF_SETELAN', '', ''); return { pesan: 'Pengaturan notifikasi tersimpan.' };
  });
  A('notif.ulang', { peran: 'SA,AD', tulis: true }, function (ctx, p) {
    var n = 0; D.all('Antrean_Notifikasi').forEach(function (r) { if (r.status === 'Gagal' && (!p.id || r.id === p.id)) { D.update('Antrean_Notifikasi', r.id, { status: 'Antri', coba: 0 }); n++; } });
    if (n) E.tambahNq(n); return { pesan: n + ' pesan dikembalikan ke antrean.' };
  });
  A('notif.siaran', { peran: 'SA,AD', tulis: true }, function (ctx, p) {
    var pesan = String(p.pesan || '').trim(), fak = p.fakultas || [];
    CC.wajib(pesan.length >= 10 && pesan.length <= 1000, 'Isi pesan 10–1000 huruf.', 'pesan');
    var sasaran = D.all('Mahasiswa').filter(function (m) { return m.status === 'Aktif' && m.opt_out !== 'YA' && m.status_wa !== 'Tidak Terdaftar' && hpValid_(m.wa) && (!fak.length || fak.indexOf(m.fakultas) > -1); });
    if (p.hitung) return { jumlah: sasaran.length };
    CC.wajib(sasaran.length, 'Tidak ada mahasiswa aktif yang cocok dengan sasaran.');
    var ref = CC.id('SIA'), n = 0;
    sasaran.forEach(function (m) { n += CC.notif('SIARAN', { nama: m.nama, hp: m.wa }, { pesan: pesan.replace(/\{nama\}/g, m.nama) + '\n\nBalas BERHENTI untuk tidak menerima info ini.' }, ref); });
    CC.log(ctx, 'SIARAN_WA', ref, { jumlah: n, fakultas: fak });
    return { jumlah: n, pesan: n + ' pesan masuk antrean dan dikirim bertahap.' };
  });
  A('notif.tes', { peran: 'SA,AD' }, function (ctx, p) { CC.wajib(hpValid_(p.hp), 'Nomor tujuan tidak valid.', 'hp'); return E.tesWa(hp62_(p.hp), 'Tes koneksi WhatsApp dari ' + APP.NAMA + ' berhasil ✅'); });

  /* ------------------------------ log aktivitas ------------------------------ */
  A('log.daftar', { peran: 'SA,AD' }, function (ctx) {
    var baris = E.buntutBaca('Log_Aktivitas', 400).reverse();
    if (ctx.me.peran !== 'SA') baris = baris.filter(function (r) { return !/^(LOGIN|SESI|RAHASIA|PENGGUNA|DARURAT|SETELAN|CACHE)/.test(r.aksi); });   // Admin: terbatas pada aktivitas data
    return { baris: baris };
  });

  /* ------------------------------ ekspor ke Google Sheets (dibuat di Drive pemilik aplikasi, dibagikan ke email staf) ------------------------------ */
  A('ekspor.sheets', { peran: 'SA,AD,PT' }, function (ctx, p) {
    var lembar = (p.lembar || []).slice(0, 12); CC.wajib(lembar.length, 'Tidak ada data untuk diekspor.');
    var h = E.sheets(CC.rapi(p.judul, 120) || 'Rekap Prestasi', lembar, ctx.me.darurat ? '' : ctx.me.id);
    CC.log(ctx, 'EKSPOR_SHEETS', p.judul, lembar.length + ' lembar');
    return h;
  });
}
