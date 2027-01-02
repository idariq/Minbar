# Minbar

Aplikasi pentadbiran Biro Pendidikan Masjid + Laporan Bendahari — dipisahkan
daripada Sistem ALC (asalnya modul "tumpang" dalam sistem tuisyen tu).

## Setup

1. **Supabase** — cipta projek baharu, jalankan `supabase/migrations/00000000_skema_asas.sql`
   dalam SQL Editor.
2. **Pengguna admin** — Supabase Dashboard → Authentication → Add user (emel + kata laluan).
   Semua pengguna authenticated ada akses penuh (tiada tier Owner/Admin — sepadan
   dengan penggunaan sebenar: ahli jawatankuasa, semua dipercayai sama rata).
3. **Env** — salin `.env.example` ke `.env`, isi `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`
   (Supabase Dashboard → Settings → API).
4. `npm install && npm run dev`

## Portal Awam — Laporan Bendahari

Bendahari membuka laporan melalui pautan portal dengan skop `bendahari` (lihat bahagian Akses Portal).
Laporan bermula Januari 2027 (`BULAN_MULA_LAPORAN` + migrasi `00000013_laporan_mula_januari_2027.sql`); bulan
sebelumnya disorokkan daripada bendahari, bukan dipadam.
Pautan lama `?bendahari=<token>` ditamatkan (migrasi `00000018_tamat_pautan_bendahari_lama.sql`, jalankan manual); `tetapan.bendahari_token`
kini hanya digunakan oleh pratonton pentadbir yang log masuk.

## Akses Portal (baca sahaja, pautan berasingan)

Pentadbir mencipta pautan setiap penerima di **Tetapan → Pegawai dan AJK**: `https://<domain>/?portal=<token>`.
Setiap pautan ada skop paparan (`jadual` / `pegawai` / `bendahari`), PIN pilihan (di-hash bcrypt, dikunci
selepas 5 percubaan salah), boleh dibatalkan, dan merekod "terakhir dibuka". Data hanya keluar melalui
fungsi baca-sahaja `portal_*` (security definer) yang menapis kewangan daripada skop `jadual`.
Migrasi: `supabase/migrations/00000011_akses_portal.sql` (jalankan manual di Supabase SQL Editor).

**Pautan peribadi pegawai:** setiap imam, bilal dan noja mendapat pautan sendiri (`akses_portal.pegawai` = namanya) yang memaparkan
jadual sebulan dengan tugas sendiri ditonjolkan (`src/pages/portal/JadualPortal.jsx`) dan rekod sendiri (`src/pages/portal/PortalSaya.jsx`). Pautan portal biasa hanya memaparkan jadual yang sudah dikunci;
pautan peribadi juga memaparkan bahagian yang sudah ditanda siap (lihat "Paparan awal").
Pautan pengerusi (ketiga-tiga skop) melihat semuanya: `src/pages/portal/PortalPengerusi.jsx`.
`akses_portal.nama` = nama sebenar dengan sapaan (WhatsApp dan kepala pautan), diubah pada pautan itu sendiri; `akses_portal.pegawai` = nama magnet yang dipadankan dengan jadual.
Nama magnet ditukar di tempat yang sama melalui `tukar_nama_magnet` (migrasi `00000024_tukar_nama_magnet.sql`, jalankan manual), yang mengubah semua jadual mulai Januari 2027 serentak.
Pautan bendahari (skop `bendahari` sahaja, `pegawai` kosong) disenaraikan bersama pengerusi di bawah "Ahli Jawatankuasa".
Migrasi: `supabase/migrations/00000017_pautan_pegawai.sql` (jalankan manual).

