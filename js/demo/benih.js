/**
 * benih.js — Data contoh untuk MODE DEMO dan pengujian (bukan bagian dari backend produksi).
 * Mengisi tabel lewat adaptor env.db yang sama dengan server, jadi perilakunya identik.
 */
function benihDemo_(CC) {
  var E = CC.env, D = E.db, tahun = E.hari().slice(0, 4), s = 20261211;
  function acak() { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }
  function pilih(a) { return a[Math.floor(acak() * a.length)]; }
  var DEPAN = ['Nadia', 'Farhan', 'Siti', 'Dinda', 'Rizky', 'Aulia', 'Bima', 'Citra', 'Dimas', 'Eka', 'Fajar', 'Gita', 'Hafiz', 'Indah', 'Joko', 'Kirana', 'Lutfi', 'Maya', 'Naufal', 'Oktavia', 'Putra', 'Qonita', 'Rani', 'Satria', 'Tiara', 'Umar', 'Vina', 'Wahyu', 'Yusuf', 'Zahra'];
  var BELAKANG = ['Pratama', 'Saputra', 'Aisyah', 'Kartika', 'Ramadhan', 'Lestari', 'Wijaya', 'Maharani', 'Nugraha', 'Permata', 'Hidayat', 'Anggraini', 'Syahputra', 'Rahmawati', 'Kurniawan', 'Safitri'];
  var LOMBA = [['Lomba KTI Inovasi Energi Terbarukan', 'Karya Tulis Ilmiah (KTI)', 'Universitas Gadjah Mada'], ['ASEAN Autonomous Robotics Challenge', 'Expo', 'ASEAN University Network'], ['Kompetisi Debat Mahasiswa Sumatera Selatan', 'Debat', 'LLDIKTI Wilayah II'],
    ['National Essay Competition', 'Essay', 'Universitas Indonesia'], ['Pekan Olahraga Mahasiswa Wilayah', 'Olahraga', 'BAPOMI Sumatera Selatan'], ['International Invention & Innovation Expo', 'Expo', 'INNOPA'], ['Festival Seni Mahasiswa Nasional', 'Seni Budaya', 'Institut Seni Indonesia'],
    ['Business Plan Competition', 'P2MW', 'Institut Teknologi Bandung'], ['World Young Inventors Exhibition', 'Expo', 'MINDS Malaysia'], ['Lomba Esai Ilmiah Sriwijaya', 'Essay', 'Universitas Sriwijaya'], ['Olimpiade Sains Mahasiswa', 'Lainnya', 'Universitas Airlangga'], ['Kejuaraan Pencak Silat Antarmahasiswa', 'Olahraga', 'IPSI Sumsel']];
  var ref = CC.referensi(), waktu = E.waktu(), nimKe = 0;
  function mhsAcak() { var f = pilih(ref), p = pilih(f.prodi); nimKe++; return { nama: pilih(DEPAN) + ' ' + pilih(BELAKANG), nim: f.kode_nim + '0' + (31000000000 + Math.floor(acak() * 900000000) + nimKe), fakultas: f.nama, prodi: p.nama, jenjang: p.jenjang }; }
  function tgl(bln) { return tahun + '-' + ('0' + bln).slice(-2) + '-' + ('0' + (1 + Math.floor(acak() * 27))).slice(-2); }

  E.kunci(function () {
    if (!D.all('Parameter').some(function (p) { return angka_(p.mhs_aktif) > 0; })) { if (D.get('Parameter', tahun)) D.update('Parameter', tahun, { mhs_aktif: '35684', ttd_nama: 'Dr. Andi Wijaya, M.Si.', ttd_nip: '197801012005011001' }); else D.insert('Parameter', [{ id: tahun, mhs_aktif: '35684', ttd_nama: 'Dr. Andi Wijaya, M.Si.', ttd_jabatan: 'Direktur Kemahasiswaan', ttd_nip: '197801012005011001', kota: 'Indralaya' }]); }
    [['superadmin@unsri.ac.id', 'Sari Wulandari', 'SA', '081271110003'], ['admin@unsri.ac.id', 'Dr. Andi Wijaya', 'AD', '081271110001'], ['petugas@unsri.ac.id', 'Rina Oktaviani', 'PT', '081271110002']].forEach(function (u) { if (!D.get('Users', u[0])) D.insert('Users', [{ email: u[0], nama: u[1], peran: u[2], aktif: 'YA', dibuat_oleh: 'demo', dibuat: waktu, wa: u[3] }]); });
    var nadia = { nim: '03051282429045', nama: 'Nadia Putri Pratama', email: 'nadia.putri@student.unsri.ac.id', wa: '081278904567', fakultas: 'Fakultas Teknik', prodi: 'Teknik Kimia', jenjang: 'S1', status: 'Aktif', daftar: waktu, status_wa: 'Terdaftar', opt_out: '' };
    if (!D.get('Mahasiswa', nadia.nim)) D.insert('Mahasiswa', [nadia]);
    var mhs = []; for (var i = 0; i < 24; i++) { var m = mhsAcak(); mhs.push(m); D.insert('Mahasiswa', [{ nim: m.nim, nama: m.nama, email: m.nama.toLowerCase().replace(/\s/g, '.') + '@student.unsri.ac.id', wa: '0812' + String(70000000 + i * 3571), fakultas: m.fakultas, prodi: m.prodi, jenjang: m.jenjang, status: 'Aktif', daftar: waktu, status_wa: '', opt_out: '' }]); }

    var CAP = ['Juara 1', 'Juara 1', 'Juara 2', 'Juara 2', 'Juara 3', 'Juara 3', 'Harapan 1', 'Harapan 2', 'Apresiasi Kejuaraan/Juara Umum'], KAT = ['Nasional', 'Nasional', 'Nasional', 'Provinsi/Wilayah', 'Provinsi/Wilayah', 'Internasional'], pr = [], ang = [], no = 0;
    function prestasi(o, m, status, extra) {
      no++; var L = o.lomba || pilih(LOMBA), kat = o.kat || pilih(KAT), t = o.tgl || tgl(1 + Math.floor(acak() * 11)), cap = o.cap || pilih(CAP), tk = tingkatDari_(kat);
      var r = { id: 'PRS-' + tahun.slice(2) + '-' + ('0000' + no).slice(-5), nim: m.nim, sumber: 'Mahasiswa', jenis_peserta: o.kelompok ? 'Kelompok' : 'Individu', no_reg: ('00' + (no % 900 + 1)).slice(-3), nama: m.nama, prodi: m.prodi, jenjang: m.jenjang || 'S1', fakultas: m.fakultas,
        nik: '16710' + String(10000000000 + no * 7919).slice(0, 11), wa: m.wa || '081278904567', dosen: 'Dr. ' + pilih(DEPAN) + ' ' + pilih(BELAKANG) + ', M.T.', nidn: '00' + String(10000000 + no * 13), kategori_kegiatan: kat, bentuk: pilih(PILIHAN.bentuk), kategori_lomba: L[1],
        sumber_dana: 'Unsri', jml_negara: tk === 'Internasional' ? '5 negara atau lebih' : '', jml_pt: '10 PT atau lebih', judul: L[0] + ' ' + tahun, kegiatan: L[0] + ' ' + tahun, penyelenggara: L[2], cabang: '', lokasi: pilih(['Palembang', 'Jakarta', 'Yogyakarta', 'Bandung', 'Kuala Lumpur', 'Daring']),
        tahun: tahun, jml_peserta: String(20 + Math.floor(acak() * 200)), capaian: cap, tgl_mulai: t, tgl_selesai: t, f_rekening: 'demoRek' + no, rek_no: '11300' + String(1000000 + no * 31), rek_nama: m.nama.toUpperCase(), rek_bank: pilih(['Bank Mandiri', 'BNI', 'BRI', 'Bank Sumsel Babel']),
        f_sertifikat: 'demoSert' + no, tgl_sertifikat: t, url_penyelenggara: 'https://contoh-lomba.id', url_medsos: 'https://instagram.com/contoh', f_foto: '', f_undangan: '', jenis_st: 'Dekan', f_st: 'demoST' + no, jenis_sk: 'SK Rektor', f_sk: status === 'Disetujui' ? 'demoSK' + no : '',
        no_sk: status === 'Disetujui' ? '0' + (100 + no) + '/UN9/SK.BAK.Ormawa/' + tahun : '', tgl_sk: status === 'Disetujui' ? t : '', tingkat: tk, triwulan: triwulanDari_(t), bulan: Number(t.slice(5, 7)), poin: (CC.bobot(tahun)[tk] || {})[kelompokCapaian_(cap)] || 0, status: status,
        catatan: '', verif_oleh: status === 'Disetujui' || status === 'Terverifikasi Petugas' ? 'Rina Oktaviani' : '', verif_pada: '', setuju_oleh: status === 'Disetujui' ? 'Dr. Andi Wijaya' : '', setuju_pada: '', publik: status === 'Disetujui' && acak() < 0.5 ? 'YA' : '', diajukan: t + ' 09:00:00', diubah: t + ' 09:00:00', ingat_pada: '', kunci_impor: '', pernyataan: status === 'Draf' ? '' : t + ' 09:00:00' };
      Object.keys(extra || {}).forEach(function (k) { r[k] = extra[k]; });
      pr.push(r);
      if (o.kelompok) for (var a = 0; a < o.kelompok; a++) { var x = pilih(mhs); ang.push({ id: r.id + '-A' + (a + 1), prestasi_id: r.id, peran: a === 2 ? 'Anggota Tidak Berangkat' : 'Anggota Berangkat', nama: x.nama, nim: x.nim, prodi: x.prodi, fakultas: x.fakultas, nik: '16710' + String(20000000000 + no * 31 + a).slice(0, 11), wa: '0813' + String(60000000 + no * 17 + a) }); }
      return r;
    }
    // prestasi Nadia: satu per status agar semua tampilan terisi
    prestasi({ lomba: LOMBA[0], kat: 'Nasional', cap: 'Juara 1', tgl: tahun + '-12-05' }, nadia, 'Disetujui', { publik: 'YA' });
    prestasi({ lomba: LOMBA[9], kat: 'Provinsi/Wilayah', cap: 'Juara 1', tgl: tahun + '-12-08' }, nadia, 'Menunggu Verifikasi');
    prestasi({ lomba: ['LKTI Nasional Energi Hijau', 'Karya Tulis Ilmiah (KTI)', 'Institut Teknologi Sepuluh Nopember'], kat: 'Nasional', cap: 'Juara 2', tgl: tahun + '-12-02' }, nadia, 'Perlu Perbaikan', { catatan: 'Mohon unggah ulang Surat Tugas Dekan dalam format PDF.', verif_oleh: 'Rina Oktaviani' });
    prestasi({ lomba: LOMBA[5], kat: 'Internasional', cap: 'Juara 2', tgl: tahun + '-10-14', kelompok: 2 }, nadia, 'Disetujui', { publik: 'YA' });
    prestasi({ lomba: LOMBA[3], kat: 'Nasional', cap: 'Harapan 1', tgl: tahun + '-11-20' }, nadia, 'Draf', { f_sertifikat: '', f_st: '' });
    for (var j = 0; j < 150; j++) prestasi({ kelompok: acak() < 0.18 ? 2 + Math.floor(acak() * 2) : 0 }, pilih(mhs), 'Disetujui');
    for (var k = 0; k < 7; k++) prestasi({ tgl: tgl(12) }, pilih(mhs), k < 4 ? 'Menunggu Verifikasi' : 'Terverifikasi Petugas');
    D.insert('Prestasi', pr); if (ang.length) D.insert('Prestasi_Anggota', ang);
    E.setProp('SEQ_PRS_' + tahun.slice(2), String(no));

    var dk = []; PILIHAN.jenis_dikti.forEach(function (jn, ji) { var n = 4 + Math.floor(acak() * 9); for (var q = 0; q < n; q++) { var m2 = pilih(mhs), t2 = tgl(2 + ((ji + q) % 10)); dk.push({ id: 'DKT-D' + ji + '-' + q, jenis: jn, nama: m2.nama, nim: m2.nim, fakultas: m2.fakultas, prodi: m2.prodi, no_st: '0' + (200 + ji * 10 + q) + '/UN9/ST.BAK/' + tahun, penyelenggara: 'Kemendiktisaintek', tgl: t2, tautan: 'https://unsri.ac.id/berita/' + jn.toLowerCase().replace(/\s/g, '-'), triwulan: triwulanDari_(t2), tahun: tahun, kunci_impor: '', dibuat: waktu, oleh: 'demo' }); } });
    D.insert('Diktisaintek', dk);

    var hari = E.hari(), plus = function (n) { var d = new Date(Date.parse(hari + 'T00:00:00Z') + n * 86400000); return d.toISOString().slice(0, 10); };
    D.insert('Kompetisi', [
      { id: 'KMP-1', judul: 'GEMASTIK XIX Tahun ' + tahun, jenis: 'Lomba', penyelenggara: 'Kemendiktisaintek', deadline: plus(5), deskripsi: 'Pagelaran Mahasiswa Nasional Bidang Teknologi Informasi dan Komunikasi. 11 divisi lomba untuk tim 1–3 orang.', tautan: 'https://gemastik.kemdikbud.go.id', poster: '', tayang: 'YA', dibuat: waktu, oleh: 'demo' },
      { id: 'KMP-2', judul: 'Beasiswa Unggulan Berprestasi', jenis: 'Beasiswa', penyelenggara: 'Puslapdik Kemendikbudristek', deadline: plus(18), deskripsi: 'Beasiswa bagi mahasiswa aktif dengan prestasi nasional atau internasional.', tautan: 'https://beasiswaunggulan.kemdikbud.go.id', poster: '', tayang: 'YA', dibuat: waktu, oleh: 'demo' },
      { id: 'KMP-3', judul: 'Pemilihan Mahasiswa Berprestasi (Pilmapres)', jenis: 'Penghargaan', penyelenggara: 'Ditmawa Universitas Sriwijaya', deadline: plus(24), deskripsi: 'Seleksi tingkat universitas menuju Pilmapres nasional.', tautan: 'https://unsri.ac.id', poster: '', tayang: 'YA', dibuat: waktu, oleh: 'demo' },
      { id: 'KMP-4', judul: 'Pelatihan Penulisan PKM 5 Bidang', jenis: 'Pelatihan', penyelenggara: 'Ditmawa Universitas Sriwijaya', deadline: plus(40), deskripsi: 'Klinik proposal PKM untuk seluruh fakultas, daring dan luring.', tautan: 'https://unsri.ac.id', poster: '', tayang: 'YA', dibuat: waktu, oleh: 'demo' },
      { id: 'KMP-5', judul: 'Lomba Esai Nasional (sudah lewat)', jenis: 'Lomba', penyelenggara: 'Universitas Indonesia', deadline: plus(-10), deskripsi: 'Contoh info yang otomatis tersembunyi karena melewati deadline.', tautan: '', poster: '', tayang: 'YA', dibuat: waktu, oleh: 'demo' }
    ]);
    D.insert('Kandidat', [{ id: 'KDT-1', nim: nadia.nim, nama: nadia.nama, fakultas: nadia.fakultas, prodi: nadia.prodi, jenis: 'Kandidat Penghargaan', periode: tahun, catatan: 'Juara 1 nasional dan juara 2 internasional.', oleh: 'Dr. Andi Wijaya', dibuat: waktu }]);
    CC.setSetelan('APP_URL', 'https://unsri.github.io/portal-berprestasi');
  });
}
