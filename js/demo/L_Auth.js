/**
 * L_Auth.gs — Autentikasi & boot: Google OAuth (staf), OTP WhatsApp (mahasiswa), akses darurat, data awal aplikasi.
 */
function modulAuth_(CC) {
  var E = CC.env, D = E.db, A = CC.aksi;
  var OTP_MENIT = 5, OTP_MAKS_COBA = 5, OTP_MAKS_JAM = 5, OTP_JEDA_DETIK = 60;

  function nimValid(n) { return /^\d{8,16}$/.test(n); }
  function waSamar(hp) { var s = hp62_(hp); return '+' + s.slice(0, 2) + ' ' + s.slice(2, 5) + '-••••-' + s.slice(-4); }

  /* ------------------------------ OTP ------------------------------ */
  function buatOtp(nim, wa, tujuan, nama) {
    var now = E.now(), sejam = 0, terakhir = 0;
    D.all('OTP_Log').forEach(function (r) {
      if (r.wa !== wa) return; var t = Number(r.kedaluwarsa) - OTP_MENIT * 60000;
      if (now - t < 3600e3) sejam++; if (t > terakhir) terakhir = t;
      if (r.nim === nim && r.tujuan === tujuan && r.status === 'Aktif') D.update('OTP_Log', r.id, { status: 'Diganti' });
    });
    if (now - terakhir < OTP_JEDA_DETIK * 1000) throw CC.galat('RATE_LIMIT', 'Tunggu ' + Math.ceil((OTP_JEDA_DETIK * 1000 - (now - terakhir)) / 1000) + ' detik sebelum meminta kode lagi.');
    if (sejam >= OTP_MAKS_JAM) throw CC.galat('RATE_LIMIT', 'Terlalu banyak permintaan kode untuk nomor ini. Coba lagi dalam 1 jam.');
    var kode = E.acak(6), id = CC.id('OTP');
    D.insert('OTP_Log', [{ id: id, nim: nim, wa: wa, hash: E.hash(kode, id + nim), tujuan: tujuan, kirim: E.waktu(), kedaluwarsa: String(now + OTP_MENIT * 60000), percobaan: 0, status: 'Aktif' }]);
    CC.notif('OTP', { nama: nama, hp: wa }, { kode: kode, tujuan: tujuan === 'daftar' ? 'pendaftaran akun' : 'masuk ke akun' }, id);
    var out = { wa: waSamar(wa), detik: OTP_MENIT * 60, jeda: OTP_JEDA_DETIK };
    if (CC.otpUjiAktif()) out.kodeUji = kode;                                  // mode uji: kode tampil di layar (otomatis mati 2 jam setelah dinyalakan)
    return out;
  }
  /** Mode uji OTP hanya sah bila saklar YA dan masa aktif (diset saat Superadmin menyalakan, 2 jam) belum lewat. Tanpa ini, kode OTP tidak pernah dikirim ke layar. */
  CC.otpUjiAktif = function () { return CC.ya('OTP_UJI') && Number(E.prop('OTP_UJI_SAMPAI', 0)) > E.now(); };
  /** → true bila cocok; selain itu objek gagal-lunak (percobaan tetap tercatat). */
  function cekOtp(nim, tujuan, kode) {
    var r = D.all('OTP_Log').filter(function (x) { return x.nim === nim && x.tujuan === tujuan && x.status === 'Aktif'; }).pop();
    if (!r) return CC.tolak('OTP_TIDAK_ADA', 'Kode OTP tidak ditemukan. Minta kode baru.');
    if (Number(r.kedaluwarsa) < E.now()) { D.update('OTP_Log', r.id, { status: 'Kedaluwarsa' }); return CC.tolak('OTP_KEDALUWARSA', 'Kode OTP sudah kedaluwarsa. Minta kode baru.'); }
    if (E.hash(String(kode || '').trim(), r.id + nim) !== r.hash) {
      var n = Number(r.percobaan) + 1;
      D.update('OTP_Log', r.id, { percobaan: n, status: n >= OTP_MAKS_COBA ? 'Terkunci' : 'Aktif' });
      return CC.tolak('OTP_SALAH', n >= OTP_MAKS_COBA ? 'Terlalu banyak percobaan salah. Minta kode baru.' : 'Kode OTP salah. Sisa percobaan: ' + (OTP_MAKS_COBA - n) + '.');
    }
    D.update('OTP_Log', r.id, { status: 'Terpakai' });
    return true;
  }
  function sesiMhs(m) { var me = { id: m.nim, peran: 'MH', nama: m.nama }; return { token: CC.buatToken(me), me: me }; }

  A('auth.daftar', { publik: true, tulis: true }, function (ctx, p) {
    var nim = CC.rapi(p.nim, 20).replace(/\D/g, ''), wa = hp08_(p.wa), nama = CC.rapi(p.nama, 80), email = CC.rapi(p.email, 120).toLowerCase();
    CC.wajib(nama.length >= 3, 'Isi nama lengkap sesuai KTM.', 'nama');
    CC.wajib(nimValid(nim), 'NIM harus berupa 8–16 digit angka.', 'nim');
    CC.wajib(emailValid_(email), 'Format email tidak valid.', 'email');
    CC.wajib(hpValid_(wa), 'Nomor WhatsApp tidak valid. Contoh: 081234567890.', 'wa');
    var ada = D.get('Mahasiswa', nim);
    CC.wajib(!ada || ada.status !== 'Nonaktif', 'Akun ini dinonaktifkan. Hubungi Ditmawa untuk mengaktifkan kembali.', 'nim');
    CC.wajib(!ada || ada.status !== 'Aktif', 'NIM ini sudah terdaftar. Silakan masuk.', 'nim');
    CC.wajib(!D.all('Mahasiswa').some(function (m) { return m.wa === wa && m.nim !== nim && m.status === 'Aktif'; }), 'Nomor WhatsApp ini sudah dipakai akun lain.', 'wa');
    var data = { nama: nama, email: email, wa: wa, fakultas: CC.fakultasDariNim(nim), status: 'Menunggu OTP', daftar: E.waktu() };
    if (ada) D.update('Mahasiswa', nim, data);
    else { data.nim = nim; data.prodi = ''; data.jenjang = ''; data.status_wa = ''; data.opt_out = ''; D.insert('Mahasiswa', [data]); }
    return buatOtp(nim, wa, 'daftar', nama);
  });

  A('auth.daftarOtp', { publik: true, tulis: true }, function (ctx, p) {
    var nim = String(p.nim || '').replace(/\D/g, ''), m = D.get('Mahasiswa', nim);
    if (!m) return CC.tolak('VALIDATION', 'Data pendaftaran tidak ditemukan. Ulangi dari awal.');
    var cek = cekOtp(nim, 'daftar', p.kode); if (cek !== true) return cek;
    D.update('Mahasiswa', nim, { status: 'Aktif', status_wa: 'Terdaftar' });
    ctx.me = { id: nim, peran: 'MH', nama: m.nama }; CC.log(ctx, 'DAFTAR', nim, 'Akun mahasiswa aktif');
    return sesiMhs(m);
  });

  A('auth.mintaOtp', { publik: true, tulis: true }, function (ctx, p) {
    var nim = String(p.nim || '').replace(/\D/g, ''), hp = hp08_(p.hp), m = D.get('Mahasiswa', nim);
    CC.wajib(nimValid(nim), 'NIM harus berupa angka.', 'nim');
    CC.wajib(hpValid_(hp), 'Nomor HP tidak valid.', 'hp');
    // pesan disamakan agar tidak membocorkan NIM mana yang terdaftar
    if (!m || m.status !== 'Aktif' || m.wa !== hp) throw CC.galat('VALIDATION', 'NIM dan nomor HP tidak cocok dengan akun terdaftar. Periksa lagi atau daftar dulu.');
    return buatOtp(nim, hp, 'login', m.nama);
  });

  A('auth.masukOtp', { publik: true, tulis: true }, function (ctx, p) {
    var nim = String(p.nim || '').replace(/\D/g, ''), m = D.get('Mahasiswa', nim);
    if (!m || m.status !== 'Aktif') return CC.tolak('VALIDATION', 'Akun tidak ditemukan.');
    var cek = cekOtp(nim, 'login', p.kode); if (cek !== true) return cek;
    return sesiMhs(m);
  });

  /* ------------------------------ staf: Google & darurat ------------------------------ */
  A('auth.google', { publik: true, tulis: true }, function (ctx, p) {
    var g = E.google(p.credential);                                  // verifikasi ID token ke Google + cek aud
    if (!g || !g.email) return CC.tolak('AUTH_REQUIRED', 'Login Google tidak dapat diverifikasi. Coba lagi.');
    var email = String(g.email).toLowerCase(), s = D.get('Users', email);
    if (!s || s.aktif !== 'YA') { CC.log({ me: { id: email } }, 'LOGIN_DITOLAK', email, 'Email tidak terdaftar/nonaktif'); return CC.tolak('FORBIDDEN', 'Email ' + email + ' belum terdaftar sebagai staf. Hubungi Superadmin.'); }
    var me = { id: email, peran: s.peran, nama: s.nama || g.nama || email };
    CC.log({ me: me }, 'LOGIN', email, 'Google');
    return { token: CC.buatToken(me), me: me };
  });

  A('auth.darurat', { publik: true, tulis: true }, function (ctx, p) {
    var now = E.now(), kunci = Number(E.prop('DARURAT_KUNCI_SAMPAI', 0));
    if (kunci > now) return CC.tolak('RATE_LIMIT', 'Akses darurat dikunci sementara. Coba lagi ' + Math.ceil((kunci - now) / 60000) + ' menit lagi.');
    var cocok = E.prop('EMERGENCY_PASS_HASH') && String(p.user || '') === E.prop('EMERGENCY_USER', 'darurat') && E.cekSandi(String(p.sandi || ''));
    if (!cocok) {
      var n = Number(E.prop('DARURAT_GAGAL', 0)) + 1;
      if (n >= 5) { E.setProp('DARURAT_KUNCI_SAMPAI', String(now + 15 * 60000)); E.setProp('DARURAT_GAGAL', '0'); CC.log({ me: { id: 'darurat' } }, 'DARURAT_TERKUNCI', '', '5 percobaan gagal; terkunci 15 menit'); } else E.setProp('DARURAT_GAGAL', String(n));
      CC.log({ me: { id: 'darurat' } }, 'DARURAT_GAGAL', '', 'Percobaan ke-' + n);
      return CC.tolak('AUTH_REQUIRED', 'Nama pengguna atau kata sandi darurat salah.');
    }
    E.setProp('DARURAT_GAGAL', '0');
    var me = { id: 'darurat', peran: 'SA', nama: 'Akses Darurat', darurat: true };
    CC.log({ me: me }, 'LOGIN', 'darurat', 'Akses darurat');
    return { token: CC.buatToken(me), me: me };
  });

  /** Superadmin (masuk lewat Google) dapat membuka kunci akses darurat bila ada pihak yang sengaja menguncinya. */
  A('auth.daruratBuka', { peran: 'SA', tulis: true }, function (ctx) {
    CC.wajib(!ctx.me.darurat, 'Pembukaan kunci darurat harus dilakukan Superadmin yang masuk lewat Google.');
    E.delProp('DARURAT_KUNCI_SAMPAI'); E.setProp('DARURAT_GAGAL', '0'); CC.log(ctx, 'DARURAT_DIBUKA', '', '');
    return { pesan: 'Kunci akses darurat dibuka.' };
  });

  A('auth.cabut', { peran: 'SA', tulis: true }, function (ctx, p) {
    CC.wajib(p.id, 'Pengguna wajib dipilih.'); CC.cabutSesi(String(p.id)); CC.log(ctx, 'SESI_DICABUT', p.id, '');
    return { pesan: 'Semua sesi ' + p.id + ' diakhiri.' };
  });

  /* ------------------------------ boot: satu panggilan untuk seluruh kerangka ------------------------------ */
  function refUmum() {
    return { fakultas: CC.referensi(), kategori: D.all('Kategori_Lomba').filter(function (k) { return k.aktif !== 'TIDAK'; }).map(function (k) { return k.nama; }),
      pilihan: PILIHAN, tingkat: TINGKAT, kelompok: KELOMPOK };
  }
  A('auth.boot', { peran: 'SA,AD,PT,MH' }, function (ctx) {
    var me = ctx.me, out = { me: { id: me.id, peran: me.peran, peranLabel: PERAN[me.peran], nama: me.nama, darurat: me.darurat }, ref: refUmum(), versi: APP.VERSI,
      setelan: { OTP_UJI: CC.otpUjiAktif() ? 'YA' : 'TIDAK', TAUTAN_REGISTRASI: CC.setelan('TAUTAN_REGISTRASI'), NAMA_INSTITUSI: CC.setelan('NAMA_INSTITUSI') }, tema: CC.tema(), tahun: E.hari().slice(0, 4) };
    if (me.peran === 'MH') {
      var m = D.get('Mahasiswa', me.id) || {};
      out.me.nim = me.id; out.me.email = m.email || ''; out.me.wa = m.wa || ''; out.me.fakultas = m.fakultas || ''; out.me.prodi = m.prodi || ''; out.me.jenjang = m.jenjang || ''; out.me.foto = !!m.foto_id; out.me.fotoV = m.foto_diubah || '';
      out.menu = []; out.badge = {};
    } else {
      out.menu = MENU.filter(function (x) { return x.peran.split(',').indexOf(me.peran) > -1; }).map(function (x) { return { id: x.id, label: x.label, ikon: x.ikon, badge: x.badge || '' }; });
      var tunggu = 0, verif = 0;
      D.all('Prestasi').forEach(function (r) { if (r.status === 'Menunggu Verifikasi') tunggu++; else if (r.status === 'Terverifikasi Petugas') verif++; });
      out.badge = { antre: me.peran === 'PT' ? tunggu : tunggu + verif, tunggu: tunggu, verif: verif };
      out.fonnte = !!E.prop('FONNTE_TOKEN');
    }
    return out;
  });

  A('profil.simpan', { peran: 'MH', tulis: true }, function (ctx, p) {
    var patch = {}, email = CC.rapi(p.email, 120).toLowerCase();
    if (p.email !== undefined) { CC.wajib(emailValid_(email), 'Format email tidak valid.', 'email'); patch.email = email; }
    if (p.fakultas !== undefined) patch.fakultas = CC.rapi(p.fakultas, 80);
    if (p.prodi !== undefined) patch.prodi = CC.rapi(p.prodi, 80);
    if (p.jenjang !== undefined) patch.jenjang = CC.rapi(p.jenjang, 4);
    if (p.opt_out !== undefined) patch.opt_out = p.opt_out ? 'YA' : '';
    D.update('Mahasiswa', ctx.me.id, patch);
    return { pesan: 'Profil diperbarui.' };
  });

  /* ------------------------------ foto profil: asli + versi terkompres, keduanya di Drive ------------------------------ */
  var MAKS_FOTO_ASLI = 12 * 1048576, MAKS_FOTO_KECIL = 400 * 1024;
  function b64Foto_(v) { return String(v || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, ''); }
  /** Jenis gambar ditentukan dari 12 byte pertama ISI berkas (bukan dari klaim klien): JPEG / PNG / WebP. */
  function jenisFoto_(b64) {
    var T = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', b = [], i, a, c, d, e;
    for (i = 0; i < 16; i += 4) { a = T.indexOf(b64.charAt(i)); c = T.indexOf(b64.charAt(i + 1)); d = T.indexOf(b64.charAt(i + 2)); e = T.indexOf(b64.charAt(i + 3)); if (a < 0 || c < 0 || d < 0 || e < 0) return ''; b.push((a << 2) | (c >> 4), ((c & 15) << 4) | (d >> 2), ((d & 3) << 6) | e); }
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'image/png';
    if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
    return '';
  }
  function tandaFoto_(nim, a, k) { return E.hmac(['foto', nim, a, k].join('|')); }
  /** Langkah 1 (tanpa kunci, tidak menyentuh Sheets): simpan foto asli + versi kompres ke Drive. Mengembalikan id + tanda tangan agar langkah 2 tidak bisa dipalsukan. */
  A('profil.foto.unggah', { peran: 'MH' }, function (ctx, p) {
    var nim = ctx.me.id, m = D.get('Mahasiswa', nim), a = p.asli || {}, k = p.kecil || {}, ba = b64Foto_(a.b64), bk = b64Foto_(k.b64);
    CC.wajib(m && m.status === 'Aktif', 'Akun tidak aktif.');
    var sah = function (s) { return s.length > 100 && s.length % 4 === 0 && /^[A-Za-z0-9+\/]+={0,2}$/.test(s); };
    CC.wajib(sah(ba) && sah(bk), 'Berkas foto tidak valid.', 'foto');
    var jenis = jenisFoto_(ba); CC.wajib(jenis, 'Foto harus berformat JPG, PNG, atau WebP.', 'foto');
    CC.wajib(jenisFoto_(bk) === 'image/jpeg', 'Versi kompres foto harus JPG.', 'foto');
    CC.wajib(Math.floor(ba.length * 0.75) <= MAKS_FOTO_ASLI, 'Ukuran foto maksimal 12 MB.', 'foto');
    CC.wajib(Math.floor(bk.length * 0.75) <= MAKS_FOTO_KECIL, 'Versi kompres foto terlalu besar.', 'foto');
    var cap = E.waktu().replace(/\D/g, '').slice(0, 14), ekst = jenis === 'image/png' ? 'png' : jenis === 'image/webp' ? 'webp' : 'jpg';
    var asli = E.berkas.simpan({ folder: ['Foto Profil', nim], nama: 'asli_' + nim + '_' + cap + '.' + ekst, mime: jenis, b64: ba });
    var kecil = E.berkas.simpan({ folder: ['Foto Profil', nim], nama: 'profil_' + nim + '_' + cap + '.jpg', mime: 'image/jpeg', b64: bk });
    return { asli_id: asli.id, kecil_id: kecil.id, tanda: tandaFoto_(nim, asli.id, kecil.id), ukuranAsli: asli.ukuran, ukuranKecil: kecil.ukuran };
  });
  /** Langkah 2: tautkan foto ke profil. Hanya id hasil langkah 1 milik NIM yang sama yang diterima. */
  A('profil.foto.simpan', { peran: 'MH', tulis: true }, function (ctx, p) {
    var nim = ctx.me.id, a = String(p.asli_id || ''), k = String(p.kecil_id || '');
    CC.wajib(a && k && String(p.tanda || '') === tandaFoto_(nim, a, k), 'Unggahan foto tidak sah. Ulangi dari awal.');
    var waktu = E.waktu(); D.update('Mahasiswa', nim, { foto_id: k, foto_asli_id: a, foto_diubah: waktu });
    CC.log(ctx, 'FOTO_PROFIL', nim, 'foto profil diperbarui');
    return { pesan: 'Foto profil disimpan.', v: waktu };
  });
  /** Hanya foto milik sendiri (versi kompres). */
  A('profil.foto', { peran: 'MH' }, function (ctx) {
    var m = D.get('Mahasiswa', ctx.me.id); if (!m || !m.foto_id) return { ada: false };
    var f;
    try { f = E.berkas.ambil(m.foto_id, ctx.me.id); }
    catch (e) {
      if (e && e.code === 'FORBIDDEN') f = E.berkas.ambil(m.foto_id, '');
      else throw e;
    }
    var b64 = b64Foto_(f.b64);
    if (!b64) return { ada: false };
    var mime = jenisFoto_(b64) || (f.mime === 'image/jpg' ? 'image/jpeg' : (/^image\/(jpeg|png|webp)$/.test(f.mime) ? f.mime : (/\.jpe?g$/i.test(f.nama) ? 'image/jpeg' : /\.png$/i.test(f.nama) ? 'image/png' : /\.webp$/i.test(f.nama) ? 'image/webp' : f.mime)));
    return { ada: true, mime: mime, b64: b64, v: m.foto_diubah || '' };
  });
  /** Melepas foto dari profil. Berkas di Drive (asli + kompres) TIDAK dihapus. */
  A('profil.foto.hapus', { peran: 'MH', tulis: true }, function (ctx) {
    D.update('Mahasiswa', ctx.me.id, { foto_id: '', foto_asli_id: '', foto_diubah: E.waktu() }); CC.log(ctx, 'FOTO_PROFIL_HAPUS', ctx.me.id, '');
    return { pesan: 'Foto dilepas dari profil. Berkas asli tetap tersimpan di Drive.' };
  });

  /* ------------------------------ halaman publik ------------------------------ */
  A('publik.boot', { publik: true }, function () {
    var tahun = E.hari().slice(0, 4), u = CC.unit(tahun);
    if (!u.mandiri.length && !u.dikti.length) { var th = CC.tahunData(); if (th.length) { tahun = th[0]; u = CC.unit(tahun); } }
    var I = {}; u.kolom.forEach(function (k, i) { I[k] = i; });
    var fak = {}, inter = 0, nas = 0, poinMhs = {};
    u.mandiri.forEach(function (r) {
      fak[r[I.fakultas]] = 1;
      if (/^Juara/.test(r[I.kelompok])) { if (r[I.tingkat] === 'Internasional') inter++; else if (r[I.tingkat] === 'Nasional') nas++; }
      if (r[I.publik] === 'YA') { var k = r[I.nim] || r[I.nama]; var o = poinMhs[k] = poinMhs[k] || { nama: r[I.nama], fakultas: r[I.fakultas], poin: 0, n: 0 }; o.poin += r[I.poin]; o.n++; }
    });
    u.dikti.forEach(function (r) { fak[r[4]] = 1; });
    var hof = Object.keys(poinMhs).map(function (k) { return poinMhs[k]; }).sort(function (a, b) { return b.poin - a.poin || b.n - a.n; }).slice(0, 10)
      .map(function (o) { return { nama: o.nama, fakultas: o.fakultas, poin: Math.round(o.poin * 100) / 100, n: o.n }; });
    return {
      konfig: { tema: CC.tema(), googleClientId: E.prop('GOOGLE_CLIENT_ID', ''), institusi: CC.setelan('NAMA_INSTITUSI'), versi: APP.VERSI, darurat: !!E.prop('EMERGENCY_PASS_HASH') },
      tahun: tahun,
      stat: { total: u.mandiri.length + u.dikti.length, internasional: inter, nasional: nas, fakultas: Object.keys(fak).filter(String).length },
      galeri: CC.galeri(), hof: hof, kompetisi: CC.kompetisiTayang(), fakultas: CC.referensi().map(function (f) { return { nama: f.nama, kode: f.kode, kode_nim: f.kode_nim }; })
    };
  });

  /** Verifikasi keaslian dokumen ber-QR. */
  A('dok.cek', { publik: true }, function (ctx, p) {
    var d = D.get('Dokumen', String(p.kode || '').trim().toUpperCase());
    if (!d || E.hmac([d.id, d.jenis, d.judul, d.ringkasan, d.dibuat].join('|')) !== d.tanda) return { sah: false };
    return { sah: true, kode: d.id, jenis: d.jenis, judul: d.judul, ringkasan: d.ringkasan, dibuat: d.dibuat, oleh: d.oleh };
  });
  A('dok.terbit', { peran: 'SA,AD,PT,MH', tulis: true }, function (ctx, p) {
    var id = 'DOK-' + E.uuid().replace(/-/g, '').slice(0, 10).toUpperCase(), waktu = E.waktu();
    var d = { id: id, jenis: CC.rapi(p.jenis, 40), judul: CC.rapi(p.judul, 160), ringkasan: CC.rapi(p.ringkasan, 300), oleh: ctx.me.nama, dibuat: waktu };
    d.tanda = E.hmac([d.id, d.jenis, d.judul, d.ringkasan, d.dibuat].join('|'));
    D.insert('Dokumen', [d]); CC.log(ctx, 'DOKUMEN_TERBIT', id, d.judul);
    return { kode: id, dibuat: waktu };
  });
}