**"Saya ganti":** imam, bilal dan noja menekan satu hari dalam tab Jadual (pengerusi: tab Pegawai), kemudian nama yang digantikan (`GantiHari.jsx`; semalam, hari ini atau lebih awal: "Saya akan ganti"). Pautan peribadi mengesan waktu semasa di Muar dan membolehkan penerimanya menanda, dengan satu
tekan, bahawa dia menggantikan imam atau bilal waktu itu (`src/pages/portal/KadGanti.jsx`, peraturan dalam `src/biro/gantiSendiri.js`).
Noja: bilal sahaja; imam, bilal dan pengerusi: kedua-duanya, tetapi bilal menggantikan imam hanya pada waktu dia bergandingan dengan imam itu. Tidak menimpa tanda orang lain. Ditanda sehari atau lebih awal = dimaklumkan awal.
Ganti balik hanya antara pegawai yang sama giliran (imam dengan imam, bilal dengan bilal; Hazim kedua-duanya). Bilal menggantikan imam, atau imam menggantikan bilal = dibayar, tiada ganti balik.
Semua had disemak di pelayan: `supabase/migrations/00000019_ganti_sendiri.sql`, diganti oleh `00000029_ganti_awal.sql` (jalankan manual).

**"Dimaklumkan awal?":** selepas menanda "Saya ganti", pengganti yang bergiliran ditanya sama ada dia dimaklumkan awal. Tidak (atau belum dijawab) = wajib
ganti balik. Ya = pengganti memilih ganti balik atau bayar di tab Rekod, sehingga 7 hari selepas bulan tamat; biro boleh membetulkannya. Penggantian yang memang
ganti balik, atau oleh pegawai lain tugas, noja dan pengerusi (dibayar sahaja, tiada ganti balik), tidak ditanya dalam pautan; biro boleh mencatat maklumannya melalui "Ubah" dalam Rekod.
Rekod dan laporan memaparkan makluman awal setiap pegawai berasingan daripada peratus ("Digantikan 3 waktu: 2 dimaklumkan awal, 1 tanpa makluman awal"); peratus tidak berubah. Waktu yang dibayar kekal dikira tidak hadir. Disimpan dalam `imamUrus` / `bilalUrus` pada slot:
`src/biro/urusGanti.js`, `src/pages/pegawai/UrusGanti.jsx`. SQL: `supabase/migrations/00000028_urus_ganti.sql`, dikemas dalam `00000029_ganti_awal.sql` (jalankan manual).

**"Isi jadual":** Imam 1 mengisi giliran imam dan Bilal 1 mengisi giliran bilal bagi bulan yang belum dikunci, melalui pautan peribadi
masing-masing (`src/pages/portal/IsiJadual.jsx`). Isian disimpan sendiri, dan hanya kotak yang berubah dihantar; `src/biro/isiJadual.js`
menggabungkan kerja serentak, termasuk dengan pentadbir. "Tandakan siap" disimpan dalam `data.siap`; hanya pentadbir boleh mengunci.
SQL: `supabase/migrations/00000020_isi_jadual.sql` (jalankan manual).

**"Tidak dapat bertugas":** pegawai yang bergiliran menanda sendiri, di pautan peribadi (Hari ini), hari atau waktu yang dia tidak dapat bertugas
bulan ini atau bulan hadapan, walaupun jadualnya belum dibuka. Dia ditanya dahulu sama ada Imam 1 atau Bilal 1 sudah dimaklumkan, dengan mesej
WhatsApp siap jika belum. Imam 1 dan Bilal 1 tidak boleh meletakkan namanya pada waktu itu atau menandakan bahagian itu siap selagi namanya masih ada di situ;
pentadbir diberi amaran sahaja. Imam 1 dan Bilal 1 menyusun gilirannya sendiri, jadi kad ini tidak dipaparkan kepada mereka (`perluMenanda`). Tandaan ditutup apabila bahagiannya ditanda siap atau jadual dikunci. Kod: `src/biro/tidakDapat.js`,
`src/pages/portal/TidakDapat.jsx`. SQL: `supabase/migrations/00000027_tidak_dapat_bertugas.sql` (jalankan manual).

