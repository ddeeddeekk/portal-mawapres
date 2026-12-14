/**
 * Rekap.gs — Penyusun rekap MURNI (tanpa layanan Google). Dipakai server (ekspor Google Sheets) dan peramban
 * (render instan, filter tanpa panggilan server). Masukan: bundel unit dari aksi `rekap.unit`.
 * Bentuk tabel: { id, judul, sub, kepala:[[{t,cs,rs}]], baris:[[sel]], kaki:[[sel]], rata:['l'|'r'|'c'], grup:[indeks baris judul grup], catatan:[] }
 */
var Rekap = (function () {
  var ROM = ['I', 'II', 'III', 'IV'], BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BLN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var JENIS = [
    { id: 'regional', label: 'Rekap Regional', kel: 'Rincian per Tingkat' }, { id: 'nasional', label: 'Rekap Nasional', kel: 'Rincian per Tingkat' }, { id: 'internasional', label: 'Rekap Internasional', kel: 'Rincian per Tingkat' },
    { id: 'mandiri', label: 'Rekap Mandiri', kel: 'Lomba Mandiri' }, { id: 'rincian-mandiri', label: 'Rincian Rekap Mandiri', kel: 'Lomba Mandiri' }, { id: 'juara-mandiri', label: 'Rekap Juara Mandiri', kel: 'Lomba Mandiri' },
    { id: 'dikti', label: 'Rekap Diktisaintek', kel: 'Kemendiktisaintek' }, { id: 'rincian-dikti', label: 'Rincian Rekap Diktisaintek', kel: 'Kemendiktisaintek' }, { id: 'mahasiswa-dikti', label: 'Rincian Mahasiswa Diktisaintek', kel: 'Kemendiktisaintek' },
    { id: 'gabungan', label: 'Rekap Gabungan', kel: 'Gabungan' }
  ];
  function idx(kolom) { var I = {}; kolom.forEach(function (k, i) { I[k] = i; }); return I; }
  function nol(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }
  function jumlah(a) { return a.reduce(function (s, x) { return s + (Number(x) || 0); }, 0); }
  function tglId(t) { var m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function tglPanjang(t) { var m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[3]) + ' ' + BLN_PANJANG[Number(m[2]) - 1] + ' ' + m[1] : ''; }
  function bulat(n, d) { var p = Math.pow(10, d === undefined ? 2 : d); return Math.round((Number(n) || 0) * p) / p; }

  /** Saring unit: { bulan:0-12, sampai:'yyyy-mm-dd', triwulan:0-4, fakultas:kode } */
  function saring(u, f) {
    f = f || {}; var I = idx(u.kolom), J = idx(u.kolomDikti), bulan = Number(f.bulan) || 0, sampai = f.sampai || '', tw = Number(f.triwulan) || 0, fak = f.fakultas || '', blnS = sampai ? Number(sampai.slice(5, 7)) : 12;
    function lolos(tgl, bln, t, fk) {
      if (fak && fk !== fak) return false;
      if (tw && Number(t) !== tw) return false;
      if (bulan) { var b = Number(bln) || (tgl ? Number(String(tgl).slice(5, 7)) || 0 : 0); if (b !== bulan) return false; }
      if (sampai) { if (tgl) return tgl <= sampai; if (bln) return bln <= blnS; }
      return true;
    }
    return { mandiri: u.mandiri.filter(function (r) { return lolos(r[I.tgl], r[I.bulan], r[I.triwulan], r[I.fakultas]); }),
      dikti: u.dikti.filter(function (r) { return lolos(r[J.tgl], Number(String(r[J.tgl]).slice(5, 7)) || 0, r[J.triwulan], r[J.fakultas]); }), I: I, J: J };
  }
  /** Urutan fakultas: sesuai referensi, lalu yang tidak dikenal. */
  function fakultas(s, ref) {
    var urut = (ref || []).map(function (f) { return f.kode; }), ada = {}; urut.forEach(function (k) { ada[k] = 1; });
    s.mandiri.forEach(function (r) { var k = r[s.I.fakultas]; if (!ada[k]) { ada[k] = 1; urut.push(k); } });
    s.dikti.forEach(function (r) { var k = r[s.J.fakultas]; if (!ada[k]) { ada[k] = 1; urut.push(k); } });
    return urut;
  }
  function namaFak(kode, ref) { var f = (ref || []).filter(function (x) { return x.kode === kode; })[0]; return f ? f.nama : kode; }
  function kepalaTw(label) { return { t: label, cs: 4 }; }
  function barisJumlah(baris, mulai, label) {
    var n = baris.length ? baris[0].length : 0, k = [label || 'Jumlah'];
    for (var c = 1; c < n; c++) k.push(c < mulai ? '' : jumlah(baris.map(function (b) { return b[c]; })));
    return k;
  }

  function rincian(u, s, ref, tingkat) {
    var I = s.I, baris = [], grup = [], no = 0;
    fakultas(s, ref).forEach(function (fk) {
      var rows = s.mandiri.filter(function (r) { return r[I.fakultas] === fk && r[I.tingkat] === tingkat; })
        .sort(function (a, b) { return String(a[I.tgl]).localeCompare(String(b[I.tgl])) || String(a[I.nama]).localeCompare(String(b[I.nama])); });
      if (!rows.length) return;
      grup.push(baris.length); baris.push([namaFak(fk, ref) + ' (' + rows.length + ')', '', '', '', '', '', '', '', '']);
      rows.forEach(function (r) { baris.push([++no, r[I.nama], r[I.nim], r[I.prodi], r[I.kegiatan], r[I.penyelenggara], r[I.capaian], tglId(r[I.tgl]), ROM[r[I.triwulan] - 1] || '']); });
    });
    return { kepala: [[{ t: 'No' }, { t: 'Nama' }, { t: 'NIM' }, { t: 'Program Studi' }, { t: 'Nama Kegiatan' }, { t: 'Penyelenggara' }, { t: 'Capaian' }, { t: 'Tanggal Selesai' }, { t: 'Triwulan' }]],
      baris: baris, grup: grup, kaki: [['Jumlah', '', '', '', '', '', '', '', no]], rata: ['c', 'l', 'l', 'l', 'l', 'l', 'l', 'c', 'c'], lebar: [5, 26, 16, 24, 38, 26, 14, 13, 9] };
  }
  function mandiri(u, s, ref) {
    var I = s.I, baris = fakultas(s, ref).map(function (fk) {
      var a = nol(12); s.mandiri.forEach(function (r) { if (r[I.fakultas] === fk && r[I.triwulan]) a[TINGKAT.indexOf(r[I.tingkat]) * 4 + r[I.triwulan] - 1]++; });
      var tanpaTw = s.mandiri.filter(function (r) { return r[I.fakultas] === fk && !r[I.triwulan]; }).length;
      return [namaFak(fk, ref)].concat(a, [jumlah(a) + tanpaTw]);
    });
    return { kepala: [[{ t: 'Fakultas', rs: 2 }, kepalaTw('Regional'), kepalaTw('Nasional'), kepalaTw('Internasional'), { t: 'Jumlah', rs: 2 }], ROM.concat(ROM, ROM).map(function (x) { return { t: x }; })],
      baris: baris, kaki: [barisJumlah(baris, 1)], rata: ['l'], lebar: [44] };
  }
  function rincianMandiri(u, s, ref) {
    var I = s.I, baris = [], grup = [];
    fakultas(s, ref).forEach(function (fk) {
      var ada = s.mandiri.some(function (r) { return r[I.fakultas] === fk; }); if (!ada) return;
      grup.push(baris.length); baris.push([namaFak(fk, ref)].concat(nol(17).map(function () { return ''; })));
      TINGKAT.forEach(function (t) {
        var b = nol(12); s.mandiri.forEach(function (r) { if (r[I.fakultas] === fk && r[I.tingkat] === t && r[I.bulan]) b[r[I.bulan] - 1]++; });
        var sel = ['   ' + t]; for (var q = 0; q < 4; q++) { sel.push(b[q * 3], b[q * 3 + 1], b[q * 3 + 2], b[q * 3] + b[q * 3 + 1] + b[q * 3 + 2]); }
        sel.push(s.mandiri.filter(function (r) { return r[I.fakultas] === fk && r[I.tingkat] === t; }).length); baris.push(sel);
      });
    });
    var k2 = []; for (var q = 0; q < 4; q++) { k2.push({ t: BLN[q * 3] }, { t: BLN[q * 3 + 1] }, { t: BLN[q * 3 + 2] }, { t: 'Jml' }); }
    var data = baris.filter(function (b, i) { return grup.indexOf(i) < 0; });
    return { kepala: [[{ t: 'Fakultas / Tingkat', rs: 2 }, kepalaTw('Triwulan I'), kepalaTw('Triwulan II'), kepalaTw('Triwulan III'), kepalaTw('Triwulan IV'), { t: 'Jumlah', rs: 2 }], k2],
      baris: baris, grup: grup, kaki: [barisJumlah(data, 1)], rata: ['l'], lebar: [44] };
  }
  function juaraMandiri(u, s, ref) {
    var I = s.I, LBL = ['Juara 1', 'Juara 2', 'Juara 3', 'Harapan', 'Favorit/ Apresiasi', 'Peserta'];
    var baris = fakultas(s, ref).map(function (fk) {
      var a = nol(18); s.mandiri.forEach(function (r) { if (r[I.fakultas] === fk) a[TINGKAT.indexOf(r[I.tingkat]) * 6 + KELOMPOK.indexOf(r[I.kelompok])]++; });
      return [namaFak(fk, ref)].concat(a, [jumlah(a)]);
    });
    var kaki = barisJumlah(baris, 1), poin = [], total = 0, bobot = u.bobot || {}, mhs = (u.parameter && u.parameter.mhs_aktif) || 0;
    TINGKAT.forEach(function (t, ti) { KELOMPOK.forEach(function (k, ki) { var n = kaki[1 + ti * 6 + ki], b = (bobot[t] && bobot[t][k]) || 0; if (!n && !b) return; total += n * b; poin.push([t, k === 'Apresiasi' ? 'Favorit/Apresiasi' : k, n, b, bulat(n * b)]); }); });
    return { kepala: [[{ t: 'Fakultas', rs: 2 }, { t: 'Regional', cs: 6 }, { t: 'Nasional', cs: 6 }, { t: 'Internasional', cs: 6 }, { t: 'Jumlah', rs: 2 }], LBL.concat(LBL, LBL).map(function (x) { return { t: x }; })],
      baris: baris, kaki: [kaki], rata: ['l'], lebar: [44],
      tambahan: { judul: 'Perhitungan Poin dan Angka Capaian', kepala: [[{ t: 'Tingkat' }, { t: 'Capaian' }, { t: 'Jumlah (n)' }, { t: 'Bobot (k)' }, { t: 'Poin (n × k)' }]], baris: poin,
        kaki: [['Jumlah poin (Σ n × k)', '', '', '', bulat(total)], ['Jumlah mahasiswa aktif (t)', '', '', '', mhs], ['Angka capaian (Σ n × k ÷ t × 100%)', '', '', '', mhs ? bulat(total / mhs * 100, 3) + '%' : 'Isi jumlah mahasiswa aktif di Pengaturan']],
        rata: ['l', 'l', 'r', 'r', 'r'], lebar: [20, 22, 14, 14, 16] },
      angka: { poin: bulat(total), mhs: mhs, capaian: mhs ? total / mhs : 0 } };
  }
  function jenisDikti(s) { var j = PILIHAN.jenis_dikti.slice(), ada = {}; j.forEach(function (x) { ada[x] = 1; }); s.dikti.forEach(function (r) { var x = r[s.J.jenis]; if (!ada[x]) { ada[x] = 1; j.push(x); } }); return j; }
  function dikti(u, s, ref) {
    var J = s.J, jenis = jenisDikti(s), baris = fakultas(s, ref).map(function (fk) {
      var a = nol(jenis.length); s.dikti.forEach(function (r) { if (r[J.fakultas] === fk) a[jenis.indexOf(r[J.jenis])]++; });
      return [namaFak(fk, ref)].concat(a, [jumlah(a)]);
    });
    return { kepala: [[{ t: 'Fakultas' }].concat(jenis.map(function (x) { return { t: x }; }), [{ t: 'Jumlah' }])], baris: baris, kaki: [barisJumlah(baris, 1)], rata: ['l'], lebar: [44] };
  }
  function rincianDikti(u, s, ref) {
    var J = s.J, jenis = jenisDikti(s), baris = [], grup = [];
    fakultas(s, ref).forEach(function (fk) {
      var rows = s.dikti.filter(function (r) { return r[J.fakultas] === fk; }); if (!rows.length) return;
      grup.push(baris.length); baris.push([namaFak(fk, ref), '', '', '', '', '']);
      jenis.forEach(function (j) {
        var a = nol(4), n = 0; rows.forEach(function (r) { if (r[J.jenis] === j) { n++; if (r[J.triwulan]) a[r[J.triwulan] - 1]++; } });
        if (n) baris.push(['   ' + j].concat(a, [n]));
      });
    });
    var data = baris.filter(function (b, i) { return grup.indexOf(i) < 0; });
    return { kepala: [[{ t: 'Fakultas / Jenis Kegiatan', rs: 2 }, kepalaTw('Triwulan'), { t: 'Jumlah', rs: 2 }], ROM.map(function (x) { return { t: x }; })], baris: baris, grup: grup, kaki: [barisJumlah(data, 1)], rata: ['l'], lebar: [48] };
  }
  function mahasiswaDikti(u, s, ref) {
    var J = s.J, baris = [], grup = [], total = 0;
    jenisDikti(s).forEach(function (j) {
      var rows = s.dikti.filter(function (r) { return r[J.jenis] === j; }).sort(function (a, b) { return String(a[J.fakultas]).localeCompare(String(b[J.fakultas])) || String(a[J.nama]).localeCompare(String(b[J.nama])); });
      if (!rows.length) return; grup.push(baris.length); baris.push([j + ' (' + rows.length + ' mahasiswa)', '', '', '', '', '', '', '', '']);
      rows.forEach(function (r, i) { total++; baris.push([i + 1, r[J.nama], r[J.nim], namaFak(r[J.fakultas], ref), r[J.prodi], r[J.no_st], r[J.penyelenggara], tglId(r[J.tgl]), r[J.tautan]]); });
    });
    return { kepala: [[{ t: 'No' }, { t: 'Nama' }, { t: 'NIM' }, { t: 'Fakultas' }, { t: 'Program Studi' }, { t: 'Nomor Surat Tugas' }, { t: 'Penyelenggara' }, { t: 'Tanggal' }, { t: 'Tautan Pemberitaan' }]],
      baris: baris, grup: grup, kaki: [['Jumlah', '', '', '', '', '', '', '', total]], rata: ['c', 'l', 'l', 'l', 'l', 'l', 'l', 'c', 'l'], lebar: [5, 26, 16, 30, 24, 24, 26, 13, 34] };
  }
  function gabungan(u, s, ref) {
    var I = s.I, J = s.J, baris = fakultas(s, ref).map(function (fk) {
      var d = nol(4), m = nol(12), nd = 0, nm = 0;
      s.dikti.forEach(function (r) { if (r[J.fakultas] === fk) { nd++; if (r[J.triwulan]) d[r[J.triwulan] - 1]++; } });
      s.mandiri.forEach(function (r) { if (r[I.fakultas] === fk) { nm++; if (r[I.triwulan]) m[TINGKAT.indexOf(r[I.tingkat]) * 4 + r[I.triwulan] - 1]++; } });
      return [namaFak(fk, ref)].concat(d, m, [nd, nm, nd + nm]);
    });
    return { kepala: [[{ t: 'Fakultas', rs: 3 }, { t: 'Kemendiktisaintek', cs: 4, rs: 2 }, { t: 'Lomba Mandiri', cs: 12 }, { t: 'Jumlah', cs: 2, rs: 2 }, { t: 'Total', rs: 3 }],
      [kepalaTw('Regional'), kepalaTw('Nasional'), kepalaTw('Internasional')], ROM.concat(ROM, ROM, ROM).map(function (x) { return { t: x }; }).concat([{ t: 'Dikti' }, { t: 'Mandiri' }])],
      baris: baris, kaki: [barisJumlah(baris, 1)], rata: ['l'], lebar: [44] };
  }

  /** Susun satu rekap. opsi: { bulan, sampai, fakultas, ref:[{kode,nama}], hari } */
  function susun(id, u, opsi) {
    opsi = opsi || {}; var bln = Number(opsi.bulan) || 0, s = saring(u, { bulan: bln, sampai: opsi.sampai, fakultas: opsi.fakultas }), ref = opsi.ref || [], t, j = JENIS.filter(function (x) { return x.id === id; })[0] || JENIS[0];
    if (id === 'regional') t = rincian(u, s, ref, 'Regional'); else if (id === 'nasional') t = rincian(u, s, ref, 'Nasional'); else if (id === 'internasional') t = rincian(u, s, ref, 'Internasional');
    else if (id === 'mandiri') t = mandiri(u, s, ref); else if (id === 'rincian-mandiri') t = rincianMandiri(u, s, ref); else if (id === 'juara-mandiri') t = juaraMandiri(u, s, ref);
    else if (id === 'dikti') t = dikti(u, s, ref); else if (id === 'rincian-dikti') t = rincianDikti(u, s, ref); else if (id === 'mahasiswa-dikti') t = mahasiswaDikti(u, s, ref); else t = gabungan(u, s, ref);
    var NAMA = { regional: 'REKAP PRESTASI MAHASISWA TINGKAT REGIONAL', nasional: 'REKAP PRESTASI MAHASISWA TINGKAT NASIONAL', internasional: 'REKAP PRESTASI MAHASISWA TINGKAT INTERNASIONAL', mandiri: 'REKAP LOMBA MANDIRI',
      'rincian-mandiri': 'RINCIAN REKAP LOMBA MANDIRI', 'juara-mandiri': 'REKAP JUARA LOMBA MANDIRI', dikti: 'REKAP LOMBA KEMENDIKTISAINTEK', 'rincian-dikti': 'RINCIAN REKAP LOMBA KEMENDIKTISAINTEK',
      'mahasiswa-dikti': 'RINCIAN MAHASISWA LOMBA KEMENDIKTISAINTEK', gabungan: 'REKAP GABUNGAN DATA DUKUNG IKU 3' };
    var ketPeriode = bln ? ' · Bulan ' + BLN_PANJANG[bln - 1] + ' ' + u.tahun : (opsi.sampai ? ' · per ' + tglPanjang(opsi.sampai) : '');
    t.id = id; t.label = j.label; t.judul = NAMA[id] + ' TAHUN ' + u.tahun; t.sub = 'UNIVERSITAS SRIWIJAYA' + ketPeriode;
    var p = u.parameter || {}; t.ttd = { kota: p.kota || 'Indralaya', tanggal: tglPanjang(opsi.sampai || opsi.hari || ''), jabatan: p.ttd_jabatan || '', nama: p.ttd_nama || '', nip: p.ttd_nip || '', unit: '' };
    return t;
  }
  /** Tabel → larik 2D polos (untuk CSV / Google Sheets / XLSX). */
  function keLarik(t) {
    var out = [[t.judul], [t.sub], []], lebar = Math.max.apply(null, t.kepala.map(function (k) { return jumlah(k.map(function (c) { return c.cs || 1; })); }).concat(t.baris.length ? [t.baris[0].length] : [1]));
    var gabung = [], kisi = t.kepala.map(function () { return []; }), mulai = out.length;
    t.kepala.forEach(function (bar, ri) {
      var c = 0;
      bar.forEach(function (sel) {
        while (kisi[ri][c] !== undefined) c++;
        var cs = sel.cs || 1, rs = sel.rs || 1;
        for (var y = 0; y < rs; y++) for (var x = 0; x < cs; x++) { if (kisi[ri + y]) kisi[ri + y][c + x] = y === 0 && x === 0 ? sel.t : ''; }
        if (cs > 1 || rs > 1) gabung.push([mulai + ri, c, mulai + ri + rs - 1, c + cs - 1]);
        c += cs;
      });
    });
    kisi.forEach(function (k) { for (var c = 0; c < lebar; c++) if (k[c] === undefined) k[c] = ''; out.push(k); });
    var awalData = out.length; t.baris.forEach(function (b) { out.push(b.slice()); }); (t.kaki || []).forEach(function (b) { out.push(b.slice()); });
    var akhirData = out.length;
    if (t.tambahan) { out.push([]); out.push([t.tambahan.judul]); t.tambahan.kepala.forEach(function (k) { out.push(k.map(function (c) { return c.t; })); }); t.tambahan.baris.forEach(function (b) { out.push(b.slice()); }); t.tambahan.kaki.forEach(function (b) { out.push(b.slice()); }); }
    if (t.ttd) { out.push([]); var kos = nol(Math.max(0, lebar - 3)).map(function () { return ''; }); out.push(kos.concat([t.ttd.kota + ', ' + t.ttd.tanggal])); out.push(kos.concat([t.ttd.jabatan])); out.push([]); out.push([]); out.push(kos.concat([t.ttd.nama])); if (t.ttd.nip) out.push(kos.concat(['NIP ' + t.ttd.nip])); }
    return { larik: out, gabung: gabung, kepalaMulai: mulai, kepalaAkhir: awalData - 1, dataAkhir: akhirData - 1, lebar: lebar, grup: (t.grup || []).map(function (g) { return awalData + g; }), kakiMulai: awalData + t.baris.length };
  }

  /** Ringkasan dashboard. f: { triwulan, fakultas, sumber:'mandiri'|'dikti'|'gabungan' } */
  function ringkas(u, f, ref) {
    f = f || {}; var s = saring(u, f), I = s.I, J = s.J, sumber = f.sumber || 'gabungan', pakaiM = sumber !== 'dikti', pakaiD = sumber !== 'mandiri';
    var nm = s.mandiri.length, nd = s.dikti.length, juara = 0, poin = 0, ting = { Regional: 0, Nasional: 0, Internasional: 0 }, kel = {}, tw = [[0, 0], [0, 0], [0, 0], [0, 0]], fak = {};
    KELOMPOK.forEach(function (k) { kel[k] = 0; });
    s.mandiri.forEach(function (r) {
      poin += r[I.poin] || 0; if (/^Juara/.test(r[I.kelompok])) juara++;
      ting[r[I.tingkat]]++; kel[r[I.kelompok]]++; if (r[I.triwulan]) tw[r[I.triwulan] - 1][0]++;
      (fak[r[I.fakultas]] = fak[r[I.fakultas]] || [0, 0])[0]++;
    });
    s.dikti.forEach(function (r) { if (r[J.triwulan]) tw[r[J.triwulan] - 1][1]++; (fak[r[J.fakultas]] = fak[r[J.fakultas]] || [0, 0])[1]++; });
    var mhs = (u.parameter && u.parameter.mhs_aktif) || 0;
    return { total: (pakaiM ? nm : 0) + (pakaiD ? nd : 0), mandiri: nm, dikti: nd, juara: juara, poin: bulat(poin), capaian: mhs ? poin / mhs : 0, mhs: mhs, tingkat: ting, kelompok: kel, triwulan: tw,
      fakultas: fakultas(s, ref).map(function (k) { var a = fak[k] || [0, 0]; return { kode: k, nama: namaFak(k, ref), mandiri: a[0], dikti: a[1], total: (pakaiM ? a[0] : 0) + (pakaiD ? a[1] : 0) }; }), pakaiM: pakaiM, pakaiD: pakaiD };
  }
  /** Agregat per mahasiswa untuk pencarian kandidat. */
  function perMahasiswa(u, ref) {
    var I = idx(u.kolom), m = {};
    u.mandiri.forEach(function (r) {
      var k = r[I.nim] || r[I.nama], o = m[k] = m[k] || { nim: r[I.nim], nama: r[I.nama], kode: r[I.fakultas], fakultas: namaFak(r[I.fakultas], ref), prodi: r[I.prodi], n: 0, poin: 0, tingkat: {}, bidang: {}, terbaik: 0, daftar: [] };
      o.n++; o.poin += r[I.poin] || 0; o.tingkat[r[I.tingkat]] = 1; if (r[I.kategori]) o.bidang[r[I.kategori]] = 1; o.terbaik = Math.max(o.terbaik, TINGKAT.indexOf(r[I.tingkat]));
      o.daftar.push({ kegiatan: r[I.kegiatan], capaian: r[I.capaian], tingkat: r[I.tingkat], tgl: r[I.tgl] });
    });
    return Object.keys(m).map(function (k) { var o = m[k]; o.poin = bulat(o.poin); o.tingkat = Object.keys(o.tingkat); o.bidang = Object.keys(o.bidang); return o; }).sort(function (a, b) { return b.poin - a.poin || b.n - a.n; });
  }
  return { JENIS: JENIS, susun: susun, keLarik: keLarik, ringkas: ringkas, saring: saring, perMahasiswa: perMahasiswa, tglId: tglId, tglPanjang: tglPanjang, bulat: bulat, ROM: ROM, BLN: BLN, BLN_PANJANG: BLN_PANJANG };
})();
