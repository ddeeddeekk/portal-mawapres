/**
 * Config.gs — Konstanta bersama: skema tabel, peran, pilihan form, bobot awal, referensi, template notifikasi.
 * Berkas ini MURNI (tanpa layanan Google) sehingga dipakai juga oleh mode demo di peramban.
 */
var APP = { NAMA: 'Portal Mahasiswa Berprestasi', LEMBAGA: 'Universitas Sriwijaya', UNIT: 'Direktorat Kemahasiswaan', TZ: 'Asia/Jakarta', VERSI: '1.0.1' };

/** Peran: SA Superadmin · AD Admin · PT Petugas · MH Mahasiswa */
var PERAN = { SA: 'Superadmin', AD: 'Admin', PT: 'Petugas', MH: 'Mahasiswa' };

/** Skema tabel (nama tab → kolom). Semua kolom diformat teks agar NIM/NIK/No. HP tidak kehilangan nol di depan. */
var SKEMA = {
  Users: ['email', 'nama', 'peran', 'aktif', 'dibuat_oleh', 'dibuat', 'wa'],
  Mahasiswa: ['nim', 'nama', 'email', 'wa', 'fakultas', 'prodi', 'jenjang', 'status', 'daftar', 'status_wa', 'opt_out', 'foto_id', 'foto_asli_id', 'foto_diubah'],
  OTP_Log: ['id', 'nim', 'wa', 'hash', 'tujuan', 'kirim', 'kedaluwarsa', 'percobaan', 'status'],
  Referensi_Fakultas_Prodi: ['id', 'fakultas', 'kode', 'kode_nim', 'prodi', 'jenjang', 'aktif'],
  Prestasi: ['id', 'nim', 'sumber', 'jenis_peserta', 'no_reg', 'nama', 'prodi', 'jenjang', 'fakultas', 'nik', 'wa',
    'dosen', 'nidn', 'kategori_kegiatan', 'bentuk', 'kategori_lomba', 'sumber_dana', 'jml_negara', 'jml_pt',
    'judul', 'kegiatan', 'penyelenggara', 'cabang', 'lokasi', 'tahun', 'jml_peserta', 'capaian', 'tgl_mulai', 'tgl_selesai',
    'f_rekening', 'rek_no', 'rek_nama', 'rek_bank', 'f_sertifikat', 'tgl_sertifikat', 'url_penyelenggara', 'url_medsos',
    'f_foto', 'f_undangan', 'jenis_st', 'f_st', 'jenis_sk', 'f_sk', 'no_sk', 'tgl_sk',
    'tingkat', 'triwulan', 'bulan', 'poin', 'status', 'catatan', 'verif_oleh', 'verif_pada', 'setuju_oleh', 'setuju_pada',
    'publik', 'diajukan', 'diubah', 'ingat_pada', 'kunci_impor', 'pernyataan'],
  Prestasi_Anggota: ['id', 'prestasi_id', 'peran', 'nama', 'nim', 'prodi', 'fakultas', 'nik', 'wa'],
  Diktisaintek: ['id', 'jenis', 'nama', 'nim', 'fakultas', 'prodi', 'no_st', 'penyelenggara', 'tgl', 'tautan', 'triwulan', 'tahun', 'kunci_impor', 'dibuat', 'oleh'],
  Kategori_Lomba: ['id', 'nama', 'aktif'],
  Bobot_Poin: ['id', 'periode', 'tingkat', 'capaian', 'bobot'],
  Parameter: ['id', 'mhs_aktif', 'ttd_nama', 'ttd_jabatan', 'ttd_nip', 'kota'],
  Kompetisi: ['id', 'judul', 'jenis', 'penyelenggara', 'deadline', 'deskripsi', 'tautan', 'poster', 'tayang', 'dibuat', 'oleh'],
  Kandidat: ['id', 'nim', 'nama', 'fakultas', 'prodi', 'jenis', 'periode', 'catatan', 'oleh', 'dibuat'],
  Antrean_Notifikasi: ['id', 'kanal', 'tujuan', 'nama', 'subjek', 'pesan', 'event', 'ref', 'status', 'coba', 'respon', 'dibuat', 'dikirim'],
  Log_Aktivitas: ['id', 'waktu', 'pengguna', 'peran', 'aksi', 'objek', 'detail'],
  Pengaturan: ['id', 'nilai'],
  Dokumen: ['id', 'jenis', 'judul', 'ringkasan', 'oleh', 'dibuat', 'tanda'],
  Pengaturan_AI: ['ID_AI', 'Penyedia', 'Model', 'Urutan_Prioritas', 'Status_Aktif', 'Pemakaian_Hari_Ini', 'Batas_Harian_Catatan',
    'Jenis_API', 'Endpoint', 'Tanggal_Pemakaian', 'Total_Berhasil', 'Total_Gagal', 'Rata_ms', 'Terakhir_Error', 'Diperbarui']
};
/** Kolom kunci per tabel (bawaan: id). */
var KUNCI = { Users: 'email', Mahasiswa: 'nim', Pengaturan_AI: 'ID_AI' };
/** Tabel yang hanya ditambah di ujung (tidak dimuat ke memori saat menulis). */
var TABEL_BUNTUT = { Log_Aktivitas: 1 };