**Tukar tugas:** dua pegawai dalam peranan yang sama boleh bertukar waktu yang sama banyak dalam bulan yang sudah dikunci. Pegawai
merekodnya sendiri di pautan peribadi (tab Jadual → tekan hari sendiri → Tukar tugas → pilih rakan dan harinya, atau tekan hari rakan → "Tukar dengan …" → pilih hari sendiri → semua waktu atau waktu tertentu → dua hari bersebelahan, `RuangTukar.jsx`, paparan yang sama dengan ruang kerja biro; waktu yang belum tiba sahaja) selepas ditanya sama ada sudah
berbincang; tiada kelulusan pihak kedua. Biro melihat dan boleh membatalkannya di tab Rekod. Bukan penggantian:
rancangan turut bertukar, jadi kehadiran tidak terjejas. Jadual Asal dalam laporan kekal seperti semasa dikunci.
Biro juga boleh merekodnya pada jadual, termasuk tukaran yang sudah berlaku. Jika biro tidak tahu siapa bertukar dengan siapa, salin
papan fizikal sebagai penggantian biasa: waktu yang dibalas dalam bulan yang sama dikira hadir. SQL: `supabase/migrations/00000022_tukar_tugas.sql` (jalankan manual).

**Ubah jadual yang sudah dikunci:** tab Jadual → tekan hari → tekan nama dalam jadual mini → "Tidak hadir" atau "Tukar hari" → ruang kerja satu hari (`src/pages/pegawai/UbahTugas.jsx`);
untuk sehari, tekan "Tidak hadir sehari penuh" di situ. Jadual tidak berubah sehingga Simpan, yang terus dikenakan pada versi terkini di pelayan (`ubahBulan`), supaya tanda
"Saya ganti" yang dibuat serentak tidak ditimpa. "Undur" dalam jadual mini atau di kepala skrin membatalkan perubahan terakhir. Logik: `src/biro/ubahTugas.js`.
Merancang bulan baharu kekal dengan cara pilih nama, kemudian tekan kotak (`PapanIsi.jsx`).

**Kongsi jadual:** butang "Kongsi" di kepala skrin (atau ikon di sudut atas jadual yang dibesarkan, semasa dirancang) → pratonton seperti Jadual A2, sebagai gambar atau PDF; bagi biro dan pengerusi, laporan pegawai juga ada di situ (`src/pages/pegawai/MuatJadual.jsx`). Di bawah jadual yang dibesarkan hanya ada sebaris nama untuk ditonjolkan (tiada pada telefon melintang).

**Tonjolkan seorang:** tekan nama di bawah jadual (biro, pegawai dan Pengerusi); nama lain menjadi tulisan kelabu tanpa warna, termasuk apabila jadual dibesarkan. Tekan sekali lagi = kembali. Muat turun sentiasa berwarna penuh.

**Butiran hari pada jadual:** tekan satu hari pada jadual (biasa atau dibesarkan) untuk melihat siapa menggantikan siapa, cara ia diselesaikan dan tukar tugas hari itu.
Biro turut melihat siapa yang merekodkannya (log) dan boleh mengubahnya di situ. Kod: `src/pages/pegawai/ButiranHari.jsx`, `ceritaHari` dalam `src/biro/pegawai.js`.

**Gandingan:** imam dan bilal pada waktu yang sama hanya boleh saling menggantikan secara terpaksa, mulai 6 jam sebelum azan (`HAD_GANDINGAN` dalam `src/biro/gantiSendiri.js`), bukan dirancang awal.
Nama yang diisi dahulu untuk biro ialah cadangan sahaja. SQL: `supabase/migrations/00000033_gandingan.sql` (jalankan manual).

**Log perubahan:** pangkalan data merekod sendiri (trigger) setiap tukaran, penggantian, jawapan, tandaan, "siap", kunci dan pembatalannya: siapa, apa dan bila.
Biro sahaja, baca sahaja: Pegawai → Rekod → Log perubahan (bulan itu), dan baris "… perubahan baharu oleh pegawai" dalam Hari ini, yang hilang selepas dilihat
pada peranti itu. Tidak dimasukkan dalam Laporan pegawai. Kod: `src/biro/logPegawai.js`, `src/pages/pegawai/LogPerubahan.jsx`.
SQL: `supabase/migrations/00000032_log_perubahan.sql` (jalankan manual).

