/* berkas.js — Ekspor & impor di peramban tanpa pustaka luar: penulis/pembaca Excel (.xlsx), CSV, dan cetak PDF resmi ber-QR.
   Semuanya berjalan lokal, jadi ekspor terasa instan (0 panggilan server). */
'use strict';
var Zip = (function () {
  var tabel = null;
  function crc32(u8) { if (!tabel) { tabel = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tabel[n] = c >>> 0; } } var crc = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) crc = tabel[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0; }
  /** Buat arsip ZIP tanpa kompresi dari { nama: teks }. */
  function buat(berkas) {
    var enc = new TextEncoder(), bagian = [], pusat = [], ofs = 0;
    Object.keys(berkas).forEach(function (nama) {
      var isi = enc.encode(berkas[nama]), nm = enc.encode(nama), crc = crc32(isi), lok = new DataView(new ArrayBuffer(30));
      lok.setUint32(0, 0x04034b50, true); lok.setUint16(4, 20, true); lok.setUint16(6, 0x0800, true); lok.setUint16(8, 0, true); lok.setUint16(10, 0, true); lok.setUint16(12, 0x21, true);
      lok.setUint32(14, crc, true); lok.setUint32(18, isi.length, true); lok.setUint32(22, isi.length, true); lok.setUint16(26, nm.length, true); lok.setUint16(28, 0, true);
      var cen = new DataView(new ArrayBuffer(46)); cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true); cen.setUint16(12, 0, true); cen.setUint16(14, 0x21, true);
      cen.setUint32(16, crc, true); cen.setUint32(20, isi.length, true); cen.setUint32(24, isi.length, true); cen.setUint16(28, nm.length, true); cen.setUint32(42, ofs, true);
      bagian.push(lok.buffer, nm, isi); pusat.push(cen.buffer, nm); ofs += 30 + nm.length + isi.length;
    });
    var ukuranPusat = pusat.reduce(function (s, b) { return s + (b.byteLength || b.length); }, 0), akhir = new DataView(new ArrayBuffer(22)), n = Object.keys(berkas).length;
    akhir.setUint32(0, 0x06054b50, true); akhir.setUint16(8, n, true); akhir.setUint16(10, n, true); akhir.setUint32(12, ukuranPusat, true); akhir.setUint32(16, ofs, true);
    return new Blob(bagian.concat(pusat, [akhir.buffer]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  /** Baca arsip ZIP → { nama: teks } (hanya berkas yang lolos saring). */
  function baca(buf, saring) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), i = buf.byteLength - 22, dec = new TextDecoder();
    while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) return Promise.reject(new Error('Berkas bukan Excel (.xlsx) yang valid.'));
    var n = dv.getUint16(i + 10, true), p = dv.getUint32(i + 16, true), janji = [], out = {};
    for (var k = 0; k < n; k++) {
      var metode = dv.getUint16(p + 10, true), uk = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true), nama = dec.decode(u8.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      if (saring && !saring(nama)) continue;
      var mulai = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u8.subarray(mulai, mulai + uk);
      (function (nama, data, metode) {
        if (metode === 0) out[nama] = dec.decode(data);
        else if (metode === 8) {
          if (!window.DecompressionStream) throw new Error('Peramban ini belum bisa membaca .xlsx. Simpan sebagai CSV atau tempel dari Excel.');
          janji.push(new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text().then(function (t) { out[nama] = t; }));
        }
      })(nama, data, metode);
    }
    return Promise.all(janji).then(function () { return out; });
  }
  return { buat: buat, baca: baca };
})();