var PILIHAN = {
  jenis_peserta: ['Individu', 'Kelompok'],
  kategori_kegiatan: ['Provinsi/Wilayah', 'Nasional', 'Internasional'],
  bentuk: ['Daring', 'Luring', 'Hibrida'],
  sumber_dana: ['Unsri', 'Kemendikbudristek'],
  jml_negara: ['Kurang dari 5 negara', '5 negara atau lebih'],
  jml_pt: ['Kurang dari 10 PT', '10 PT atau lebih'],
  capaian: ['Juara 1', 'Juara 2', 'Juara 3', 'Harapan 1', 'Harapan 2', 'Harapan 3', 'Apresiasi Kejuaraan/Juara Umum'],
  jenis_st: ['Rektor', 'Dekan'],
  jenis_sk: ['SK Dekan', 'SK Rektor'],
  jenis_kompetisi: ['Lomba', 'Beasiswa', 'Penghargaan', 'Pelatihan'],
  jenis_dikti: ['BEM Berdampak', 'Pilmapres', 'PKM', 'PPKO', 'KBMK', 'KRAI', 'Peksimida', 'SYIP', 'P2MW'],
  jenis_kandidat: ['Kandidat Penghargaan', 'Delegasi Lomba', 'Perwakilan Institusi'],
  status: ['Draf', 'Menunggu Verifikasi', 'Perlu Perbaikan', 'Terverifikasi Petugas', 'Disetujui', 'Ditolak'],
  peran_anggota: ['Anggota Berangkat', 'Anggota Tidak Berangkat']
};
var KATEGORI_LOMBA_AWAL = ['Essay', 'Karya Tulis Ilmiah (KTI)', 'Debat', 'Expo', 'P2MW', 'Pilmapres', 'Olahraga', 'Seni Budaya'];
var TINGKAT = ['Regional', 'Nasional', 'Internasional'];
/** Kelompok capaian untuk rekap & bobot. 'Peserta' hanya muncul pada data lama (PRD 8.4 no. 6). */
var KELOMPOK = ['Juara 1', 'Juara 2', 'Juara 3', 'Harapan', 'Apresiasi', 'Peserta'];

/** Bobot awal — PERLU DIKONFIRMASI (PRD 8.4 no. 4). Diubah Superadmin/Admin di menu Pengaturan → Bobot Poin. */
var BOBOT_AWAL = {
  Regional:      { 'Juara 1': 0.4, 'Juara 2': 0.3, 'Juara 3': 0.2, 'Harapan': 0.1, 'Apresiasi': 0.1, 'Peserta': 0 },
  Nasional:      { 'Juara 1': 0.6, 'Juara 2': 0.5, 'Juara 3': 0.4, 'Harapan': 0.3, 'Apresiasi': 0.2, 'Peserta': 0 },
  Internasional: { 'Juara 1': 1.0, 'Juara 2': 0.8, 'Juara 3': 0.5, 'Harapan': 0.4, 'Apresiasi': 0.3, 'Peserta': 0 }
};

