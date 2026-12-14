/**
 * L_Atur.gs — Administrasi sistem: akun staf, kategori lomba, referensi fakultas–prodi, parameter tahunan,
 * bobot poin per periode, setelan, dan rahasia (hanya tersamar; nilai asli di Script Properties).
 */
function modulAtur_(CC) {
  var E = CC.env, D = E.db, A = CC.aksi;

  A('atur.data', { peran: 'SA,AD' }, function (ctx) {
    var sa = ctx.me.peran === 'SA', out = {};
    var periode = {}; D.all('Bobot_Poin').forEach(function (r) { periode[r.periode || 'Bawaan'] = 1; });
    var tahun = E.hari().slice(0, 4); periode[tahun] = periode[tahun] || 0;
    out.bobot = { periode: Object.keys(periode).sort().reverse(), nilai: {} };
    out.bobot.periode.forEach(function (pr) { out.bobot.nilai[pr] = CC.bobot(pr); });
    out.bobot.tersimpan = Object.keys(periode).filter(function (k) { return periode[k]; });
    out.tingkat = TINGKAT; out.kelompok = KELOMPOK; out.tema = CC.tema(); out.temaGaya = TEMA_GAYA; out.temaPalet = TEMA_PALET; out.temaTabel = TEMA_TABEL_OPSI;
    if (!sa) return out;
    out.pengguna = D.all('Users').map(function (u) { return { email: u.email, nama: u.nama, peran: u.peran, wa: u.wa || '', aktif: u.aktif === 'YA', dibuat: u.dibuat, dibuat_oleh: u.dibuat_oleh }; });
    out.kategori = D.all('Kategori_Lomba').map(function (k) { return { id: k.id, nama: k.nama, aktif: k.aktif !== 'TIDAK' }; });
    var baku = {}, lain = {}; out.kategori.forEach(function (k) { baku[k.nama.toLowerCase()] = 1; });
    D.all('Prestasi').forEach(function (r) { var k = String(r.kategori_lomba || '').trim(); if (k && !baku[k.toLowerCase()]) lain[k] = (lain[k] || 0) + 1; });
    out.kategoriLain = Object.keys(lain).map(function (k) { return { nama: k, n: lain[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 30);
    out.referensi = D.all('Referensi_Fakultas_Prodi').map(function (r) { return { id: r.id, fakultas: r.fakultas, kode: r.kode, kode_nim: r.kode_nim, prodi: r.prodi, jenjang: r.jenjang, aktif: r.aktif !== 'TIDAK' }; });
    out.parameter = D.all('Parameter').map(function (r) { return { tahun: r.id, mhs_aktif: r.mhs_aktif, ttd_nama: r.ttd_nama, ttd_jabatan: r.ttd_jabatan, ttd_nip: r.ttd_nip, kota: r.kota }; }).sort(function (a, b) { return String(b.tahun).localeCompare(String(a.tahun)); });
    out.setelan = {}; Object.keys(SETELAN_AWAL).forEach(function (k) { if (k !== 'NOTIF_MATRIKS') out.setelan[k] = CC.setelan(k); });
    out.setelan.OTP_UJI = CC.otpUjiAktif() ? 'YA' : 'TIDAK';
    out.rahasia = {}; Object.keys(RAHASIA_DASHBOARD).forEach(function (k) { var v = E.prop(k, ''); out.rahasia[k] = { label: RAHASIA_DASHBOARD[k], ada: !!v, samar: k === 'GOOGLE_CLIENT_ID' ? v : E.samar(v) }; });
    out.sistem = E.infoSistem(); out.kesiapan = CC.kesiapan();
    return out;
  });

  /* ---------- akun staf ---------- */
  A('atur.pengguna.simpan', { peran: 'SA', tulis: true }, function (ctx, p) {
    var email = CC.rapi(p.email, 120).toLowerCase(), wa = hp08_(p.wa), d = { nama: CC.rapi(p.nama, 80), peran: ['SA', 'AD', 'PT'].indexOf(p.peran) > -1 ? p.peran : 'PT', aktif: p.aktif === false ? 'TIDAK' : 'YA', wa: wa };
    CC.wajib(emailValid_(email), 'Email Google tidak valid.', 'email'); CC.wajib(d.nama.length >= 3, 'Nama wajib diisi.', 'nama');
    CC.wajib(!wa || hpValid_(wa), 'Nomor WhatsApp tidak valid. Contoh: 081234567890.', 'wa');
    var ada = D.get('Users', email);
    if (ada && (ada.peran === 'SA') && (d.peran !== 'SA' || d.aktif !== 'YA'))
      CC.wajib(D.all('Users').filter(function (u) { return u.peran === 'SA' && u.aktif === 'YA' && u.email !== email; }).length > 0, 'Harus ada minimal satu Superadmin aktif.');
    if (ada) { D.update('Users', email, d); if (ada.peran !== d.peran || d.aktif !== 'YA') CC.cabutSesi(email); }
    else { CC.wajib(p.baru !== false, 'Pengguna tidak ditemukan.'); d.email = email; d.dibuat_oleh = ctx.me.id; d.dibuat = E.waktu(); D.insert('Users', [d]); }
    CC.log(ctx, ada ? 'PENGGUNA_UBAH' : 'PENGGUNA_TAMBAH', email, d.peran + ' · ' + d.aktif);
    return { pesan: 'Akun ' + email + ' tersimpan sebagai ' + PERAN[d.peran] + '.' };
  });
  A('atur.pengguna.hapus', { peran: 'SA', tulis: true }, function (ctx, p) {
    var email = String(p.email || '').toLowerCase(), u = D.get('Users', email); CC.wajib(u, 'Pengguna tidak ditemukan.');
    CC.wajib(email !== ctx.me.id, 'Anda tidak dapat menghapus akun sendiri.');
    CC.wajib(u.peran !== 'SA' || D.all('Users').filter(function (x) { return x.peran === 'SA' && x.aktif === 'YA' && x.email !== email; }).length > 0, 'Harus ada minimal satu Superadmin aktif.');
    D.hapus('Users', email); CC.cabutSesi(email); CC.log(ctx, 'PENGGUNA_HAPUS', email, '');
    return { pesan: 'Akun ' + email + ' dihapus.' };
  });

  /* ---------- kategori lomba ---------- */
  A('atur.kategori.simpan', { peran: 'SA', tulis: true }, function (ctx, p) {
    var nama = CC.rapi(p.nama, 60); CC.wajib(nama.length >= 2, 'Nama kategori wajib diisi.', 'nama');
    CC.wajib(!D.all('Kategori_Lomba').some(function (k) { return k.nama.toLowerCase() === nama.toLowerCase() && k.id !== p.id; }), 'Kategori sudah ada.', 'nama');
    if (p.id) { var lama = D.get('Kategori_Lomba', p.id); CC.wajib(lama, 'Kategori tidak ditemukan.'); D.update('Kategori_Lomba', p.id, { nama: nama, aktif: p.aktif === false ? 'TIDAK' : 'YA' }); }
    else D.insert('Kategori_Lomba', [{ id: CC.id('KAT'), nama: nama, aktif: 'YA' }]);
    CC.log(ctx, 'KATEGORI_SIMPAN', nama, ''); return { pesan: 'Kategori "' + nama + '" tersimpan.' };
  });
  A('atur.kategori.hapus', { peran: 'SA', tulis: true }, function (ctx, p) { var k = D.get('Kategori_Lomba', p.id); CC.wajib(k, 'Kategori tidak ditemukan.'); D.hapus('Kategori_Lomba', p.id); CC.log(ctx, 'KATEGORI_HAPUS', k.nama, ''); return { pesan: 'Kategori dihapus.' }; });

  /* ---------- referensi fakultas–prodi ---------- */
  A('atur.referensi.simpan', { peran: 'SA', tulis: true }, function (ctx, p) {
    var d = { fakultas: CC.rapi(p.fakultas, 80), kode: CC.rapi(p.kode, 12).toUpperCase(), kode_nim: String(p.kode_nim || '').replace(/\D/g, '').slice(0, 2), prodi: CC.rapi(p.prodi, 80), jenjang: CC.rapi(p.jenjang, 4).toUpperCase() || 'S1', aktif: p.aktif === false ? 'TIDAK' : 'YA' };
    CC.wajib(d.fakultas, 'Fakultas wajib diisi.', 'fakultas'); CC.wajib(d.kode, 'Kode singkat wajib diisi.', 'kode'); CC.wajib(d.prodi, 'Program studi wajib diisi.', 'prodi');
    if (p.id) { CC.wajib(D.get('Referensi_Fakultas_Prodi', p.id), 'Data tidak ditemukan.'); D.update('Referensi_Fakultas_Prodi', p.id, d); }
    else { d.id = CC.id('REF'); D.insert('Referensi_Fakultas_Prodi', [d]); }
    CC.log(ctx, 'REFERENSI_SIMPAN', d.fakultas, d.jenjang + ' ' + d.prodi); return { pesan: 'Referensi tersimpan.' };
  });
  A('atur.referensi.hapus', { peran: 'SA', tulis: true }, function (ctx, p) { CC.wajib(D.get('Referensi_Fakultas_Prodi', p.id), 'Data tidak ditemukan.'); D.hapus('Referensi_Fakultas_Prodi', p.id); CC.log(ctx, 'REFERENSI_HAPUS', p.id, ''); return { pesan: 'Referensi dihapus.' }; });

  /* ---------- parameter tahunan ---------- */
  A('atur.parameter.simpan', { peran: 'SA', tulis: true }, function (ctx, p) {
    var tahun = String(p.tahun || '').replace(/\D/g, '').slice(0, 4); CC.wajib(/^20\d\d$/.test(tahun), 'Tahun tidak valid.', 'tahun');
    var d = { mhs_aktif: String(Math.max(0, Math.round(angka_(p.mhs_aktif)))), ttd_nama: CC.rapi(p.ttd_nama, 80), ttd_jabatan: CC.rapi(p.ttd_jabatan, 80), ttd_nip: CC.rapi(p.ttd_nip, 30), kota: CC.rapi(p.kota, 40) || 'Indralaya' };
    CC.wajib(angka_(d.mhs_aktif) > 0, 'Jumlah mahasiswa aktif wajib diisi.', 'mhs_aktif');
    if (D.get('Parameter', tahun)) D.update('Parameter', tahun, d); else { d.id = tahun; D.insert('Parameter', [d]); }
    CC.log(ctx, 'PARAMETER_SIMPAN', tahun, { mhs_aktif: d.mhs_aktif }); return { pesan: 'Parameter ' + tahun + ' tersimpan.' };
  });

  /* ---------- bobot poin per periode (Superadmin & Admin) ---------- */
  A('atur.bobot.simpan', { peran: 'SA,AD', tulis: true }, function (ctx, p) {
    var periode = String(p.periode || '').trim(); CC.wajib(periode === 'Bawaan' || /^20\d\d$/.test(periode), 'Periode harus berupa tahun (mis. 2026) atau "Bawaan".', 'periode');
    var lama = CC.bobot(periode), ubah = [], n = p.nilai || {};
    TINGKAT.forEach(function (t) {
      KELOMPOK.forEach(function (k) {
        var v = angka_(n[t] && n[t][k], NaN); CC.wajib(isFinite(v) && v >= 0 && v <= 10, 'Bobot ' + t + ' · ' + k + ' harus angka 0–10.');
        var id = periode + '|' + t + '|' + k, ada = D.get('Bobot_Poin', id);
        if (ada) { if (angka_(ada.bobot) !== v) { D.update('Bobot_Poin', id, { bobot: String(v) }); ubah.push(t + ' ' + k + ': ' + angka_(ada.bobot) + ' → ' + v); } }
        else { D.insert('Bobot_Poin', [{ id: id, periode: periode, tingkat: t, capaian: k, bobot: String(v) }]); if (lama[t][k] !== v) ubah.push(t + ' ' + k + ': ' + lama[t][k] + ' → ' + v); }
      });
    });
    CC.log(ctx, 'BOBOT_UBAH', periode, ubah.length ? ubah.join('; ') : 'disimpan tanpa perubahan nilai');
    return { pesan: 'Bobot periode ' + periode + ' tersimpan' + (ubah.length ? ' (' + ubah.length + ' nilai berubah).' : '.') };
  });

  /* ---------- setelan & rahasia ---------- */
  /** Tema tampilan: boleh Admin & Superadmin. Nilai divalidasi ketat (gaya dari daftar, warna #RRGGBB). */
  A('atur.tema.simpan', { peran: 'SA,AD', tulis: true }, function (ctx, p) {
    p = p || {};
    CC.wajib(TEMA_GAYA.some(function (x) { return x.id === p.gaya; }), 'Pilih gaya tampilan yang tersedia.', 'gaya');
    CC.wajib(/^#[0-9A-Fa-f]{6}$/.test(String(p.utama || '')), 'Warna utama harus berformat #RRGGBB.', 'utama');
    CC.wajib(/^#[0-9A-Fa-f]{6}$/.test(String(p.aksen || '')), 'Warna aksen harus berformat #RRGGBB.', 'aksen');
    if (p.tabel !== undefined) CC.wajib(TEMA_TABEL_OPSI.some(function (x) { return x.id === p.tabel; }), 'Pilih gaya tabel yang tersedia.', 'tabel');
    var t = temaBersih_(p.gaya, p.utama, p.aksen, p.tabel !== undefined ? p.tabel : CC.setelan('TEMA_TABEL'));
    CC.setSetelan('TEMA_GAYA', t.gaya); CC.setSetelan('TEMA_UTAMA', t.utama); CC.setSetelan('TEMA_AKSEN', t.aksen); CC.setSetelan('TEMA_TABEL', t.tabel);
    CC.log(ctx, 'TEMA_SIMPAN', t.gaya + ' ' + t.utama + ' ' + t.aksen + ' tabel=' + t.tabel, '');
    return { pesan: 'Tema tampilan tersimpan.', tema: t };
  });
  /** Daftar periksa kesiapan produksi (untuk Superadmin). */
  CC.kesiapan = function () {
    var si = E.infoSistem(), pemicu = si.pemicu || [], cad = Number(E.prop('CADANGAN_TERAKHIR', 0)), cek = [];
    function t(ok, label, saran) { cek.push({ ok: !!ok, label: label, saran: ok ? '' : saran }); }
    t(!CC.otpUjiAktif(), 'Mode uji OTP mati', 'Matikan "Mode uji OTP" di Pengaturan agar kode OTP tidak tampil di layar.');
    t(E.prop('GOOGLE_CLIENT_ID'), 'Google Client ID terisi', 'Isi di Pengaturan → Rahasia agar staf bisa masuk dengan Google.');
    t(E.prop('FONNTE_TOKEN'), 'Token Fonnte (WhatsApp) terisi', 'Isi di Pengaturan → Rahasia agar OTP dan notifikasi terkirim.');
    t(CC.setelan('APP_URL'), 'Alamat aplikasi (APP_URL) terisi', 'Isi alamat GitHub Pages di Pengaturan agar tautan di pesan benar.');
    t(pemicu.indexOf('pemicuMenit') > -1 && pemicu.indexOf('pemicuHarian') > -1, 'Pemicu otomatis terpasang', 'Klik "Pasang / Periksa Pemicu".');
    t(E.prop('EMERGENCY_PASS_HASH'), 'Akses darurat disiapkan', 'Jalankan setupAppEnvironment atau resetAksesDarurat dari editor Apps Script.');
    t(cad && E.now() - cad < 10 * 86400000, 'Cadangan Drive kurang dari 10 hari', 'Klik "Cadangkan Sekarang" (otomatis tiap Minggu setelah pemicu terpasang).');
    t(!si.skemaKurang || !si.skemaKurang.length, 'Struktur spreadsheet mutakhir', 'Jalankan setupAppEnvironment di editor Apps Script (aman diulang) untuk menambah: ' + (si.skemaKurang || []).slice(0, 6).join(', ') + '.');
    return { cek: cek, siap: cek.every(function (c) { return c.ok; }), cadanganMs: cad || 0 };
  };
  /** Cadangan manual: salin spreadsheet ke folder Drive "Cadangan" (8 salinan terakhir disimpan). */
  A('sistem.cadangkan', { peran: 'SA', tulis: true }, function (ctx) {
    var r = E.cadangkan(); CC.log(ctx, 'CADANGAN', r.nama, ''); return { pesan: 'Cadangan dibuat: ' + r.nama, nama: r.nama, url: r.url };
  });
  A('atur.setelan.simpan', { peran: 'SA', tulis: true }, function (ctx, p) {
    var n = 0; Object.keys(p || {}).forEach(function (k) {
      if (SETELAN_AWAL[k] === undefined || k === 'NOTIF_MATRIKS') return;
      var v = String(p[k] == null ? '' : p[k]).trim().slice(0, 300);
      if (k === 'APP_URL') { v = v.replace(/\/+$/, ''); CC.wajib(!v || /^https:\/\//.test(v), 'Alamat aplikasi harus diawali https://', 'APP_URL'); }
      if (k === 'OTP_UJI') { v = v === 'YA' ? 'YA' : 'TIDAK'; if (v === 'YA') E.setProp('OTP_UJI_SAMPAI', String(E.now() + 2 * 3600e3)); else E.delProp('OTP_UJI_SAMPAI'); CC.log(ctx, 'OTP_UJI', v, v === 'YA' ? 'aktif 2 jam' : 'dimatikan'); }
      if (k === 'HITUNG_REKAP') v = v === 'prestasi' ? 'prestasi' : 'mahasiswa';
      if (k === 'WA_NOTIF_ADMIN') {
        var daftarWa = [], lihatWa = {};
        v.split(/[,;\n]+/).forEach(function (x) {
          var t = String(x || '').trim(); if (!t) return;
          var hp = hp08_(t); CC.wajib(hpValid_(hp), 'Nomor WA admin tidak valid: ' + t, 'WA_NOTIF_ADMIN');
          if (!lihatWa[hp]) { lihatWa[hp] = 1; daftarWa.push(hp); }
        });
        v = daftarWa.join(', ');
      }
      CC.setSetelan(k, v); n++;
    });
    CC.log(ctx, 'SETELAN_SIMPAN', Object.keys(p || {}).join(','), ''); return { pesan: n + ' setelan tersimpan.' };
  });
  /** Rahasia: hanya kunci di allowlist; kosong = tidak berubah; "__HAPUS__" = hapus. Nilai tidak pernah dicatat/dikembalikan. */
  A('atur.rahasia.simpan', { peran: 'SA', tulis: true }, function (ctx, p) {
    var k = String(p.kunci || ''), v = String(p.nilai || '').trim(); CC.wajib(RAHASIA_DASHBOARD[k], 'Kunci rahasia tidak dikenal.');
    if (!v) return { pesan: 'Tidak ada perubahan.' };
    if (v === '__HAPUS__') E.delProp(k);
    else {
      CC.wajib(v.length <= 400 && !/\s/.test(v), 'Format nilai tidak valid (tanpa spasi).', 'nilai');
      if (k === 'GOOGLE_CLIENT_ID') CC.wajib(/\.apps\.googleusercontent\.com$/.test(v), 'Client ID harus berakhiran .apps.googleusercontent.com', 'nilai');
      E.setProp(k, v);
    }
    CC.log(ctx, 'RAHASIA_SIMPAN', k, v === '__HAPUS__' ? 'dihapus' : 'diperbarui');
    return { pesan: RAHASIA_DASHBOARD[k] + (v === '__HAPUS__' ? ' dihapus.' : ' tersimpan.'), samar: k === 'GOOGLE_CLIENT_ID' ? E.prop(k, '') : E.samar(E.prop(k, '')) };
  });
  A('atur.darurat.ganti', { peran: 'SA', tulis: true }, function (ctx, p) {
    var s = String(p.sandi || ''); CC.wajib(s.length >= 12 && /\d/.test(s) && /[A-Za-z]/.test(s), 'Kata sandi darurat minimal 12 karakter, berisi huruf dan angka.', 'sandi');
    E.setSandi(s); CC.cabutSesi('darurat'); CC.log(ctx, 'DARURAT_GANTI', '', ''); return { pesan: 'Kata sandi darurat diganti. Simpan di tempat aman.' };
  });
  A('atur.cache.bersih', { peran: 'SA,AD', tulis: true }, function (ctx) { E.bersihCache(); CC.log(ctx, 'CACHE_BERSIH', '', ''); return { pesan: 'Cache server dimuat ulang dari Google Sheets.' }; });
  A('atur.pemicu', { peran: 'SA' }, function () { return E.pasangPemicu(); });
}
