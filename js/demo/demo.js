/* demo.js — Adaptor MODE DEMO: menjalankan logika server yang sama (L_*.js) di peramban dengan data contoh.
   Aktif hanya bila js/config.js belum berisi URL Apps Script. Tidak ada data yang dikirim ke mana pun. */
var Demo = (function () {
  var T = {}, P = { EMERGENCY_PASS_HASH: 'demo', GOOGLE_CLIENT_ID: '', OTP_UJI_SAMPAI: '4102444800000' }, berkas = {}, nq = 0, CC = null, seqId = 0;
  function tab(t) { return (T[t] = T[t] || []); }
  function kunciTab(t) { return KUNCI[t] || 'id'; }
  var DB = {
    all: function (t) { return tab(t); },
    get: function (t, id) { var k = kunciTab(t), a = tab(t); for (var i = 0; i < a.length; i++) if (String(a[i][k]) === String(id)) return a[i]; return null; },
    insert: function (t, rows) { rows.forEach(function (r) { tab(t).push(r); }); },
    update: function (t, id, patch) { var r = this.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); },
    hapus: function (t, id) { var k = kunciTab(t), a = tab(t), i = a.findIndex(function (r) { return String(r[k]) === String(id); }); if (i > -1) a.splice(i, 1); return i > -1; },
    buntut: function (t, rows) { this.insert(t, rows); }
  };
  function h32(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function hmac(s) { return h32('demo-rahasia|' + s) + h32(s + '|x') + h32('y|' + s); }
  function wib() { return new Date(Date.now() + 7 * 3600e3).toISOString(); }
  var env = {
    db: DB, kunci: function (fn) { return fn(); },
    now: function () { return Date.now(); }, waktu: function () { return wib().slice(0, 19).replace('T', ' '); }, hari: function () { return wib().slice(0, 10); },
    uuid: function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); },
    hmac: hmac, hash: function (s, salt) { return hmac(s + '|' + salt); }, acak: function (n) { var s = ''; while (s.length < n) s += Math.floor(Math.random() * 10); return s; },
    b64e: function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    b64d: function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); },
    prop: function (k, def) { return P[k] === undefined || P[k] === '' ? (def === undefined ? '' : def) : P[k]; }, setProp: function (k, v) { P[k] = String(v); }, delProp: function (k) { delete P[k]; },
    samar: function (v) { v = String(v || ''); return !v ? '' : v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3); },
    cekSandi: function (s) { return s === 'demo12345678'; }, setSandi: function () { },
    tambahNq: function (n) { nq += n || 1; },
    google: function (cred) { return /^DEMO:/.test(cred || '') ? { email: cred.slice(5), nama: '' } : null; },
    berkas: {
      simpan: function (o) { var id = 'demoFile' + (++seqId) + Date.now().toString(36); berkas[id] = { nama: o.nama, mime: o.mime, b64: o.b64 }; return { id: id, nama: o.nama, ukuran: Math.floor(o.b64.length * 0.75), mime: o.mime }; },
      ambil: function (id) { return berkas[id] || { nama: 'contoh-dokumen.pdf', mime: 'application/pdf', b64: PDF_CONTOH }; },
      poster: function (o) { return { id: 'poster', url: 'data:' + o.mime + ';base64,' + o.b64 }; }
    },
    bacaRekening: function () { return { data: { nomor_rekening: '1130012345678', nama_pemilik: ((window.Sesi && Sesi.me && Sesi.me.nama) || 'NAMA PEMILIK').toUpperCase(), bank: 'Bank Mandiri' }, penyedia: 'AI demo' }; },
    sheets: function () { return { url: '', pesan: 'Mode demo: Google Sheets hanya dibuat pada aplikasi yang sudah terhubung ke Apps Script.' }; },
    sumberLama: function () { return { judul: 'Contoh Rekap Lama', lembar: [{ nama: 'FT', baris: [['REKAP PRESTASI FAKULTAS TEKNIK'], [], ['No', 'Nama Mahasiswa', 'NIM', 'Program Studi', 'Nama Kegiatan', 'Tingkat', 'Capaian', 'Tanggal Selesai', 'Penyelenggara'],
      ['1', 'Ahmad Fauzi', '3021182328001', 'Teknik Sipil', 'Lomba Jembatan Nasional', 'Nasional', 'Juara I', '12/05/2025', 'ITS'], ['2', 'Bella Safitri', '03031182328014', 'Teknik Kimia', 'Chemical Product Design', 'Regional', 'Harapan II', '03/08/2025', 'Universitas Lampung']] }] }; },
    kuras: function () { var n = 0; tab('Antrean_Notifikasi').forEach(function (r) { if (r.status === 'Antri') { r.status = 'Terkirim'; r.respon = 'demo: tidak benar-benar dikirim'; r.dikirim = env.waktu(); if (r.event === 'OTP') r.pesan = '(terkirim)'; n++; } }); nq = 0; simpan(); return { proses: n }; },
    tesWa: function (t) { return { pesan: 'Mode demo: pesan uji ke +' + t + ' tidak benar-benar dikirim.' }; },
    buntutBaca: function (t, n) { return tab(t).slice(-n); }, bersihCache: function () { },
    cadangkan: function () { P.CADANGAN_TERAKHIR = String(Date.now()); return { nama: 'Cadangan demo (simulasi)', url: '', simpan: 1 }; },
    infoSistem: function () { return { versi: APP.VERSI, zona: APP.TZ, pemicu: ['pemicuMenit', 'pemicuHarian'], kuotaEmail: 100, spreadsheet: '', folder: '' }; },
    pasangPemicu: function () { return { pemicu: ['pemicuMenit (tiap 1 menit)', 'pemicuHarian (06.00 WIB)'], pesan: 'Mode demo: pemicu disimulasikan.' }; },
    catat: function (s) { console.error(s); }
  };
  var PDF_CONTOH = btoa('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 420 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 86>>stream\nBT /F1 16 Tf 40 120 Td (Dokumen contoh - mode demo) Tj 0 -28 Td (Portal Mahasiswa Berprestasi) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
  function berkasKecil() {
    var out = {}, pakai = {};
    tab('Mahasiswa').forEach(function (m) { if (m.foto_id) pakai[m.foto_id] = 1; });
    Object.keys(pakai).forEach(function (id) { var f = berkas[id]; if (f && f.b64 && f.b64.length <= 350000) out[id] = f; });
    return out;
  }
  var simpan = function () {
    var isi = JSON.stringify({ T: T, P: P, B: berkasKecil(), v: APP.VERSI });
    try { localStorage.setItem('demo_db', isi); return; } catch (e) { }
    try { sessionStorage.setItem('demo_db', JSON.stringify({ T: T, P: P, v: APP.VERSI })); } catch (e2) { }
  };
  function mulai() {
    if (CC) return;
    try {
      var raw = localStorage.getItem('demo_db') || sessionStorage.getItem('demo_db') || 'null', s = JSON.parse(raw);
      if (s && s.v === APP.VERSI) { T = s.T || {}; P = s.P || P; berkas = s.B || {}; }
    } catch (e) { }
    CC = buatCC_(env);
    if (!tab('Referensi_Fakultas_Prodi').length) {
      var n = 0; REFERENSI_AWAL.forEach(function (f) { f[3].forEach(function (x) { var p = x.split('|'); n++; tab('Referensi_Fakultas_Prodi').push({ id: 'REF-' + n, fakultas: f[0], kode: f[1], kode_nim: f[2], prodi: p[1], jenjang: p[0], aktif: 'YA' }); }); });
      KATEGORI_LOMBA_AWAL.forEach(function (k, i) { tab('Kategori_Lomba').push({ id: 'KAT-' + i, nama: k, aktif: 'YA' }); });
      Object.keys(SETELAN_AWAL).forEach(function (k) { tab('Pengaturan').push({ id: k, nilai: k === 'OTP_UJI' ? 'YA' : SETELAN_AWAL[k] }); });
      benihDemo_(CC); simpan();
    }
  }
  /* modul AI (versi demo ringkas) */
  var AI = [{ id: 'AI-001', penyedia: 'Google Gemini', model: 'gemini-flash-latest', preset: 'gemini', jenis: 'gemini', endpoint: 'https://generativelanguage.googleapis.com/v1beta', aktif: true, punyaKunci: false, kunci: '', kunciUrl: 'https://aistudio.google.com/apikey', batas: 'Paket gratis AI Studio' },
    { id: 'AI-002', penyedia: 'Groq', model: 'qwen/qwen3.8-27b', preset: 'groq', jenis: 'openai', endpoint: 'https://api.groq.com/openai/v1', aktif: true, punyaKunci: false, kunci: '', kunciUrl: 'https://console.groq.com/keys', batas: '' },
    { id: 'AI-003', penyedia: 'OpenRouter', model: 'openrouter/free', preset: 'openrouter', jenis: 'openai', endpoint: 'https://openrouter.ai/api/v1', aktif: true, punyaKunci: false, kunci: '', kunciUrl: 'https://openrouter.ai/settings/keys', batas: '' },
    { id: 'AI-004', penyedia: 'Mistral', model: 'mistral-small-latest', preset: 'mistral', jenis: 'openai', endpoint: 'https://api.mistral.ai/v1', aktif: true, punyaKunci: false, kunci: '', kunciUrl: 'https://console.mistral.ai/api-keys', batas: '' }];
  function ai(aksi, d) {
    var ok = function (data, m) { return { success: true, data: data, message: m || '' }; }, p = AI.filter(function (x) { return x.id === d.id; })[0];
    if (aksi === 'ai.list') return ok(AI);
    if (aksi === 'ai.katalog') { var pre = {}; AI.forEach(function (x) { pre[x.preset] = { penyedia: x.penyedia, jenis: x.jenis, endpoint: x.endpoint, kunciUrl: x.kunciUrl, batas: x.batas, model: [{ id: x.model, ket: 'bawaan', gambar: true }] }; }); return ok({ kebutuhan: 'gambar', urutan: AI.map(function (x) { return x.preset; }), preset: pre }); }
    if (aksi === 'ai.model') return ok({ id: d.id, penyedia: p.penyedia, model: p.model, kebutuhan: 'gambar', rekomendasi: [{ id: p.model, ket: 'bawaan', gambar: true }], langsung: null, diambil: '', galat: 'Mode demo: daftar model dimuat setelah aplikasi terhubung ke Apps Script.' });
    if (aksi === 'ai.kunci') { p.punyaKunci = d.nilai !== '__HAPUS__'; p.kunci = p.punyaKunci ? env.samar(d.nilai) : ''; return ok({ id: p.id, ada: p.punyaKunci, samar: p.kunci }, 'Mode demo: kunci tidak benar-benar disimpan.'); }
    if (aksi === 'ai.simpan') { if (d.urutanIds) AI.sort(function (a, b) { return d.urutanIds.indexOf(a.id) - d.urutanIds.indexOf(b.id); }); else if (p && d.hanyaModel) p.model = d.model; else if (p && d.aktif !== undefined) p.aktif = !!d.aktif; return ok({ id: d.id }, 'Tersimpan (mode demo).'); }
    if (aksi === 'ai.uji') return ok({ ms: 420, model: p.model }, p.penyedia + ' · ' + p.model + ' — mode demo, tidak benar-benar diuji.');
    return { success: false, message: 'Tidak tersedia di mode demo.' };
  }
  function jalankan(req) {
    if (/^ai\./.test(req.action)) { var u = CC.verifikasiToken(req.token, {}); if (!u || u.peran !== 'SA') return { ok: false, error: { code: 'FORBIDDEN', message: 'Pengaturan AI hanya untuk Superadmin.' } }; return { ok: true, data: ai(req.action, req.payload || {}) }; }
    return CC.handle(JSON.parse(JSON.stringify(req)));
  }
  function kirim(req) {
    mulai();
    return new Promise(function (res) {
      setTimeout(function () {
        var out, t0 = Date.now();
        try {
          if (req.action === 'batch') out = { ok: true, data: ((req.payload && req.payload.calls) || []).slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return jalankan({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
          else {
            var p = Object.assign({}, req.payload || {}), ses = p._sesudah; delete p._sesudah; delete p._fresh;
            out = jalankan({ action: req.action, token: req.token, payload: p });
            if (out.ok && ses) { var tok = (out.data && out.data.token) || req.token; out.sesudah = ses.slice(0, 6).map(function (c) { return jalankan({ action: c[0], token: tok, payload: c[1] || {} }); }); }
          }
        } catch (e) { console.error(e); out = { ok: false, error: { code: 'SERVER', message: e.message } }; }
        out = JSON.parse(JSON.stringify(out)); out.ms = Date.now() - t0; out.v = APP.VERSI; if (nq > 0) out.nq = nq;
        simpan(); res(out);
      }, window.DEMO_LATENSI === undefined ? 110 : window.DEMO_LATENSI);
    });
  }
  return { kirim: kirim, mulai: mulai, reset: function () { try { localStorage.removeItem('demo_db'); sessionStorage.removeItem('demo_db'); } catch (e) { } location.reload(); } };
})();