/**
 * Referensi awal fakultas–prodi (10 fakultas, 61 prodi S1/D3). BELUM TERVERIFIKASI (PRD 8.4 no. 7):
 * ganti lewat Pengaturan → Fakultas & Prodi → Ganti dari Excel. kode_nim = dua digit pertama NIM.
 */
var REFERENSI_AWAL = [
  ['Fakultas Ekonomi', 'FE', '01', ['S1|Ekonomi Pembangunan', 'S1|Manajemen', 'S1|Akuntansi', 'D3|Akuntansi', 'D3|Kesekretariatan']],
  ['Fakultas Hukum', 'FH', '02', ['S1|Ilmu Hukum']],
  ['Fakultas Teknik', 'FT', '03', ['S1|Teknik Sipil', 'S1|Teknik Pertambangan', 'S1|Teknik Kimia', 'S1|Teknik Elektro', 'S1|Teknik Mesin', 'S1|Teknik Geologi', 'S1|Arsitektur']],
  ['Fakultas Kedokteran', 'FK', '04', ['S1|Pendidikan Dokter', 'S1|Kedokteran Gigi', 'S1|Ilmu Keperawatan', 'S1|Psikologi']],
  ['Fakultas Pertanian', 'FP', '05', ['S1|Agribisnis', 'S1|Agroekoteknologi', 'S1|Agronomi', 'S1|Ilmu Tanah', 'S1|Proteksi Tanaman', 'S1|Peternakan', 'S1|Teknik Pertanian', 'S1|Teknologi Hasil Pertanian', 'S1|Budidaya Perairan', 'S1|Teknologi Hasil Perikanan']],
  ['Fakultas Keguruan dan Ilmu Pendidikan', 'FKIP', '06', ['S1|Pendidikan Bahasa Indonesia', 'S1|Pendidikan Bahasa Inggris', 'S1|Pendidikan Matematika', 'S1|Pendidikan Fisika', 'S1|Pendidikan Kimia', 'S1|Pendidikan Biologi', 'S1|Pendidikan Sejarah', 'S1|Pendidikan Ekonomi', 'S1|Pendidikan Pancasila dan Kewarganegaraan', 'S1|Pendidikan Jasmani dan Kesehatan', 'S1|Bimbingan dan Konseling', 'S1|Pendidikan Guru Sekolah Dasar', 'S1|Pendidikan Guru PAUD', 'S1|Pendidikan Teknik Mesin', 'S1|Pendidikan Masyarakat']],
  ['Fakultas Ilmu Sosial dan Ilmu Politik', 'FISIP', '07', ['S1|Ilmu Administrasi Publik', 'S1|Sosiologi', 'S1|Ilmu Komunikasi', 'S1|Ilmu Hubungan Internasional']],
  ['Fakultas Matematika dan Ilmu Pengetahuan Alam', 'FMIPA', '08', ['S1|Matematika', 'S1|Fisika', 'S1|Kimia', 'S1|Biologi', 'S1|Ilmu Kelautan', 'S1|Farmasi']],
  ['Fakultas Ilmu Komputer', 'FASILKOM', '09', ['S1|Sistem Komputer', 'S1|Teknik Informatika', 'S1|Sistem Informasi', 'D3|Manajemen Informatika', 'D3|Komputerisasi Akuntansi', 'D3|Teknik Komputer']],
  ['Fakultas Kesehatan Masyarakat', 'FKM', '10', ['S1|Kesehatan Masyarakat', 'S1|Gizi', 'S1|Kesehatan Lingkungan']]
];

