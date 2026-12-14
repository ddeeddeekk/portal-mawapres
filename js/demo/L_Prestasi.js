/**
 * L_Prestasi.gs — Lomba Mandiri: pengajuan (draf/kirim), alur verifikasi dua tahap, berkas bukti, baca rekening oleh AI,
 * serta "unit rekap" (satu baris per mahasiswa berprestasi) yang menjadi sumber dashboard, rekap, dan halaman publik.
 */
function modulPrestasi_(CC) {
  var E = CC.env, D = E.db, A = CC.aksi;
  var KOLOM_BERKAS = ['f_rekening', 'f_sertifikat', 'f_foto', 'f_undangan', 'f_st', 'f_sk'];
  var KOLOM_FORM = ['jenis_peserta', 'no_reg', 'nama', 'nim', 'prodi', 'jenjang', 'fakultas', 'nik', 'wa', 'dosen', 'nidn', 'kategori_kegiatan', 'bentuk', 'kategori_lomba',
    'sumber_dana', 'jml_negara', 'jml_pt', 'judul', 'kegiatan', 'penyelenggara', 'cabang', 'lokasi', 'tahun', 'jml_peserta', 'capaian', 'tgl_mulai', 'tgl_selesai',
    'f_rekening', 'rek_no', 'rek_nama', 'rek_bank', 'f_sertifikat', 'tgl_sertifikat', 'url_penyelenggara', 'url_medsos', 'f_foto', 'f_undangan', 'jenis_st', 'f_st',
    'jenis_sk', 'f_sk', 'no_sk', 'tgl_sk'];
  var MAKS_BERKAS = 2 * 1024 * 1024;

  /* ------------------------------ unit rekap ------------------------------ */
  var KOLOM_UNIT = ['id', 'nama', 'nim', 'fakultas', 'prodi', 'tingkat', 'kelompok', 'capaian', 'triwulan', 'bulan', 'tgl', 'kegiatan', 'penyelenggara', 'kategori', 'poin', 'peran', 'publik', 'jenis'];
  var KOLOM_DIKTI = ['id', 'jenis', 'nama', 'nim', 'fakultas', 'prodi', 'no_st', 'penyelenggara', 'tgl', 'tautan', 'triwulan'];
  function petaKodeFak() { var k = {}; CC.referensi().forEach(function (f) { k[f.nama] = f.kode; k[f.kode] = f.kode; }); return k; }
  function tahunBaris(r) { return String(r.tgl_selesai || '').slice(0, 4) || String(r.tahun || ''); }

  CC.unit = function (tahun) {
    tahun = String(tahun);
    var perMhs = CC.setelan('HITUNG_REKAP') !== 'prestasi', kf = petaKodeFak(), bobot = CC.bobot(tahun), anggota = {}, mandiri = [], dikti = [];
    if (perMhs) D.all('Prestasi_Anggota').forEach(function (a) { (anggota[a.prestasi_id] = anggota[a.prestasi_id] || []).push(a); });
    D.all('Prestasi').forEach(function (r) {
      if (r.status !== 'Disetujui' || tahunBaris(r) !== tahun) return;
      var ting = TINGKAT.indexOf(r.tingkat) > -1 ? r.tingkat : tingkatDari_(r.kategori_kegiatan), kel = kelompokCapaian_(r.capaian);
      var tw = triwulanDari_(r.tgl_selesai) || Number(r.triwulan) || 0, bln = Number(String(r.tgl_selesai || '').slice(5, 7)) || Number(r.bulan) || 0;
      var poin = (bobot[ting] && bobot[ting][kel]) || 0;
      function baris(o, peran) {
        mandiri.push([r.id, o.nama || '', o.nim || '', kf[o.fakultas] || o.fakultas || '-', o.prodi || '', ting, kel, r.capaian, tw, bln, r.tgl_selesai || '', r.kegiatan || r.judul || '',
          r.penyelenggara || '', r.kategori_lomba || '', poin, peran, r.publik === 'YA' ? 'YA' : '', r.jenis_peserta || 'Individu']);
      }
      baris(r, 'K'); (anggota[r.id] || []).forEach(function (a) { baris(a, 'A'); });
    });
    D.all('Diktisaintek').forEach(function (r) {
      if ((String(r.tgl || '').slice(0, 4) || String(r.tahun)) !== tahun) return;
      dikti.push([r.id, r.jenis, r.nama, r.nim, kf[r.fakultas] || r.fakultas || '-', r.prodi || '', r.no_st || '', r.penyelenggara || '', r.tgl || '', r.tautan || '', triwulanDari_(r.tgl) || Number(r.triwulan) || 0]);
    });
    return { tahun: tahun, kolom: KOLOM_UNIT, mandiri: mandiri, kolomDikti: KOLOM_DIKTI, dikti: dikti };
  };
  CC.tahunData = function () {
    var t = {};
    D.all('Prestasi').forEach(function (r) { if (r.status === 'Disetujui' && tahunBaris(r)) t[tahunBaris(r)] = 1; });
    D.all('Diktisaintek').forEach(function (r) { var y = String(r.tgl || '').slice(0, 4) || String(r.tahun || ''); if (y) t[y] = 1; });
    t[E.hari().slice(0, 4)] = 1;
    return Object.keys(t).sort().reverse();
  };
  CC.galeri = function () {
    var kf = petaKodeFak();
    return D.all('Prestasi').filter(function (r) { return r.status === 'Disetujui' && r.publik === 'YA'; })
      .sort(function (a, b) { return String(b.tgl_selesai).localeCompare(String(a.tgl_selesai)); }).slice(0, 300)
      .map(function (r) {
        return { id: r.id, judul: r.kegiatan || r.judul, capaian: r.capaian, kelompok: kelompokCapaian_(r.capaian), tingkat: TINGKAT.indexOf(r.tingkat) > -1 ? r.tingkat : tingkatDari_(r.kategori_kegiatan),
          nama: r.nama + (r.jenis_peserta === 'Kelompok' ? ' & Tim' : ''), fakultas: r.fakultas, kode: kf[r.fakultas] || '', prodi: r.prodi, tgl: r.tgl_selesai, kategori: r.kategori_lomba, penyelenggara: r.penyelenggara };
      });
  };
  A('rekap.unit', { peran: 'SA,AD,PT' }, function (ctx, p) {
    var tahun = String(p.tahun || E.hari().slice(0, 4)), u = CC.unit(tahun);
    u.bobot = CC.bobot(tahun); u.parameter = CC.parameter(tahun); u.hitung = CC.setelan('HITUNG_REKAP'); u.tahunAda = CC.tahunData(); u.dibuat = E.waktu();
    return u;
  });

  /* ------------------------------ hak akses per pengajuan ------------------------------ */
  function anggotaDari(id) { return D.all('Prestasi_Anggota').filter(function (a) { return a.prestasi_id === id; }); }
  function terlibat(me, r) { return r.nim === me.id || anggotaDari(r.id).some(function (a) { return a.nim === me.id; }); }
  function bolehLihat(me, r) { return CC.staf(me) || terlibat(me, r); }
  function bolehUbah(me, r) {
    if (me.peran === 'MH') return r.nim === me.id && r.sumber !== 'Impor' && (r.status === 'Draf' || r.status === 'Perlu Perbaikan');
    return r.status !== 'Disetujui' || CC.pimpinan(me);
  }
  function ambil(id) { var r = D.get('Prestasi', String(id || '')); if (!r) throw CC.galat('NOT_FOUND', 'Pengajuan tidak ditemukan.'); return r; }
  function lengkap(r) { return !!(r.f_sertifikat && r.f_st && r.f_sk && r.no_sk); }

  /* ------------------------------ validasi form ------------------------------ */
  function urlOk(u) { return /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(String(u || '')); }
  function validasi(d, anggota, olehStaf) {
    var g = {}, w = function (k, syarat, pesan) { if (!syarat && !g[k]) g[k] = pesan; };
    w('nama', d.nama && d.nama.length >= 3, 'Nama wajib diisi.');
    w('nim', /^\d{8,16}$/.test(d.nim || ''), 'NIM harus berupa 8–16 digit angka.');
    w('fakultas', d.fakultas, 'Pilih fakultas.'); w('prodi', d.prodi, 'Pilih program studi.');
    w('kategori_kegiatan', PILIHAN.kategori_kegiatan.indexOf(d.kategori_kegiatan) > -1, 'Pilih kategori kegiatan.');
    w('kegiatan', d.kegiatan, 'Nama kegiatan wajib diisi.');
    w('capaian', d.capaian, 'Pilih capaian prestasi.');
    w('tgl_selesai', tglValid_(d.tgl_selesai), 'Tanggal selesai wajib diisi.');
    if (d.tgl_mulai) w('tgl_mulai', tglValid_(d.tgl_mulai), 'Tanggal mulai tidak valid.');
    if (tglValid_(d.tgl_mulai) && tglValid_(d.tgl_selesai)) w('tgl_selesai', d.tgl_selesai >= d.tgl_mulai, 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
    if (d.tahun && tglValid_(d.tgl_selesai)) w('tahun', String(d.tahun) === d.tgl_selesai.slice(0, 4) || String(d.tahun) === String(d.tgl_mulai || '').slice(0, 4), 'Tahun kegiatan harus sesuai tanggal pelaksanaan.');
    if (d.nik) w('nik', /^\d{16}$/.test(d.nik), 'NIK harus 16 digit.');
    if (d.wa) w('wa', hpValid_(d.wa), 'Nomor HP/WA tidak valid.');
    if (d.no_reg) w('no_reg', /^\d{3}$/.test(d.no_reg), 'Nomor registrasi harus tepat 3 angka.');
    ['url_penyelenggara', 'url_medsos'].forEach(function (k) { if (d[k]) w(k, urlOk(d[k]), 'Tulis alamat lengkap diawali https://'); });
    ['tgl_sertifikat', 'tgl_sk'].forEach(function (k) { if (d[k]) w(k, tglValid_(d[k]), 'Tanggal tidak valid.'); });
    if (d.jenis_peserta === 'Kelompok') {
      w('anggota', anggota.length > 0, 'Tambahkan minimal satu anggota kelompok.');
      anggota.forEach(function (a, i) {
        var no = 'Anggota ' + (i + 1) + ': ';
        w('anggota', a.nama, no + 'nama wajib diisi.'); w('anggota', /^\d{8,16}$/.test(a.nim || ''), no + 'NIM harus 8–16 digit angka.');
        w('anggota', a.fakultas && a.prodi, no + 'pilih fakultas dan program studi.');
        if (!olehStaf) { w('anggota', /^\d{16}$/.test(a.nik || ''), no + 'NIK harus 16 digit.'); w('anggota', hpValid_(a.wa), no + 'No. HP/WA tidak valid.'); }
        else { if (a.nik) w('anggota', /^\d{16}$/.test(a.nik), no + 'NIK harus 16 digit.'); }
        w('anggota', a.nim !== d.nim, no + 'NIM sama dengan ketua.');
      });
    }
    if (!olehStaf) {                                                     // pengajuan mahasiswa: isian lengkap sesuai PRD 5.2
      w('jenis_peserta', PILIHAN.jenis_peserta.indexOf(d.jenis_peserta) > -1, 'Pilih jenis kepesertaan.');
      w('no_reg', d.no_reg, 'Nomor registrasi keberangkatan wajib diisi (3 angka).');
      w('nik', d.nik, 'NIK wajib diisi (16 digit).'); w('wa', d.wa, 'No. HP/WA wajib diisi.');
      w('dosen', d.dosen, 'Nama dosen pembimbing wajib diisi.');
      w('bentuk', PILIHAN.bentuk.indexOf(d.bentuk) > -1, 'Pilih bentuk lomba.');
      w('kategori_lomba', d.kategori_lomba, 'Pilih kategori lomba.');
      w('sumber_dana', PILIHAN.sumber_dana.indexOf(d.sumber_dana) > -1, 'Pilih sumber dana.');
      if (d.kategori_kegiatan === 'Internasional') w('jml_negara', d.jml_negara, 'Pilih jumlah negara peserta.');
      w('jml_pt', d.jml_pt, 'Pilih jumlah perguruan tinggi peserta.');
      w('judul', d.judul, 'Judul/tema perlombaan wajib diisi.'); w('penyelenggara', d.penyelenggara, 'Nama penyelenggara wajib diisi.');
      w('lokasi', d.lokasi, 'Lokasi lomba wajib diisi.'); w('tahun', /^\d{4}$/.test(d.tahun || ''), 'Tahun kegiatan wajib diisi.');
      w('jml_peserta', angka_(d.jml_peserta) > 0, 'Jumlah peserta wajib diisi.'); w('tgl_mulai', d.tgl_mulai, 'Tanggal mulai wajib diisi.');
      w('f_rekening', d.f_rekening, 'Unggah buku rekening.'); w('rek_no', /^[\d\s.-]{5,30}$/.test(d.rek_no || ''), 'Nomor rekening wajib diisi.');
      w('rek_nama', d.rek_nama, 'Nama di buku rekening wajib diisi.'); w('rek_bank', d.rek_bank, 'Nama bank wajib diisi.');
      w('f_sertifikat', d.f_sertifikat, 'Unggah sertifikat/medali/piala (PDF).'); w('tgl_sertifikat', d.tgl_sertifikat, 'Tanggal sertifikat wajib diisi.');
      w('url_penyelenggara', d.url_penyelenggara, 'URL laman penyelenggara wajib diisi.');
      w('jenis_st', PILIHAN.jenis_st.indexOf(d.jenis_st) > -1, 'Pilih jenis surat tugas.'); w('f_st', d.f_st, 'Unggah surat tugas Dekan/Rektor (PDF).');
    }
    if (d.f_sk || d.no_sk) w('jenis_sk', PILIHAN.jenis_sk.indexOf(d.jenis_sk) > -1, 'Pilih jenis surat keputusan.');
    var kunci = Object.keys(g);
    if (kunci.length) { var e = CC.galat('VALIDATION', kunci.length === 1 ? g[kunci[0]] : 'Masih ada ' + kunci.length + ' isian yang perlu diperbaiki.', g); throw e; }
  }
  function bersih(p, olehStaf, me) {
    var d = {};
    KOLOM_FORM.forEach(function (k) { if (p[k] !== undefined) d[k] = CC.rapi(p[k], /^(judul|kegiatan|penyelenggara|url_)/.test(k) ? 300 : 120); });
    ['nim', 'nik', 'no_reg'].forEach(function (k) { if (d[k] !== undefined) d[k] = d[k].replace(/\D/g, ''); });
    if (d.wa) d.wa = hp08_(d.wa);
    ['tgl_mulai', 'tgl_selesai', 'tgl_sertifikat', 'tgl_sk'].forEach(function (k) { if (d[k]) d[k] = keTanggal_(d[k]) || d[k]; });
    KOLOM_BERKAS.forEach(function (k) { if (d[k] && !/^[\w-]{8,80}$/.test(d[k])) d[k] = ''; });
    if (!olehStaf) d.nim = me.id;                                                    // mahasiswa hanya boleh mengajukan atas namanya sendiri
    return d;
  }
  function turunan(d) {
    var t = {};
    if (d.kategori_kegiatan) t.tingkat = tingkatDari_(d.kategori_kegiatan);
    if (tglValid_(d.tgl_selesai)) { t.triwulan = triwulanDari_(d.tgl_selesai); t.bulan = Number(d.tgl_selesai.slice(5, 7)); if (!d.tahun) t.tahun = d.tgl_selesai.slice(0, 4); }
    if (t.tingkat && d.capaian) t.poin = CC.bobot(d.tahun || t.tahun || E.hari().slice(0, 4))[t.tingkat][kelompokCapaian_(d.capaian)] || 0;
    return t;
  }
  function idBaru() { var yy = E.hari().slice(2, 4), k = 'SEQ_PRS_' + yy, n = Number(E.prop(k, 0)) + 1; E.setProp(k, String(n)); return 'PRS-' + yy + '-' + ('0000' + n).slice(-5); }

  /* ------------------------------ simpan draf / kirim ------------------------------ */
  A('prestasi.simpan', { peran: 'SA,AD,PT,MH', tulis: true }, function (ctx, p) {
    var me = ctx.me, olehStaf = CC.staf(me), waktu = E.waktu(), d = bersih(p.data || {}, olehStaf, me), lama = p.id ? ambil(p.id) : null;
    if (lama && !bolehUbah(me, lama)) throw CC.galat('FORBIDDEN', 'Pengajuan berstatus "' + lama.status + '" tidak dapat diubah.');
    var anggota = d.jenis_peserta === 'Kelompok' || (lama && lama.jenis_peserta === 'Kelompok' && d.jenis_peserta === undefined) ? (p.anggota || []).slice(0, 30).map(function (a) {
      return { peran: a.peran === 'Anggota Tidak Berangkat' ? 'Anggota Tidak Berangkat' : 'Anggota Berangkat', nama: CC.rapi(a.nama, 80), nim: String(a.nim || '').replace(/\D/g, ''), prodi: CC.rapi(a.prodi, 80),
        fakultas: CC.rapi(a.fakultas, 80), nik: String(a.nik || '').replace(/\D/g, ''), wa: hp08_(a.wa) };
    }) : [];
    var gabung = {}; if (lama) KOLOM_FORM.forEach(function (k) { gabung[k] = lama[k]; });
    Object.keys(d).forEach(function (k) { gabung[k] = d[k]; });
    if (p.kirim) {
      validasi(gabung, anggota, olehStaf);
      if (!olehStaf) CC.wajib(p.pernyataan === true, 'Anda harus menyetujui pernyataan kebenaran data sebelum mengirim pengajuan.', 'pernyataan');
    }
    var t = turunan(gabung); Object.keys(t).forEach(function (k) { d[k] = t[k]; });
    d.diubah = waktu;
    if (p.kirim) { d.status = olehStaf ? 'Terverifikasi Petugas' : 'Menunggu Verifikasi'; d.diajukan = waktu; d.catatan = ''; if (olehStaf) { d.verif_oleh = me.nama; d.verif_pada = waktu; } else d.pernyataan = waktu; }
    var id;
    if (lama) { id = lama.id; D.update('Prestasi', id, d); }
    else {
      id = idBaru(); d.id = id; d.sumber = olehStaf ? 'Staf' : 'Mahasiswa'; d.status = d.status || 'Draf'; d.publik = '';
      SKEMA.Prestasi.forEach(function (k) { if (d[k] === undefined) d[k] = ''; });
      D.insert('Prestasi', [d]);
    }
    if (p.anggota !== undefined || d.jenis_peserta === 'Individu') {                // ganti daftar anggota hanya bila berubah
      var skr = anggotaDari(id), kunci = function (a) { return [a.peran, a.nama, a.nim, a.prodi, a.fakultas, a.nik, a.wa].join('|'); };
      if (skr.map(kunci).join('#') !== anggota.map(kunci).join('#')) {
        skr.forEach(function (a) { D.hapus('Prestasi_Anggota', a.id); });
        if (anggota.length) D.insert('Prestasi_Anggota', anggota.map(function (a, i) { a.id = id + '-A' + (i + 1) + '-' + E.uuid().slice(0, 4); a.prestasi_id = id; return a; }));
      }
    }
    if (!olehStaf) {                                                                 // lengkapi profil dari form pertama
      var m = D.get('Mahasiswa', me.id);
      if (m && gabung.prodi && (m.prodi !== gabung.prodi || m.fakultas !== gabung.fakultas)) D.update('Mahasiswa', me.id, { prodi: gabung.prodi, fakultas: gabung.fakultas, jenjang: gabung.jenjang || '' });
    }
    if (p.kirim) {
      CC.log(ctx, lama ? 'PRESTASI_KIRIM_ULANG' : 'PRESTASI_KIRIM', id, gabung.kegiatan);
      if (!olehStaf) {
        var mh = D.get('Mahasiswa', me.id) || {}, judul = gabung.kegiatan || gabung.judul;
        CC.notif('PENGAJUAN_MASUK', { nama: mh.nama || gabung.nama, hp: mh.wa || gabung.wa, email: mh.email }, { judul: judul }, id);
        // Notifikasi WA (dan email jika aktif) ke admin/staf bahwa ada berkas baru yang perlu diverifikasi
        var appUrl = CC.setelan('APP_URL'), linkVerif = appUrl ? appUrl + '/#/s/detail/' + id : '(alamat aplikasi)';
        var varsVerif = { judul: judul, mahasiswa: mh.nama || gabung.nama, nim: gabung.nim || me.id, capaian: gabung.capaian || '-', tingkat: t.tingkat || gabung.tingkat || '-', link: linkVerif };
        var sudahHp = {};
        D.all('Users').forEach(function (u) {
          if (u.aktif !== 'YA') return;
          var hp = hpValid_(u.wa) ? hp08_(u.wa) : '';
          if (hp) sudahHp[hp] = 1;
          CC.notif('PENGAJUAN_VERIF', { nama: u.nama || 'Admin', hp: hp, email: u.email }, varsVerif, id);
        });
        String(CC.setelan('WA_NOTIF_ADMIN') || '').split(/[,;\n]+/).forEach(function (raw) {
          var hp = hp08_(raw);
          if (hpValid_(hp) && !sudahHp[hp]) { sudahHp[hp] = 1; CC.notif('PENGAJUAN_VERIF', { nama: 'Admin', hp: hp }, varsVerif, id); }
        });
      }
    }
    return { id: id, status: d.status || (lama && lama.status), pesan: p.kirim ? 'Pengajuan terkirim. Pantau statusnya di menu Prestasi.' : 'Draf tersimpan.' };
  });

  /* ------------------------------ daftar & detail ------------------------------ */
  function ringkas(r, me) {
    return { id: r.id, nama: r.nama, nim: r.nim, fakultas: r.fakultas, prodi: r.prodi, kegiatan: r.kegiatan || r.judul || '(belum diberi nama)', capaian: r.capaian, tingkat: r.tingkat || '',
      kategori: r.kategori_kegiatan, tgl: r.tgl_selesai, status: r.status, catatan: r.catatan || '', diajukan: r.diajukan, diubah: r.diubah, jenis: r.jenis_peserta, publik: r.publik === 'YA',
      lengkap: lengkap(r), sumber: r.sumber, poin: angka_(r.poin), tahun: tahunBaris(r), milikku: me.peran === 'MH' ? r.nim === me.id : undefined };
  }
  A('prestasi.daftar', { peran: 'SA,AD,PT,MH' }, function (ctx, p) {
    var me = ctx.me, semua = D.all('Prestasi'), baris;
    if (me.peran === 'MH') {
      var ikut = {}; D.all('Prestasi_Anggota').forEach(function (a) { if (a.nim === me.id) ikut[a.prestasi_id] = 1; });
      baris = semua.filter(function (r) { return r.nim === me.id || ikut[r.id]; });
      var bobotCache = {}, poin = 0, setuju = 0, tunggu = 0;
      baris.forEach(function (r) {
        if (r.status === 'Disetujui') { setuju++; var th = tahunBaris(r), b = bobotCache[th] = bobotCache[th] || CC.bobot(th); poin += (b[r.tingkat || tingkatDari_(r.kategori_kegiatan)] || {})[kelompokCapaian_(r.capaian)] || 0; }
        else if (r.status === 'Menunggu Verifikasi' || r.status === 'Terverifikasi Petugas') tunggu++;
      });
      return { baris: baris.map(function (r) { return ringkas(r, me); }).sort(function (a, b) { return String(b.diubah).localeCompare(String(a.diubah)); }),
        ringkas: { total: baris.length, menunggu: tunggu, disetujui: setuju, poin: Math.round(poin * 100) / 100 } };
    }
    var lingkup = p.lingkup || 'antre';
    baris = semua.filter(function (r) {
      if (lingkup === 'antre') return r.status === 'Menunggu Verifikasi' || r.status === 'Terverifikasi Petugas' || r.status === 'Perlu Perbaikan';
      if (lingkup === 'semua') return r.status !== 'Draf' || r.sumber === 'Staf';
      return tahunBaris(r) === String(lingkup) && (r.status !== 'Draf' || r.sumber === 'Staf');
    });
    return { baris: baris.map(function (r) { return ringkas(r, me); }).sort(function (a, b) { return String(b.diajukan || b.diubah).localeCompare(String(a.diajukan || a.diubah)); }), tahunAda: CC.tahunData() };
  });

  A('prestasi.detail', { peran: 'SA,AD,PT,MH' }, function (ctx, p) {
    var me = ctx.me, r = ambil(p.id);
    if (!bolehLihat(me, r)) throw CC.galat('FORBIDDEN', 'Anda tidak berhak melihat pengajuan ini.');
    var penuh = CC.staf(me) || r.nim === me.id, o = {};
    SKEMA.Prestasi.forEach(function (k) { o[k] = r[k]; });
    delete o.kunci_impor;
    if (!penuh) { o.nik = samarTengah_(o.nik, 4, 2); o.rek_no = samarTengah_(o.rek_no, 2, 3); o.wa = samarTengah_(o.wa, 4, 3); o.f_rekening = ''; }
    var angg = anggotaDari(r.id).map(function (a) {
      var mine = a.nim === me.id;
      return { peran: a.peran, nama: a.nama, nim: a.nim, prodi: a.prodi, fakultas: a.fakultas, nik: penuh || mine ? a.nik : samarTengah_(a.nik, 4, 2), wa: penuh || mine ? a.wa : samarTengah_(a.wa, 4, 3) };
    });
    return { data: o, anggota: angg, lengkap: lengkap(r),
      hak: { ubah: bolehUbah(me, r), verif: CC.staf(me) && (r.status === 'Menunggu Verifikasi' || r.status === 'Terverifikasi Petugas'), setuju: CC.pimpinan(me) && (r.status === 'Menunggu Verifikasi' || r.status === 'Terverifikasi Petugas'),
        batal: CC.pimpinan(me) && r.status === 'Disetujui', publik: CC.pimpinan(me) && r.status === 'Disetujui', hapus: (me.peran === 'MH' && r.nim === me.id && r.status === 'Draf') || (CC.pimpinan(me) && r.status !== 'Disetujui') } };
  });

  /* ------------------------------ verifikasi dua tahap ------------------------------ */
  A('prestasi.verifikasi', { peran: 'SA,AD,PT', tulis: true }, function (ctx, p) {
    var me = ctx.me, aksi = p.aksi, catatan = CC.rapi(p.catatan, 500), waktu = E.waktu(), ids = (p.ids || [p.id]).slice(0, 100), hasil = [];
    CC.wajib(['lolos', 'perbaikan', 'setuju', 'tolak', 'batal'].indexOf(aksi) > -1, 'Tindakan tidak dikenal.');
    if (aksi === 'setuju' || aksi === 'tolak' || aksi === 'batal') { if (!CC.pimpinan(me)) throw CC.galat('FORBIDDEN', 'Persetujuan akhir hanya untuk Admin/Superadmin.'); }
    CC.wajib(!(aksi === 'perbaikan' || aksi === 'tolak') || catatan.length >= 5, 'Tulis catatan untuk mahasiswa (minimal 5 huruf).', 'catatan');
    ids.forEach(function (id) {
      var r = ambil(id), s = r.status, patch = { diubah: waktu };
      var antre = s === 'Menunggu Verifikasi' || s === 'Terverifikasi Petugas';
      if (aksi === 'lolos') { if (s !== 'Menunggu Verifikasi') return; patch.status = 'Terverifikasi Petugas'; patch.verif_oleh = me.nama; patch.verif_pada = waktu; patch.catatan = catatan; }
      else if (aksi === 'perbaikan') { if (!antre) return; patch.status = 'Perlu Perbaikan'; patch.catatan = catatan; patch.verif_oleh = me.nama; patch.verif_pada = waktu; patch.ingat_pada = E.hari(); }
      else if (aksi === 'tolak') { if (!antre) return; patch.status = 'Ditolak'; patch.catatan = catatan; patch.setuju_oleh = me.nama; patch.setuju_pada = waktu; }
      else if (aksi === 'setuju') {
        if (!antre) return;
        var t = turunan(r); patch.status = 'Disetujui'; patch.setuju_oleh = me.nama; patch.setuju_pada = waktu; patch.catatan = catatan; patch.poin = t.poin || 0; if (t.tingkat) patch.tingkat = t.tingkat;
        if (!r.verif_oleh) { patch.verif_oleh = me.nama; patch.verif_pada = waktu; }
        if (p.publik !== undefined) patch.publik = p.publik ? 'YA' : '';
      } else if (aksi === 'batal') { if (s !== 'Disetujui') return; patch.status = 'Terverifikasi Petugas'; patch.publik = ''; patch.catatan = catatan; }
      D.update('Prestasi', id, patch);
      CC.log(ctx, 'VERIFIKASI_' + aksi.toUpperCase(), id, { dari: s, ke: patch.status, catatan: catatan });
      if (r.sumber !== 'Impor') {
        var m = D.get('Mahasiswa', r.nim) || {};
        CC.notif('STATUS_BERUBAH', { nama: m.nama || r.nama, hp: m.wa || r.wa, email: m.email }, { judul: r.kegiatan || r.judul, status: patch.status, catatan: catatan ? '\nCatatan: ' + catatan : '' }, id);
      }
      hasil.push({ id: id, status: patch.status });
    });
    CC.wajib(hasil.length, 'Status pengajuan sudah berubah. Muat ulang daftar.');
    return { hasil: hasil, pesan: hasil.length + ' pengajuan → ' + hasil[0].status + '.' };
  });

  A('prestasi.publik', { peran: 'SA,AD', tulis: true }, function (ctx, p) {
    var r = ambil(p.id); CC.wajib(r.status === 'Disetujui', 'Hanya prestasi yang sudah disetujui yang dapat dipublikasikan.');
    D.update('Prestasi', r.id, { publik: p.publik ? 'YA' : '' }); CC.log(ctx, p.publik ? 'PUBLIKASI' : 'PUBLIKASI_BATAL', r.id, r.kegiatan);
    return { pesan: p.publik ? 'Prestasi tampil di galeri publik.' : 'Prestasi disembunyikan dari galeri publik.' };
  });

  A('prestasi.hapus', { peran: 'SA,AD,MH', tulis: true }, function (ctx, p) {
    var me = ctx.me, r = ambil(p.id);
    var boleh = me.peran === 'MH' ? (r.nim === me.id && r.status === 'Draf') : r.status !== 'Disetujui';
    if (!boleh) throw CC.galat('FORBIDDEN', 'Pengajuan ini tidak dapat dihapus.');
    anggotaDari(r.id).forEach(function (a) { D.hapus('Prestasi_Anggota', a.id); });
    D.hapus('Prestasi', r.id); CC.log(ctx, 'PRESTASI_HAPUS', r.id, r.kegiatan);
    return { pesan: 'Pengajuan dihapus.' };
  });

  /* ------------------------------ berkas bukti (Drive) — tanpa lock, tanpa menyentuh Sheets ------------------------------ */
  A('berkas.unggah', { peran: 'SA,AD,PT,MH' }, function (ctx, p) {
    var r = ambil(p.prestasiId), jenis = String(p.jenis || '');
    if (!bolehUbah(ctx.me, r)) throw CC.galat('FORBIDDEN', 'Pengajuan ini tidak dapat diubah.');
    CC.wajib(KOLOM_BERKAS.indexOf('f_' + jenis) > -1, 'Jenis berkas tidak dikenal.');
    var mime = String(p.mime || ''), b64 = String(p.b64 || ''), ukuran = Math.floor(b64.length * 0.75);
    var bolehGambar = jenis === 'rekening';
    CC.wajib(mime === 'application/pdf' || (bolehGambar && /^image\/(jpeg|png)$/.test(mime)), bolehGambar ? 'Buku rekening harus PDF, JPG, atau PNG.' : 'Berkas harus berformat PDF.');
    CC.wajib(ukuran > 0 && ukuran <= MAKS_BERKAS, 'Ukuran berkas maksimal 2 MB.');
    var nama = jenis + '_' + r.id + '_' + CC.rapi(p.nama, 60).replace(/[^\w.\- ]/g, '');
    var out = E.berkas.simpan({ folder: [String(p.tahun || r.tahun || E.hari().slice(0, 4)).replace(/\D/g, '').slice(0, 4) || 'Lainnya', r.id], nama: nama, mime: mime, b64: b64 });
    if (jenis === 'rekening' && p.baca) {                              // AI membaca buku rekening (failover antarpenyedia); gagal → isi manual
      try {
        var h = E.bacaRekening({ id: out.id, mime: mime, b64: b64 }), d = h.data || {};
        out.ai = { rek_no: String(d.nomor_rekening || d.no || '').replace(/[^\d]/g, ''), rek_nama: CC.rapi(d.nama_pemilik || d.nama, 80), rek_bank: CC.rapi(d.bank, 60), penyedia: h.penyedia || '' };
      } catch (e) { out.ai = null; }
    }
    return out;
  });
  A('berkas.ambil', { peran: 'SA,AD,PT,MH' }, function (ctx, p) {
    var r = ambil(p.prestasiId), id = String(p.fileId || '');
    if (!bolehLihat(ctx.me, r)) throw CC.galat('FORBIDDEN', 'Anda tidak berhak membuka berkas ini.');
    var penuh = CC.staf(ctx.me) || r.nim === ctx.me.id;
    var cocok = KOLOM_BERKAS.some(function (k) { return r[k] === id && (penuh || k !== 'f_rekening'); });
    if (!cocok) throw CC.galat('NOT_FOUND', 'Berkas tidak ditemukan pada pengajuan ini.');
    return E.berkas.ambil(id, r.id);
  });
}
