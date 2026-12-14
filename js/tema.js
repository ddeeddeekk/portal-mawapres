/* tema.js — Mesin tema: menghitung seluruh variabel CSS dari { gaya, utama, aksen }.
   Dimuat SINKRON di <head> (sebelum cat pertama) agar tema tersimpan langsung tampil tanpa berkedip.
   Kontras teks dijaga otomatis (WCAG): warna yang dipilih admin disesuaikan bila teksnya akan sulit dibaca. */
'use strict';
var Tema = (function () {
  var KUNCI = 'pb_tema', AWAL = { gaya: 'kaca', utama: '#1F6FD0', aksen: '#FFC83D', tabel: 'standar' }, GAYA = ['kaca', 'terang', 'gelap'];
  var KLASIK = { utama: '#245CE8', aksen: '#FFC83D' };          // warna asli versi "terang": CSS bawaan dipakai apa adanya
  var kini = '', daftar = [];

  /* ---------- matematika warna ---------- */
  function hex2rgb(h) { h = String(h).replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function rgb2hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase(); }
  function rgb2hsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2, d = mx - mn;
    if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    h = ((h % 360) + 360) % 360; var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }
  function hsl(h, s, l) { return rgb2hex(hsl2rgb(h, s, l)); }
  function lum(c) { var a = c.map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }
  function kontras(a, b) { var x = lum(typeof a === 'string' ? hex2rgb(a) : a), y = lum(typeof b === 'string' ? hex2rgb(b) : b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function klem(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rgba(hex, a) { var c = hex2rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  /** Warna dengan hue & saturasi tertentu yang luminans relatifnya = target (pencarian biner pada lightness). */
  function denganLum(h, s, t) { var lo = 0, hi = 1; for (var i = 0; i < 26; i++) { var m = (lo + hi) / 2; if (lum(hsl2rgb(h, s, m)) < t) lo = m; else hi = m; } return hsl(h, s, (lo + hi) / 2); }
  /** Teks terbaca di atas latar bg: putih atau biru-tua, mana yang kontrasnya lebih besar. */
  function teksDi(bg) { var c = hex2rgb(bg); return kontras(c, [255, 255, 255]) >= kontras(c, [7, 30, 69]) ? '#FFFFFF' : '#071E45'; }
  /** Gelapkan sampai teks putih di atasnya memenuhi kontras minimum. */
  function gelapkanSampai(hex, min) { var f = rgb2hsl(hex2rgb(hex)), l = f[2]; while (kontras(hsl2rgb(f[0], f[1], l), [255, 255, 255]) < min && l > .04) l -= .01; return hsl(f[0], f[1], l); }
  /** Dekatkan teks sekunder ke putih sampai kontras ≥ min terhadap latar. */
  function terangSampai(h, s, latar, min) { for (var t = .6; t <= .98; t += .02) { var c = denganLum(h, s, t); if (kontras(c, latar) >= min) return c; } return '#FFFFFF'; }
  function gelapSampai(h, s, latar, min) { for (var l = .45; l >= .12; l -= .02) { var c = hsl(h, s, l); if (kontras(c, latar) >= min) return c; } return hsl(h, s, .12); }

  function bersih(c) {
    c = c || {}; var hx = /^#[0-9A-Fa-f]{6}$/;
    return { gaya: GAYA.indexOf(c.gaya) > -1 ? c.gaya : AWAL.gaya, utama: hx.test(c.utama) ? String(c.utama).toUpperCase() : AWAL.utama, aksen: hx.test(c.aksen) ? String(c.aksen).toUpperCase() : AWAL.aksen, tabel: c.tabel === 'fakultas' ? 'fakultas' : 'standar' };
  }

  /** Hitung peta variabel CSS untuk satu konfigurasi. */
  function bangun(cfg) {
    var c = bersih(cfg), v = {}, fu = rgb2hsl(hex2rgb(c.utama)), h = fu[0], s0 = fu[1], fa = rgb2hsl(hex2rgb(c.aksen));
    // aksen: sama di semua gaya
    v['--accent'] = c.aksen; v['--accent-c'] = hsl(fa[0], Math.max(.6, fa[1]), .92); v['--on-accent-c'] = hsl(fa[0], Math.min(.8, fa[1]), .11); v['--on-accent'] = teksDi(c.aksen);
    v['--primary-c'] = hsl(h, klem(s0, .5, 1), .92); v['--on-primary-c'] = hsl(h, klem(s0, .4, .9), .12);

    if (c.gaya === 'terang') {
      if (c.utama === KLASIK.utama && c.aksen === KLASIK.aksen) return {};      // tampilan asli
      var p = gelapkanSampai(c.utama, 4.6), fp = rgb2hsl(hex2rgb(p));
      v['--primary'] = p; v['--brand'] = c.utama; v['--deep'] = hsl(fp[0], fp[1], Math.max(.12, fp[2] - .1)); v['--on-primary'] = '#FFFFFF'; v['--tautan'] = p;
      v['--bg'] = hsl(h, 1, .982); v['--subtle'] = hsl(h, .3, .955); v['--line'] = hsl(h, .55, .91); v['--ink'] = hsl(h, .4, .18);
      v['--muted'] = gelapSampai(h, .19, v['--bg'], 4.8);
      v['--ring'] = rgba(p, .22); v['--sh-up'] = '0 6px 18px ' + rgba(p, .14);
      return v;
    }

    var kaca = c.gaya === 'kaca', sat = s0 < .1 ? s0 : kaca ? klem(s0, .55, .85) : klem(s0 * .5, .15, .35);
    var tintaP = s0 < .1 ? s0 : 1;
    v['--on-primary'] = '#071E45';
    if (kaca) {
      var bgA = denganLum(h, sat, .125), bgB = denganLum(h, sat, .068), pA = denganLum(h, sat, .150), pB = denganLum(h, sat, .118), deep = denganLum(h, sat, .040);
      v['--bg'] = bgB; v['--latar'] = 'linear-gradient(160deg,' + bgA + ',' + bgB + ')';
      v['--surface'] = denganLum(h, sat, .135); v['--panel'] = 'linear-gradient(180deg,' + pA + ',' + pB + ')';
      v['--subtle'] = denganLum(h, sat, .085); v['--deep'] = deep; v['--hero-a'] = pA; v['--hero-b'] = deep;
      v['--ink'] = '#FFFFFF'; v['--muted'] = terangSampai(h, .7, pA, 4.5); v['--line'] = 'rgba(255,255,255,.22)'; v['--brilian'] = 'rgba(255,255,255,.28)';
      v['--sh'] = '0 2px 10px rgba(3,20,52,.28)'; v['--sh-up'] = '0 10px 26px rgba(3,20,52,.38)'; v['--sh-modal'] = '0 22px 56px rgba(2,12,34,.6)';
      v['--tema-meta'] = bgA;
    } else {
      var latar = denganLum(h, sat, .008), perm = denganLum(h, sat, .017);
      v['--bg'] = latar; v['--latar'] = latar; v['--surface'] = perm; v['--panel'] = perm; v['--subtle'] = denganLum(h, sat, .034);
      v['--deep'] = denganLum(h, sat, .012); v['--hero-a'] = denganLum(h, sat, .036); v['--hero-b'] = v['--deep'];
      v['--ink'] = '#F1F5FB'; v['--muted'] = terangSampai(h, .25, perm, 6); v['--line'] = 'rgba(255,255,255,.14)'; v['--brilian'] = 'rgba(255,255,255,.12)';
      v['--sh'] = '0 2px 8px rgba(0,0,0,.4)'; v['--sh-up'] = '0 10px 26px rgba(0,0,0,.5)'; v['--sh-modal'] = '0 22px 56px rgba(0,0,0,.7)';
      v['--tema-meta'] = latar;
    }
    var pr = denganLum(h, tintaP, .40); v['--primary'] = pr; v['--brand'] = pr; v['--on-primary'] = teksDi(pr);
    v['--tautan'] = denganLum(h, .9, kaca ? .86 : .6); v['--ring'] = rgba(pr, .4);
    return v;
  }

  /** Terapkan ke dokumen. simpan=false → pratinjau saja (tidak disimpan di perangkat). */
  function terapkan(cfg, simpan) {
    var c = bersih(cfg), kunci = JSON.stringify(c), el = document.documentElement;
    if (kunci !== kini) {
      daftar.forEach(function (k) { el.style.removeProperty(k); });
      var v = bangun(c), meta = v['--tema-meta']; delete v['--tema-meta'];
      Object.keys(v).forEach(function (k) { el.style.setProperty(k, v[k]); }); daftar = Object.keys(v);
      el.setAttribute('data-gaya', c.gaya); if (c.gaya === 'terang') el.removeAttribute('data-dk'); else el.setAttribute('data-dk', '');
      el.style.colorScheme = c.gaya === 'terang' ? 'light' : 'dark';
      var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', meta || v['--primary'] || KLASIK.utama);
      kini = kunci;
    }
    if (simpan !== false) { try { localStorage.setItem(KUNCI, kunci); } catch (e) { } }
    return c;
  }
  /** Kembali ke tema yang tersimpan di perangkat (membatalkan pratinjau). */
  function pulihkan() { var d = null; try { d = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { } return terapkan(d || AWAL, false); }

  pulihkan();                                                   // jalan seketika saat berkas dimuat (di <head>)
  return { AWAL: AWAL, bersih: bersih, bangun: bangun, terapkan: terapkan, pulihkan: pulihkan, kontras: kontras, teksDi: teksDi, hex2rgb: hex2rgb, saatIni: function () { return kini ? JSON.parse(kini) : AWAL; } };
})();