/** Kejadian notifikasi (WA + email). Isi & saklar dapat diubah di Pengaturan → Notifikasi. */
var NOTIF_EVENTS = {
  OTP: { label: 'Kode OTP (daftar & masuk)', wa: true, email: false, kunci: true, subjek: 'Kode OTP {institusi}',
    pesan: '*{kode}* adalah kode OTP Portal Mahasiswa Berprestasi Unsri untuk {tujuan}. Berlaku 5 menit. Jangan berikan kode ini kepada siapa pun.' },
  PENGAJUAN_MASUK: { label: 'Pengajuan diterima sistem', wa: true, email: false, subjek: 'Pengajuan Prestasi Diterima',
    pesan: 'Halo {nama},\nPengajuan prestasi *{judul}* sudah kami terima dan menunggu verifikasi petugas.\nPantau statusnya di {link}\n— {institusi}' },
  PENGAJUAN_VERIF: { label: 'Berkas pengajuan baru perlu verifikasi (ke admin/staf)', wa: true, email: false, subjek: 'Berkas Baru Perlu Verifikasi: {judul}',
    pesan: 'Yth. {nama},\nAda berkas pengajuan prestasi yang perlu diverifikasi:\n• Mahasiswa: {mahasiswa} ({nim})\n• Kegiatan: *{judul}*\n• Capaian: {capaian} ({tingkat})\nPeriksa berkas di {link}\n— {institusi}' },
  STATUS_BERUBAH: { label: 'Perubahan status pengajuan', wa: true, email: true, subjek: 'Status Pengajuan Prestasi: {status}',
    pesan: 'Halo {nama},\nPengajuan prestasi *{judul}* kini berstatus *{status}*.{catatan}\nLihat rinciannya di {link}\n— {institusi}' },
  PENGINGAT_PERBAIKAN: { label: 'Pengingat perbaikan (tiap 3 hari)', wa: true, email: false, subjek: 'Pengingat Perbaikan Pengajuan',
    pesan: 'Halo {nama},\nPengajuan *{judul}* masih menunggu perbaikan dari kamu.{catatan}\nPerbaiki dan kirim ulang di {link}\n— {institusi}' },
  ANTREAN_STAF: { label: 'Ringkasan antrean harian ke staf', wa: false, email: true, subjek: 'Antrean verifikasi: {jumlah} pengajuan',
    pesan: 'Yth. {nama},\nAda {jumlah} pengajuan prestasi yang menunggu tindak lanjut di Portal Mahasiswa Berprestasi.\nBuka antrean: {link}\n— {institusi}' },
  SIARAN: { label: 'Siaran WhatsApp ke mahasiswa', wa: true, email: false, subjek: 'Info Ditmawa', pesan: '{pesan}' }
};