**"Lihat seperti …":** biro membuka pautan pegawai dengan `&lihat=1` (`src/pasang.js`): paparan sama, tetapi tiada tanda, tukaran atau isian
disimpan dan pautannya tidak diingati oleh telefon. Bukaan oleh biro yang log masuk tidak dikira dalam "kali terakhir dibuka":
`supabase/migrations/00000023_lihat_sahaja.sql` (jalankan manual).

**Paparan awal:** sebaik bahagian imam atau bilal ditanda siap, ia kelihatan di pautan peribadi pegawai lain dengan nota "belum dikunci",
tanpa menunggu bahagian yang satu lagi. Bahagian yang belum siap dikosongkan di pelayan; keadaannya dalam `data.awal` (`src/biro/paparanAwal.js`).
"Saya ganti", rekod dan kehadiran kekal menunggu jadual dikunci. SQL: `supabase/migrations/00000021_paparan_awal.sql` (jalankan manual).

## Ramadan dan raya

`src/biro/musim.js` mengubah templat biasa antara dua tarikh Masihi yang ditetapkan di **Tetapan → Ramadan**
(program yang diteruskan, Kuliah Asar mengikut hari, cuti raya). Disimpan dalam `tetapan.musim_ramadan`; migrasi
`supabase/migrations/00000015_ramadan_raya.sql` (jalankan manual). Jadual Kuliah Asar dan kad setiap penceramahnya (semua tarikh sepanjang Ramadan): `src/biro/jana/jadualAsar.js` (mesej: `src/biro/mesejAsar.js`).
Kuliah yang direhatkan oleh Ramadan dan raya dikira daripada templat (`src/biro/rehat.js`) dan disebut dalam kad penceramah bulanan, dengan tarikh ia bersambung.
Skrin itu ada tiga tab (Kuliah Asar, Qiamullail, Tetapan) dan boleh dibuka terus daripada **Kuliah → Kongsi** dari 1 Rejab hingga sehari sebelum raya.
Qiamullail (malam 21, 23, 25, 27 dan 29) disimpan dalam `musim_ramadan.qiam` dan masuk ke jadual sebagai waktu "Qiamullail" pada awal pagi, sebelum Subuh.
Kad imam (dihantar selepas dia bersetuju), poster satu malam dan poster semua malam: `src/biro/jana/posterQiam.js` (mesej imam: `src/biro/mesejQiam.js`). Qiamullail tidak dimasukkan
dalam kad penceramah. Jamuan sahur tidak direkodkan.

**Pasang sebagai ikon:** pautan portal menawarkan "Pasang Minbar" (`src/pasang.js`, `src/components/PasangMinbar.jsx`). Ikonnya menggunakan
`public/portal.webmanifest` dan membuka pautan terakhir yang dibuka pada telefon itu. Token tidak ditulis dalam manifest.

## Program yang dikendalikan pegawai

Majlis Yasin dan Tahlil diketuai imam yang bertugas Maghrib hari itu. Program tambahan (cth. Budaya Al-Quran) ditetapkan dalam **Penceramah dan kitab → Program → Siapa yang mengendalikan?**.
Templat dan jadual kuliah kekal menyimpan "Pegawai Bertugas"; nama dibaca daripada jadual imam dan bilal yang sudah dikunci setiap kali dipaparkan (Hari ini, Kuliah, pautan Pengerusi), jadi ikut penggantian.
Pautan imam, bilal dan noja menyebut program itu pada harinya. Jadual A2 menulis "Imam bertugas" atau "Imam dan bilal bertugas" tanpa nama, kerana ia dicetak untuk sebulan. Kad, poster dan kewangan kekal "Pegawai Bertugas".
Kod: `src/biro/programPegawai.js`, `src/hooks/useMaghrib.js`, `src/pages/portal/NotaProgram.jsx`. SQL: `supabase/migrations/00000034_program_pegawai.sql` (jalankan manual).

## Saguhati dalam talian