var Xlsx = (function () {
  function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function kol(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  var GAYA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="12"/><name val="Arial"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDBE1FF"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF8A94AE"/></left><right style="thin"><color rgb="FF8A94AE"/></right><top style="thin"><color rgb="FF8A94AE"/></top><bottom style="thin"><color rgb="FF8A94AE"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>';
  function lembarXml(l) {
    var larik = l.larik, grup = {}; (l.grup || []).forEach(function (g) { grup[g] = 1; });
    var lebar = l.lebarKolom || [], cols = '', n = l.lebar || Math.max.apply(null, larik.map(function (r) { return r.length; }).concat([1]));
    for (var c = 0; c < n; c++) cols += '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + (lebar[c] || (c === 0 ? 34 : 11)) + '" customWidth="1"/>';
    var rows = larik.map(function (r, ri) {
      var gaya = ri < 2 ? 1 : (l.kepalaMulai != null && ri >= l.kepalaMulai && ri <= l.kepalaAkhir) ? 2 : (l.kakiMulai != null && ri >= l.kakiMulai && ri <= l.dataAkhir) || grup[ri] ? 4 : (l.dataAkhir != null && ri > l.kepalaAkhir && ri <= l.dataAkhir) ? 3 : (ri > (l.dataAkhir || 0) ? 5 : 0);
      var sel = '', panjang = gaya >= 2 && gaya <= 4 ? n : r.length;
      for (var c = 0; c < panjang; c++) { var v = r[c], ref = kol(c) + (ri + 1); if (v === '' || v == null) { if (gaya >= 2 && gaya <= 4) sel += '<c r="' + ref + '" s="' + gaya + '"/>'; continue; }
        sel += typeof v === 'number' && isFinite(v) ? '<c r="' + ref + '" s="' + gaya + '"><v>' + v + '</v></c>' : '<c r="' + ref + '" s="' + gaya + '" t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; }
      return '<row r="' + (ri + 1) + '">' + sel + '</row>';
    }).join('');
    var mg = (l.gabung || []).map(function (g) { return '<mergeCell ref="' + kol(g[1]) + (g[0] + 1) + ':' + kol(g[3]) + (g[2] + 1) + '"/>'; }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + (l.kepalaAkhir != null ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + (l.kepalaAkhir + 1) + '" topLeftCell="A' + (l.kepalaAkhir + 2) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '') +
      '<cols>' + cols + '</cols><sheetData>' + rows + '</sheetData>' + (mg ? '<mergeCells count="' + (l.gabung || []).length + '">' + mg + '</mergeCells>' : '') + '<pageSetup orientation="landscape" paperSize="9" fitToHeight="0"/></worksheet>';
  }
  /** lembar: [{ nama, larik, gabung, kepalaMulai, kepalaAkhir, kakiMulai, dataAkhir, grup, lebar, lebarKolom }] → Blob .xlsx */
  function buat(lembar) {
    var f = {}, nama = {}, sheets = '', rels = '', tipe = '';
    lembar.forEach(function (l, i) {
      var n = String(l.nama || 'Lembar ' + (i + 1)).replace(/[\[\]*?:\/\\]/g, ' ').slice(0, 31), dasar = n, k = 2; while (nama[n.toLowerCase()]) n = dasar.slice(0, 28) + ' ' + (k++); nama[n.toLowerCase()] = 1;
      f['xl/worksheets/sheet' + (i + 1) + '.xml'] = lembarXml(l);
      sheets += '<sheet name="' + x(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; rels += '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
      tipe += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    });
    var urut = {};
    urut['[Content_Types].xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + tipe + '</Types>';
    urut['_rels/.rels'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    urut['xl/workbook.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets + '</sheets></workbook>';
    urut['xl/_rels/workbook.xml.rels'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels + '<Relationship Id="rId' + (lembar.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    urut['xl/styles.xml'] = GAYA; Object.keys(f).forEach(function (k) { urut[k] = f[k]; });
    return Zip.buat(urut);
  }
  /** Baca .xlsx → { lembar: [{ nama, baris: [[teks]] }] }. Tanggal Excel diubah ke yyyy-mm-dd. */
  function baca(buf) {
    return Zip.baca(buf, function (n) { return /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|worksheets\/[^\/]+\.xml)$/.test(n); }).then(function (z) {
      var P = new DOMParser(), xml = function (s) { return P.parseFromString(s, 'application/xml'); }, tag = function (e, n) { return Array.prototype.slice.call(e.getElementsByTagName(n)); };
      var ss = z['xl/sharedStrings.xml'] ? tag(xml(z['xl/sharedStrings.xml']), 'si').map(function (si) { return tag(si, 't').filter(function (t) { return t.parentNode.nodeName !== 'rPh'; }).map(function (t) { return t.textContent; }).join(''); }) : [];
      var tglXf = {};
      if (z['xl/styles.xml']) { var st = xml(z['xl/styles.xml']), khusus = {}; tag(st, 'numFmt').forEach(function (n) { if (/[dy]/i.test(String(n.getAttribute('formatCode')).replace(/\[[^\]]*\]|"[^"]*"/g, ''))) khusus[n.getAttribute('numFmtId')] = 1; });
        var cx = tag(st, 'cellXfs')[0]; if (cx) tag(cx, 'xf').forEach(function (xf, i) { var id = +xf.getAttribute('numFmtId'); if ((id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58) || khusus[id]) tglXf[i] = 1; }); }
      var rel = {}; if (z['xl/_rels/workbook.xml.rels']) tag(xml(z['xl/_rels/workbook.xml.rels']), 'Relationship').forEach(function (r) { rel[r.getAttribute('Id')] = r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/'); });
      var lembar = [];
      tag(xml(z['xl/workbook.xml']), 'sheet').forEach(function (s) {
        var jalur = rel[s.getAttribute('r:id')] || rel[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')], isi = z[jalur]; if (!isi) return;
        var baris = [];
        tag(xml(isi), 'row').forEach(function (row) {
          var r = +row.getAttribute('r') - 1, b = [];
          tag(row, 'c').forEach(function (c) {
            var ref = c.getAttribute('r') || '', huruf = ref.replace(/\d/g, ''), ci = 0; for (var i = 0; i < huruf.length; i++) ci = ci * 26 + huruf.charCodeAt(i) - 64; ci--;
            var t = c.getAttribute('t'), v = tag(c, 'v')[0], nilai = v ? v.textContent : '';
            if (t === 's') nilai = ss[+nilai] || ''; else if (t === 'inlineStr') nilai = tag(c, 't').map(function (x) { return x.textContent; }).join('');
            else if (nilai !== '' && tglXf[+c.getAttribute('s')] && !isNaN(nilai)) { var d = new Date(Math.round((Number(nilai) - 25569) * 86400000)); nilai = d.toISOString().slice(0, 10); }
            else if (nilai !== '' && !t && /^\d+\.\d{6,}$/.test(nilai)) nilai = String(Math.round(Number(nilai) * 1e6) / 1e6);
            if (ci >= 0 && ci < 80) b[ci] = String(nilai).trim();
          });
          for (var k = 0; k < b.length; k++) if (b[k] === undefined) b[k] = '';
          baris[isNaN(r) ? baris.length : r] = b;
        });
        for (var k = 0; k < baris.length; k++) if (!baris[k]) baris[k] = [];
        lembar.push({ nama: s.getAttribute('name'), baris: baris });
      });
      return { lembar: lembar };
    });
  }
  return { buat: buat, baca: baca };
})();

var Csv = {
  /** Larik 2D → Blob CSV (pemisah titik koma + BOM agar langsung rapi di Excel berbahasa Indonesia). */
  buat: function (larik) { return new Blob(['﻿' + larik.map(function (r) { return r.map(function (v) { v = v == null ? '' : String(v); return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }); },
  /** Teks CSV/TSV (pemisah dideteksi: tab, titik koma, koma) → [[teks]] */
  urai: function (teks) {
    teks = String(teks || '').replace(/^﻿/, ''); var awal = teks.slice(0, 4000), p = (awal.match(/\t/g) || []).length >= (awal.match(/;/g) || []).length && /\t/.test(awal) ? '\t' : (awal.match(/;/g) || []).length > (awal.match(/,/g) || []).length ? ';' : ',';
    var out = [], b = [], s = '', q = false;
    for (var i = 0; i < teks.length; i++) { var c = teks[i];
      if (q) { if (c === '"') { if (teks[i + 1] === '"') { s += '"'; i++; } else q = false; } else s += c; }
      else if (c === '"' && s === '') q = true; else if (c === p) { b.push(s.trim()); s = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; b.push(s.trim()); out.push(b); b = []; s = ''; } else s += c; }
    if (s !== '' || b.length) { b.push(s.trim()); out.push(b); }
    return out;
  }
};
/** Baca berkas tabular unggahan (.xlsx / .csv / .txt) → { lembar: [{ nama, baris }] } */
function bacaTabular(file) {
  if (/\.xlsx$/i.test(file.name)) return file.arrayBuffer().then(Xlsx.baca);
  if (/\.xls$/i.test(file.name)) return Promise.reject(new Error('Format .xls lama belum didukung. Buka di Excel lalu Simpan Sebagai .xlsx atau .csv.'));
  return file.text().then(function (t) { return { lembar: [{ nama: file.name.replace(/\.\w+$/, ''), baris: Csv.urai(t) }] }; });
}

/* ============================== cetak PDF resmi ber-QR ============================== */
var Cetak = {
  tabelHtml: function (t) {
    var grup = {}; (t.grup || []).forEach(function (g) { grup[g] = 1; }); var rata = t.rata || [], n = t.baris.length ? t.baris[0].length : 1;
    var sel = function (v, i, tag) { var r = rata[i] || (typeof v === 'number' ? 'r' : i === 0 ? 'l' : 'r'); return '<' + tag + (r !== 'l' ? ' class="' + r + '"' : '') + '>' + (v === 0 ? '0' : esc(v == null ? '' : typeof v === 'number' ? angka(v) : v)) + '</' + tag + '>'; };
    return '<table><thead>' + t.kepala.map(function (bar) { return '<tr>' + bar.map(function (c) { return '<th' + (c.cs ? ' colspan="' + c.cs + '"' : '') + (c.rs ? ' rowspan="' + c.rs + '"' : '') + '>' + esc(c.t) + '</th>'; }).join('') + '</tr>'; }).join('') + '</thead><tbody>' +
      t.baris.map(function (b, i) { return grup[i] ? '<tr class="grup"><td colspan="' + n + '">' + esc(b[0]) + '</td></tr>' : '<tr>' + b.map(function (v, j) { return sel(v, j, 'td'); }).join('') + '</tr>'; }).join('') + '</tbody><tfoot>' + (t.kaki || []).map(function (b) { return '<tr>' + b.map(function (v, j) { return sel(v, j, 'td'); }).join('') + '</tr>'; }).join('') + '</tfoot></table>';
  },
  /** Cetak dokumen: { judul, sub, tabel:[t], ttd, kode } — QR berisi tautan verifikasi keaslian. */
  dokumen: function (o) {
    var el = $('#cetak'), url = location.origin + location.pathname + '#/cek/' + (o.kode || '');
    var isi = '<h1>' + esc(o.judul) + '</h1><h2>' + esc(o.sub || '') + '</h2>' + o.tabel.map(function (t) { return (t.judulKecil ? '<p style="font-weight:700;margin-top:8pt">' + esc(t.judulKecil) + '</p>' : '') + Cetak.tabelHtml(t); }).join('');
    var t = o.ttd || {};
    isi += '<div class="ttd"><div class="qr">' + (o.kode ? QR.svg(url, 84) + '<div><b>Verifikasi keaslian dokumen</b><br>Pindai kode QR atau buka<br>' + esc(url) + '<br>Kode: <b>' + esc(o.kode) + '</b> · dicetak ' + esc(tglWaktu(o.dibuat || '')) + '</div>' : '') + '</div>' +
      '<div class="kanan">' + esc((t.kota || 'Indralaya') + ', ' + (t.tanggal || '')) + '<br>' + esc(t.jabatan || '') + (t.unit ? '<br>' + esc(t.unit) : '') + '<br><br><br><br><b>' + esc(t.nama || '') + '</b>' + (t.nip ? '<br>NIP ' + esc(t.nip) : '') + '</div></div>';
    el.innerHTML = isi; setTimeout(function () { window.print(); }, 60);
  }
};