/** Pengaturan biasa (kelas C) — nilai awal. Rahasia TIDAK pernah di sini (lihat Script Properties). */
var SETELAN_AWAL = {
  NAMA_INSTITUSI: 'Ditmawa Universitas Sriwijaya', APP_URL: '', OTP_UJI: 'TIDAK', NOTIF_WA_AKTIF: 'YA', NOTIF_EMAIL_AKTIF: 'YA',
  NOTIF_MATRIKS: '', WA_NOTIF_ADMIN: '', HITUNG_REKAP: 'mahasiswa', SIARAN_BATCH: '20', SIARAN_JEDA: '5', TAUTAN_REGISTRASI: 'https://bit.ly/registermapres2026',
  TEMA_GAYA: 'kaca', TEMA_UTAMA: '#1F6FD0', TEMA_AKSEN: '#FFC83D', TEMA_TABEL: 'standar'
};
/** Tema tampilan (dipilih Admin/Superadmin di Pengaturan → Tampilan). Dihitung menjadi variabel CSS oleh frontend/js/tema.js. */
var TEMA_GAYA = [
  { id: 'kaca', nama: 'Biru Kaca', ket: 'Latar biru bergradasi, panel kaca semi-transparan' },
  { id: 'terang', nama: 'Terang', ket: 'Latar putih bersih, kartu putih (tampilan klasik)' },
  { id: 'gelap', nama: 'Gelap', ket: 'Latar gelap, nyaman dipakai malam hari' }
];
var TEMA_PALET = [
  { id: 'samudra', nama: 'Samudra', utama: '#1F6FD0', aksen: '#FFC83D' },
  { id: 'klasik', nama: 'Klasik', utama: '#245CE8', aksen: '#FFC83D' },
  { id: 'zamrud', nama: 'Zamrud', utama: '#0E8F73', aksen: '#FFB020' },
  { id: 'ungu', nama: 'Ungu', utama: '#6D4AE0', aksen: '#FF9F6B' },
  { id: 'jingga', nama: 'Jingga', utama: '#D9590B', aksen: '#2FA7E8' },
  { id: 'merah', nama: 'Marun', utama: '#B3243B', aksen: '#F2C14E' }
];
/** Gaya tabel ringkasan fakultas: 'standar' (tampilan lama) atau 'fakultas' (baris & header ikut warna fakultas). */
var TEMA_TABEL_OPSI = [
  { id: 'standar', nama: 'Standar', ket: 'Tabel abu-abu seperti biasa' },
  { id: 'fakultas', nama: 'Ikuti warna fakultas', ket: 'Baris dan header mengikuti warna tiap fakultas' }
];
/** Warna resmi tiap fakultas, dikunci per kode fakultas (kode_nim tidak dipakai). */
var FAKULTAS_WARNA = {
  FE: '#FFFF64', FH: '#CC0000', FT: '#CC0099', FK: '#006633', FP: '#00BE13',
  FKIP: '#3366CC', FMIPA: '#FF8300', FISIP: '#FF99CC', FASILKOM: '#CCCCCC', FKM: '#9933FF'
};
/** Tema valid: gaya salah → bawaan; warna harus #RRGGBB; gaya tabel harus dari daftar. */
function temaBersih_(g, u, a, t) {
  var ok = TEMA_GAYA.some(function (x) { return x.id === g; }), hx = /^#[0-9A-Fa-f]{6}$/;
  return { gaya: ok ? g : SETELAN_AWAL.TEMA_GAYA, utama: hx.test(u) ? String(u).toUpperCase() : SETELAN_AWAL.TEMA_UTAMA, aksen: hx.test(a) ? String(a).toUpperCase() : SETELAN_AWAL.TEMA_AKSEN,
    tabel: TEMA_TABEL_OPSI.some(function (x) { return x.id === t; }) ? t : SETELAN_AWAL.TEMA_TABEL };
}
/** Setelan yang boleh dibaca tanpa login. */
var SETELAN_PUBLIK = ['NAMA_INSTITUSI', 'TAUTAN_REGISTRASI', 'TEMA_GAYA', 'TEMA_UTAMA', 'TEMA_AKSEN'];
/** Rahasia yang boleh diisi dari dashboard (allowlist). Nilainya hanya tampil tersamar. */
var RAHASIA_DASHBOARD = { FONNTE_TOKEN: 'Token Fonnte (WhatsApp)', GOOGLE_CLIENT_ID: 'Google OAuth Client ID' };

/** Menu per peran (id = rute). */
var MENU = [
  { id: 's', label: 'Dashboard', ikon: 'layout-dashboard', peran: 'SA,AD,PT' },
  { id: 's/verifikasi', label: 'Verifikasi', ikon: 'clipboard-check', peran: 'SA,AD,PT', badge: 'antre' },
  { id: 's/prestasi', label: 'Data Prestasi', ikon: 'trophy', peran: 'SA,AD,PT' },
  { id: 's/dikti', label: 'Diktisaintek', ikon: 'database', peran: 'SA,AD,PT' },
  { id: 's/rekap', label: 'Rekap & IKU 3', ikon: 'file-spreadsheet', peran: 'SA,AD,PT' },
  { id: 's/kandidat', label: 'Kandidat', ikon: 'users', peran: 'SA,AD' },
  { id: 's/kompetisi', label: 'Info Kompetisi', ikon: 'calendar', peran: 'SA,AD,PT' },
  { id: 's/mahasiswa', label: 'Mahasiswa', ikon: 'graduation-cap', peran: 'SA,AD' },
  { id: 's/notif', label: 'Notifikasi', ikon: 'message-circle', peran: 'SA,AD' },
  { id: 's/impor', label: 'Impor Data', ikon: 'upload', peran: 'SA,AD' },
  { id: 's/atur', label: 'Pengaturan', ikon: 'settings', peran: 'SA,AD' },
  { id: 's/log', label: 'Log Aktivitas', ikon: 'history', peran: 'SA,AD' }
];