Akaun bank dan QR setiap penceramah disimpan sekali (borang penceramah → Maklumat bayaran) dan dibuka daripada kuliah (Bayar saguhati) untuk
disalin ke aplikasi bank. Minbar tidak memindahkan wang. Biro yang log masuk sahaja; tidak dihantar ke mana-mana pautan, poster atau laporan.
Kod: `src/biro/bayaran.js`, `src/biro/views/BayaranPenceramah.jsx`. SQL: `supabase/migrations/00000031_bayaran_penceramah.sql` (jalankan manual).

## Waktu solat

`src/biro/takwim.js` menyimpan waktu rasmi Zon 4 (Muar) daripada Takwim Jabatan Mufti Johor, setakat 31 Disember 2027. **Tambah tahun baharu
setiap Disember**; jika belum, waktu dikira sendiri dan dipaparkan sebagai "lebih kurang" tanpa kiraan minit. Iqamah: Subuh 15 minit,
waktu lain 10 minit, Jumaat tiada (`solatSeterusnya` dalam `src/biro/waktuSolat.js`).

## Pertukaran imam dan bilal

**Tetapan → Pegawai dan AJK** → nama → "Orangnya bertukar" menukar pemegang jawatan (Imam 1–3, Bilal 1–3, noja, pengerusi) mulai bulan tertentu.
Disimpan dalam `tetapan.pertukaran_pegawai`; migrasi `supabase/migrations/00000016_pertukaran_pegawai.sql` (jalankan manual).
Bendahari: "Bendahari bertukar" memberi baris pautan yang sama nama dan token baharu serta membuang PIN, jadi pautan lama terus mati.
Nama asal dan peraturannya: `src/biro/timPegawai.js`. Setiap bulan menyimpan salinan timnya (`data.tim`); bulan yang dikunci tidak berubah.

## Apabila biro bertukar

Akaun Supabase, Vercel dan GitHub kekal dengan penjaga sistem. Penjaga mencipta log masuk baharu (Authentication → Add user), biro baharu menukar kata laluannya
dalam **Tetapan → Tukar kata laluan** (peranti lain dilog keluar), kemudian penjaga memadam log masuk biro lama.
Kerja hariannya ada dalam **Tetapan → Panduan biro** (PDF; kandungan `src/biro/panduan.js`). Kemas kini panduan itu apabila nama butang atau aliran kerja berubah.

## Salinan data

**Tetapan → Muat turun semua data** (sahkan kata laluan) menyimpan semua jadual dan gambar penceramah dalam satu fail JSON; Hari ini mengingatkan jika
sudah 30 hari (ikut peranti). Token pautan dan PIN tidak disertakan. Fail mengandungi data sulit: jangan masukkan ke dalam repo.
Pemulihan ke projek Supabase baharu yang kosong: jalankan semua migrasi, kemudian `node skrip/pulih-data.mjs <salinan.json> <folder> <url projek baharu>`.
Jadual baharu dalam migrasi mesti ditambah dalam `src/biro/salinanData.js` dan `skrip/pulih-data.mjs`.

## Struktur

- `src/pages/BiroPendidikan.jsx` — skrin utama (jadual bulanan, penceramah, pengisian/kitab)
- `src/pages/LaporanBendahari.jsx` — portal awam (token-gated, tiada log masuk)
- `src/pages/Portal.jsx` — portal akses berasingan (`?portal=`; PIN, skop, paparan baca sahaja)
- `src/pages/Login.jsx` — log masuk admin (Supabase Auth, emel+kata laluan)
- Storage bucket `penceramah` — gambar penceramah (bacaan awam, tulis admin sahaja)

## Berbeza daripada Sistem ALC

Log masuk guna **Supabase Auth sebenar** (bukan corak RPC + caller_id sistem-alc) —
RLS terus semak `auth.role() = 'authenticated'`, tiada keperluan "kunci" setiap
RPC/jadual satu-satu macam yang terpaksa dibuat untuk sistem-alc (rujuk K6-K8
dalam sejarah git sistem-alc untuk konteks kenapa ni penting).
