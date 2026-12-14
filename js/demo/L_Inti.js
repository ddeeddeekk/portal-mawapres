/**
 * L_Inti.gs — Inti logika MURNI: registry aksi, RBAC, token sesi HMAC, log audit, setelan, notifikasi (antrean).
 * Hanya memakai adaptor `env` (lihat Core.gs untuk server, js/demo/demo.js untuk mode demo, uji/sim.js untuk uji Node).
 */
function buatCC_(env) {
  var CC = { A: {}, env: env };
  var E = env, D = env.db;

  /** Daftarkan aksi. opsi: { peran:'SA,AD', tulis:bool, publik:bool } */
  CC.aksi = function (nama, opsi, fn) {
    CC.A[nama] = { roles: opsi.peran ? opsi.peran.split(',') : [], tulis: !!opsi.tulis, publik: !!opsi.publik, fn: fn };
  };
  CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; };
  CC.wajib = function (syarat, pesan, kolom) { if (!syarat) { var f = {}; if (kolom) f[kolom] = pesan; throw CC.galat('VALIDATION', pesan, kolom ? f : null); } };
  /** Gagal "lunak": perubahan yang sudah dicatat tetap disimpan (mis. hitungan percobaan OTP). */
  CC.tolak = function (code, message) { return { __gagal: { code: code, message: message } }; };
  CC.id = function (awalan) { return awalan + '-' + Number(E.now()).toString(36).toUpperCase().slice(-6) + E.uuid().replace(/-/g, '').slice(0, 4).toUpperCase(); };
  CC.staf = function (me) { return !!me && me.peran !== 'MH'; };
  CC.pimpinan = function (me) { return !!me && (me.peran === 'SA' || me.peran === 'AD'); };
  CC.rapi = function (v, maks) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, maks || 200); };

  /* ------------------------------ setelan (kelas C) ------------------------------ */
  CC.setelan = function (k) { var r = D.get('Pengaturan', k); return r && r.nilai !== '' && r.nilai != null ? String(r.nilai) : (SETELAN_AWAL[k] === undefined ? '' : SETELAN_AWAL[k]); };
  CC.setSetelan = function (k, v) { if (D.get('Pengaturan', k)) D.update('Pengaturan', k, { nilai: String(v) }); else D.insert('Pengaturan', [{ id: k, nilai: String(v) }]); };
  CC.ya = function (k) { return CC.setelan(k) === 'YA'; };
  /** Tema aktif (tervalidasi) untuk dikirim ke semua klien. */
  CC.tema = function () { return temaBersih_(CC.setelan('TEMA_GAYA'), CC.setelan('TEMA_UTAMA'), CC.setelan('TEMA_AKSEN'), CC.setelan('TEMA_TABEL')); };

  /* ------------------------------ token sesi HMAC ------------------------------ */
  var JAM_SESI = { MH: 24 * 30, SA: 12, AD: 12, PT: 12 };
  function samaAman(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
  CC.buatToken = function (u) {
    var now = E.now(), body = E.b64e(JSON.stringify({ u: u.id, r: u.peran, n: u.nama || '', i: now, x: now + (JAM_SESI[u.peran] || 12) * 3600e3, d: u.darurat ? 1 : 0 }));
    return body + '.' + E.hmac(body);
  };
  CC.verifikasiToken = function (t, sesi) {
    try {
      var parts = String(t || '').split('.');
      if (parts.length !== 2 || !samaAman(E.hmac(parts[0]), parts[1])) return null;
      var p = JSON.parse(E.b64d(parts[0])), now = E.now();
      if (!p.x || p.x < now) return null;
      if (p.i < Number(E.prop('REV_' + p.u, 0))) return null;                      // sesi dicabut
      var me = { id: p.u, peran: p.r, nama: p.n || '', darurat: !!p.d };
      if (p.r !== 'MH' && !p.d) {                                                     // staf: harus masih aktif & peran belum berubah
        var s = D.get('Users', p.u);
        if (!s || s.aktif !== 'YA' || s.peran !== p.r) return null;
        me.nama = s.nama || me.nama;
      }
      if (sesi && now - p.i > (p.x - p.i) / 2) sesi.tokenBaru = CC.buatToken(me);    // sesi geser
      return me;
    } catch (e) { return null; }
  };
  CC.cabutSesi = function (id) { E.setProp('REV_' + id, String(E.now())); };

  /* ------------------------------ log audit (dengan redaksi) ------------------------------ */
  var POLA_RAHASIA = /(token|password|sandi|secret|rahasia|kredensial|api[_-]?key|hash|salt|otp|kode|nik|rek_no)/i;
  CC.redaksi = function (o, d) {
    d = d || 0;
    if (o === null || typeof o !== 'object' || d > 3) return o;
    if (Array.isArray(o)) return o.slice(0, 20).map(function (x) { return CC.redaksi(x, d + 1); });
    var out = {}; Object.keys(o).forEach(function (k) { out[k] = POLA_RAHASIA.test(k) ? '[DISAMARKAN]' : CC.redaksi(o[k], d + 1); });
    return out;
  };
  CC.log = function (ctx, aksi, objek, detail) {
    var me = (ctx && ctx.me) || {};
    var det = typeof detail === 'string' ? detail : JSON.stringify(CC.redaksi(detail || ''));
    D.buntut('Log_Aktivitas', [{ id: CC.id('LOG'), waktu: E.waktu(), pengguna: me.id || 'publik', peran: PERAN[me.peran] || '-', aksi: aksi, objek: String(objek || ''), detail: String(det || '').slice(0, 500) }]);
  };

  /* ------------------------------ notifikasi → antrean (tidak mengirim di jalur respons) ------------------------------ */
  CC.matriks = function () {
    var m = {}, simpan = {};
    try { simpan = JSON.parse(CC.setelan('NOTIF_MATRIKS') || '{}'); } catch (e) { }
    Object.keys(NOTIF_EVENTS).forEach(function (k) {
      var a = NOTIF_EVENTS[k], s = simpan[k] || {};
      m[k] = { label: a.label, kunci: !!a.kunci, wa: a.kunci ? a.wa : (s.wa === undefined ? a.wa : !!s.wa), email: a.kunci ? a.email : (s.email === undefined ? a.email : !!s.email),
        subjek: s.subjek || a.subjek, pesan: s.pesan || a.pesan };
    });
    return m;
  };
  function isi(tpl, v) { return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] === undefined || v[k] === null ? '' : String(v[k]); }); }
  /** penerima: { nama, hp, email, optOut } · vars: isian template · ref: id objek terkait */
  CC.notif = function (event, penerima, vars, ref) {
    var m = CC.matriks()[event]; if (!m) return 0;
    var waOn = m.kunci || CC.ya('NOTIF_WA_AKTIF'), emOn = m.kunci || CC.ya('NOTIF_EMAIL_AKTIF');
    var v = { institusi: CC.setelan('NAMA_INSTITUSI'), link: CC.setelan('APP_URL') || '(alamat aplikasi)', nama: penerima.nama || 'Mahasiswa' };
    Object.keys(vars || {}).forEach(function (k) { v[k] = vars[k]; });
    var rows = [], waktu = E.waktu();
    function baris(kanal, tujuan) { return { id: CC.id('ANT'), kanal: kanal, tujuan: tujuan, nama: penerima.nama || '', subjek: isi(m.subjek, v), pesan: isi(m.pesan, v), event: event, ref: ref || '', status: 'Antri', coba: 0, respon: '', dibuat: waktu, dikirim: '' }; }
    if (waOn && m.wa && hpValid_(penerima.hp) && !(event === 'SIARAN' && penerima.optOut)) rows.push(baris('WA', hp62_(penerima.hp)));
    if (emOn && m.email && emailValid_(penerima.email)) rows.push(baris('EMAIL', String(penerima.email).trim()));
    if (rows.length) { D.insert('Antrean_Notifikasi', rows); E.tambahNq(rows.length); }
    return rows.length;
  };

  /* ------------------------------ data referensi ------------------------------ */
  CC.referensi = function () {
    var peta = {}, urut = [];
    D.all('Referensi_Fakultas_Prodi').forEach(function (r) {
      if (r.aktif === 'TIDAK') return;
      if (!peta[r.fakultas]) { peta[r.fakultas] = { nama: r.fakultas, kode: r.kode, kode_nim: r.kode_nim, prodi: [] }; urut.push(peta[r.fakultas]); }
      peta[r.fakultas].prodi.push({ nama: r.prodi, jenjang: r.jenjang });
    });
    return urut;
  };
  CC.fakultasDariNim = function (nim) { var k = String(nim || '').slice(0, 2), f = CC.referensi().filter(function (x) { return x.kode_nim === k; })[0]; return f ? f.nama : ''; };
  CC.bobot = function (tahun) {
    var b = {}, umum = {};
    D.all('Bobot_Poin').forEach(function (r) {
      var sasaran = String(r.periode) === String(tahun) ? b : (r.periode === 'Bawaan' || r.periode === '' ? umum : null); if (!sasaran) return;
      (sasaran[r.tingkat] = sasaran[r.tingkat] || {})[r.capaian] = angka_(r.bobot);
    });
    var out = {};
    TINGKAT.forEach(function (t) { out[t] = {}; KELOMPOK.forEach(function (k) { var v = b[t] && b[t][k] !== undefined ? b[t][k] : (umum[t] && umum[t][k] !== undefined ? umum[t][k] : BOBOT_AWAL[t][k]); out[t][k] = v; }); });
    return out;
  };
  CC.parameter = function (tahun) {
    var p = D.get('Parameter', String(tahun));
    if (!p) { var semua = D.all('Parameter').sort(function (a, b) { return String(b.id).localeCompare(String(a.id)); }); p = semua[0] || {}; }
    return { tahun: String(tahun), mhs_aktif: angka_(p.mhs_aktif), ttd_nama: p.ttd_nama || '', ttd_jabatan: p.ttd_jabatan || 'Direktur Kemahasiswaan', ttd_nip: p.ttd_nip || '', kota: p.kota || 'Indralaya' };
  };

  /* ------------------------------ pintu RBAC ------------------------------ */
  CC.handle = function (req) {
    var a = CC.A[req.action];
    if (!a) return { ok: false, error: { code: 'VALIDATION', message: 'Aksi "' + req.action + '" tidak dikenal.' } };
    var ctx = { me: null, sesi: {} }, p = req.payload || {};
    try {
      if (!a.publik) {
        var u = CC.verifikasiToken(req.token, ctx.sesi);
        if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk lagi.' } };
        if (a.roles.indexOf(u.peran) < 0) return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak berhak melakukan tindakan ini.' } };
        ctx.me = u;
      }
      var data = a.tulis ? E.kunci(function () { return a.fn(ctx, p); }) : a.fn(ctx, p);
      var res = data && data.__gagal ? { ok: false, error: data.__gagal } : { ok: true, data: data === undefined ? null : data };
      if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
      return res;
    } catch (e) {
      if (e && e.code) return { ok: false, error: { code: e.code, message: e.message, fields: e.fields || null } };
      E.catat('GALAT ' + req.action + ': ' + (e && e.stack || e));
      return { ok: false, error: { code: 'SERVER', message: 'Terjadi kesalahan di server. ' + ((e && e.message) || '') } };
    }
  };

  modulAuth_(CC); modulPrestasi_(CC); modulData_(CC); modulAtur_(CC);
  return CC;
}