/* ---------- utilitas murni (dipakai server & mode demo) ---------- */
function kelompokCapaian_(c) {
  c = String(c || '').toLowerCase();
  if (/juara\s*(1|i)\b(?!i)/.test(c) && !/umum/.test(c)) return 'Juara 1';
  if (/juara\s*(2|ii)\b(?!i)/.test(c)) return 'Juara 2';
  if (/juara\s*(3|iii)\b/.test(c)) return 'Juara 3';
  if (/harapan/.test(c)) return 'Harapan';
  if (/peserta|finalis/.test(c)) return 'Peserta';
  return 'Apresiasi';
}
function tingkatDari_(kategori) {
  var k = String(kategori || '').toLowerCase();
  if (/inter/.test(k)) return 'Internasional';
  if (/nasional/.test(k)) return 'Nasional';
  return 'Regional';
}
function triwulanDari_(tgl) { var b = Number(String(tgl || '').slice(5, 7)); return b ? Math.ceil(b / 3) : ''; }
function romawi_(n) { return ['', 'I', 'II', 'III', 'IV'][Number(n)] || ''; }
/** Normalisasi isian lama saat impor (PRD 5.11). */
function normalCapaian_(c) {
  var s = String(c || '').trim(), l = s.toLowerCase();
  var m = l.match(/harapan\s*(iii|ii|i|3|2|1)/);
  if (m) return 'Harapan ' + ({ i: 1, ii: 2, iii: 3 }[m[1]] || m[1]);
  m = l.match(/juara\s*(iii|ii|i|3|2|1)\b/);
  if (m && !/umum|favorit|harapan/.test(l)) return 'Juara ' + ({ i: 1, ii: 2, iii: 3 }[m[1]] || m[1]);
  if (/peserta|finalis/.test(l)) return 'Peserta';
  if (/umum|apresiasi|favorit|best|terbaik|medali|medal|gold|silver|bronze|emas|perak|perunggu/.test(l)) {
    if (/gold|emas/.test(l)) return 'Juara 1'; if (/silver|perak/.test(l)) return 'Juara 2'; if (/bronze|perunggu/.test(l)) return 'Juara 3';
    return 'Apresiasi Kejuaraan/Juara Umum';
  }
  return s;
}
function normalKategori_(k) {
  var l = String(k || '').toLowerCase();
  if (/inter/.test(l)) return 'Internasional';
  if (/nasional/.test(l)) return 'Nasional';
  if (/regional|provinsi|wilayah|lokal|daerah/.test(l)) return 'Provinsi/Wilayah';
  return String(k || '').trim();
}
/** Nomor HP → 08… (simpan) dan 62… (kirim). */
function hp08_(v) {
  var s = String(v == null ? '' : v).replace(/[^\d+]/g, '');
  if (s.indexOf('+62') === 0) s = '0' + s.slice(3); else if (s.indexOf('62') === 0 && s.length > 10) s = '0' + s.slice(2); else if (s.charAt(0) === '8') s = '0' + s;
  return s.replace(/\D/g, '');
}
function hp62_(v) { var s = hp08_(v); return s ? '62' + s.slice(1) : ''; }
function hpValid_(v) { return /^08\d{8,12}$/.test(hp08_(v)); }
function emailValid_(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); }
function tglValid_(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(v)); }
/** Tanggal bebas (dd/mm/yyyy, yyyy-mm-dd, serial Excel, objek Date) → yyyy-mm-dd; '' bila tak terbaca. */
function keTanggal_(v) {
  if (v == null || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') { if (isNaN(v)) return ''; return v.getFullYear() + '-' + ('0' + (v.getMonth() + 1)).slice(-2) + '-' + ('0' + v.getDate()).slice(-2); }
  var s = String(v).trim(), m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  if (/^\d{5}(\.\d+)?$/.test(s)) { var d = new Date(Math.round((Number(s) - 25569) * 86400000)); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  var BLN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, aug: 8, agt: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
  if ((m = s.toLowerCase().match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})$/)) && BLN[m[2]]) return m[3] + '-' + ('0' + BLN[m[2]]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}
function angka_(v, def) { if (v === '' || v == null) return def === undefined ? 0 : def; var n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : (def === undefined ? 0 : def); }
function samarTengah_(v, depan, belakang) { v = String(v || ''); if (v.length <= depan + belakang) return v ? '••••' : ''; return v.slice(0, depan) + '•'.repeat(Math.max(4, v.length - depan - belakang)) + v.slice(-belakang); }
