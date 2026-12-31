export const PENCERAMAH_SEDIA_ADA = [
  "Ustaz Khairul Syah bin Ahmad",
  "Ustaz Masiat bin Abd Hamid",
  "Ustaz Norhakim bin Rafique",
  "Ustazah Zabediah binti Othman",
  "Ustaz Iskandar bin Hamzah",
  "Ustaz Hj. Ishak bin Nor",
  "Ustaz Hj. Mohamad bin Abdullah",
  "Ustaz Mohd Hafizi bin Abd Samat",
  "Ustaz Hj. Tajuddin bin Abd Halim",
  "Ustaz Omar bin Abu Bakar",
  "Ustaz Hj. Ilham bin Imam",
  "Ustazah Hajah Maryamah binti Kamijan",
  "Ustaz Hafizul Izani bin Lutfi Amir",
  "Ustaz Jamingan bin Sukran",
  "Ustaz Fadhil bin Muhammad Amin",
  "Ustaz Hj. Paruddin bin Md. Naroh",
  "Ustaz Aiman bin Muhammad",
  "Ustaz Jumat bin Jamil",
  "Ustaz Nor Sakini bin Pasikah",
  "Ustaz Che Nur Azizi Aizuddin bin Che Abd Kadir",
  "Ustaz Norhisham bin Jaliman",
  "Ustaz Ahmad Faiz bin Abd Rashid",
  "Ustaz Lutfi bin Abdul Latif",
  "Penceramah Jemputan",
]

export const PENGAJIAN_AM = "Pengajian Am" // pengisian Kuliah Asar jika tiada yang khusus
export const PENGISIAN_JENIS = [
  PENGAJIAN_AM, "Tauhid", "Hadith", "Sirah Nabawiyah",
  "Tajwid & Tafsir", "Tazkirah Jumaat", "Pengurusan Jenazah",
  "Tahsin Al-Quran", "Tasauf", "Tafsir", "Fiqh",
  "Wirid Khujakan", "Wirid Ratib Al-Atas", "Ceramah Maal Hijrah",
]

export const KITAB_SEDIA_ADA = [
  "Kitab Nashaihul'ibad",
  "Kitab Minhaj Abideen",
  "Kitab Mukashafah Al-Qulub",
  "Kitab Tafsir Nurul Ehsan",
  "Kitab Tafsir Ibn Kathir",
  "Kitab Riyadhus Salihin",
  "Kitab Hukum Hakam Solat Berjamaah",
  "Kitab Wisyahul Afrah Waisbahul Falah",
  "Kitab Panduan Ilmu Fiqh, Bab Solat",
]

export const STATUS_OPTS = ["", "Hadir", "Ganti", "Tangguh"]

/** Qiamullail diadakan awal pagi, sebelum Subuh hari yang sama. Hanya untuk Ramadan (musim.js), jadi tiada dalam pilihan templat. */
export const QIAM = "Qiamullail"
export const WAKTU_OPTS = ["Subuh", "Duha", "Asar", "Jumaat", "Maghrib", "Isyak"]

export const WAKTU_MASA_DEFAULT = { Subuh: "Selepas Solat Subuh", Duha: "9.00 pagi – 10.30 pagi", Asar: "Selepas Solat Asar", Maghrib: "Selepas Solat Maghrib", Isyak: "Selepas Solat Isyak", Jumaat: "12.30 tengah hari hingga masuk waktu Jumaat" }

// Sesetengah program ada masa tersendiri yang lari daripada masa lalai waktu
// (cth kelas Khujakan/Jenazah/Tahsin pada Duha tak ikut jam kuliah Duha biasa).
// Dipadankan ikut nama topik pengisian (bahagian sebelum " – ").
export const PROGRAM_MASA_DEFAULT = {
  "Wirid Khujakan": "8.45 pagi – 10.00 pagi",
  "Pengurusan Jenazah": "9.30 pagi – 12.00 tengah hari",
  "Tahsin Al-Quran": "9.00 pagi – 11.00 pagi",
}

export const PROGRAM_OPTS = [
  "Kuliah Subuh","Kuliah Duha","Kuliah Asar","Kuliah Maghrib","Kuliah Isyak",
  "Tazkirah Jumaat","Kelas Muslimat","Majlis Zikir","Kelas Pegawai","Majlis Yasin dan Tahlil",
  "Ceramah Perdana Maal Hijrah","Majlis Khatam Al-Quran",
  "Sambutan Maulidurasul","Program Tahlil Perdana","Ceramah Israk Mikraj",
  "Program Semarak Subuh","Sambutan Malam Nisfu Syaaban"
]

export const DEFAULT_PROGRAM = { Subuh:"Kuliah Subuh",Duha:"Kuliah Duha",Asar:"Kuliah Asar",Maghrib:"Kuliah Maghrib",Isyak:"Kuliah Isyak",Jumaat:"Tazkirah Jumaat",[QIAM]:QIAM }

/** Program yang BUKAN kuliah muslimat (tiada saguhati diuruskan HELWA). */
export const PROGRAM_BUKAN_HELWA = ["Kelas Pegawai", "Majlis Yasin dan Tahlil"]
/** Program yang tiada saguhati/sarapan secara lalai. */
export const PROGRAM_TIADA_SAGUHATI = ["Majlis Yasin dan Tahlil"]

export const MAJLIS_BESAR_DATA = {
  "Ceramah Perdana Maal Hijrah":  { masa:"Bermula 7.00 mlm sehingga selesai jamuan", ayat:"وَمَن يُهَاجِرْ فِى سَبِيلِ ٱللَّهِ يَجِدْ فِى ٱلْأَرْضِ مُرَٰغَمًا كَثِيرًا وَسَعَةً", terjemah:"Dan sesiapa yang berhijrah pada jalan Allah (untuk membela dan menegakkan Islam), nescaya ia akan dapati di muka bumi ini tempat berhijrah yang banyak dan rezeki yang makmur.", src:"Surah An-Nisa': 100" },
  "Majlis Khatam Al-Quran":       { ayat:"إِنَّ هَـٰذَا ٱلْقُرْءَانَ يَهْدِى لِلَّتِى هِىَ أَقْوَمُ", terjemah:"Sesungguhnya Al-Quran ini memberi petunjuk ke jalan yang paling lurus.", src:"Surah Al-Isra': 9" },
  "Sambutan Maulidurasul":        { ayat:"لَّقَدْ كَانَ لَكُمْ فِى رَسُولِ ٱللَّهِ أُسْوَةٌ حَسَنَةٌ", terjemah:"Sesungguhnya pada diri Rasulullah terdapat contoh teladan yang terbaik bagi kamu.", src:"Surah Al-Ahzab: 21" },
  "Program Tahlil Perdana":       { ayat:"كُلُّ نَفْسٍ ذَآئِقَةُ ٱلْمَوْتِ وَإِنَّمَا تُوَفَّوْنَ أُجُورَكُمْ يَوْمَ ٱلْقِيَـٰمَةِ", terjemah:"Setiap jiwa pasti merasai mati. Sesungguhnya akan disempurnakan pahala kamu pada Hari Kiamat.", src:"Surah Ali 'Imran: 185" },
  "Ceramah Israk Mikraj":         { ayat:"سُبْحَـٰنَ ٱلَّذِىٓ أَسْرَىٰ بِعَبْدِهِۦ لَيْلًا مِّنَ ٱلْمَسْجِدِ ٱلْحَرَامِ إِلَى ٱلْمَسْجِدِ ٱلْأَقْصَا", terjemah:"Maha Suci Allah yang telah memperjalankan hamba-Nya pada suatu malam dari Masjidil Haram ke Masjidil Aqsa.", src:"Surah Al-Isra': 1" },
  "Program Semarak Subuh":        { ayat:"وَقُرْءَانَ ٱلْفَجْرِ ۖ إِنَّ قُرْءَانَ ٱلْفَجْرِ كَانَ مَشْهُودًا", terjemah:"Dan (dirikanlah) bacaan Subuh. Sesungguhnya bacaan Subuh itu disaksikan oleh para malaikat.", src:"Surah Al-Isra': 78" },
  "Sambutan Malam Nisfu Syaaban": { ayat:"تَنَزَّلُ ٱلْمَلَـٰٓئِكَةُ وَٱلرُّوحُ فِيهَا بِإِذْنِ رَبِّهِم مِّن كُلِّ أَمْرٍ", terjemah:"Para malaikat dan Ruh turun pada malam itu dengan izin Tuhan mereka untuk mengurus semua urusan.", src:"Surah Al-Qadr: 4" },
}

/** Ayat dan masa majlis besar; tahun Hijri di hujung nama ("… 1449H") diabaikan. */
export const majlisBesar = nama => MAJLIS_BESAR_DATA[(nama || "").replace(/\s+\d{4}\s*H$/, "")]

// DOW: Ahad=0, Isnin=1, Selasa=2, Rabu=3, Khamis=4, Jumaat=5, Sabtu=6
export const HARI_DOW_MAP = { Ahad: 0, Isnin: 1, Selasa: 2, Rabu: 3, Khamis: 4, Jumaat: 5, Sabtu: 6 }

export const DOW_HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"]

export const NAMA_BULAN_SINGKAT = ["", "Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogos", "Sep", "Okt", "Nov", "Dis"]

export const BULAN_SINGKAT_MAP = { Jan:1, Feb:2, Mac:3, Apr:4, Mei:5, Jun:6, Jul:7, Ogos:8, Sep:9, Okt:10, Nov:11, Dis:12 }

export const WAKTU_SORT = { [QIAM]: -1, Subuh: 0, Duha: 1, Jumaat: 2, Asar: 2.5, Maghrib: 3, Isyak: 4 }

// Jam anggaran slot tamat (untuk tentukan "dah lepas" secara auto)
export const WAKTU_CUTOFF_HOUR = { [QIAM]: 6, Subuh: 8, Duha: 11, Asar: 17, Jumaat: 15, Maghrib: 20, Isyak: 22 }

export const TEMPLATE_JADUAL = [
  // AHAD Subuh
  { hari: "Ahad", waktu: "Subuh", minggu: [
    { ke: 1, penceramah: "Ustaz Hj. Mohamad bin Abdullah", pengisian: "Pengajian Am", kadar: 100, sarapan: 50 },
    { ke: 2, penceramah: "Ustaz Hafizul Izani bin Lutfi Amir", pengisian: "Pengajian Am", kadar: 100, sarapan: 50 },
    { ke: 3, penceramah: "Ustaz Jumat bin Jamil", pengisian: "Pengajian Am", kadar: 100, sarapan: 50 },
    { ke: 4, penceramah: "Ustaz Che Nur Azizi Aizuddin bin Che Abd Kadir", pengisian: "Tafsir – Kitab Tafsir Nurul Ehsan", kadar: 100, sarapan: 50 },
    { ke: 5, penceramah: "Ustaz Che Nur Azizi Aizuddin bin Che Abd Kadir", pengisian: "Tafsir – Kitab Tafsir Nurul Ehsan", kadar: 100, sarapan: 50 },
  ]},
  // AHAD Maghrib
  { hari: "Ahad", waktu: "Maghrib", minggu: [
    { ke: 1, penceramah: "Ustaz Mohd Hafizi bin Abd Samat", pengisian: "Tasauf – Kitab Minhaj Abideen", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Jamingan bin Sukran", pengisian: "Fiqh – Kitab Hukum Hakam Solat Berjamaah", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustaz Nor Sakini bin Pasikah", pengisian: "Tafsir – Kitab Tafsir Ibn Kathir", kadar: 100, sarapan: 0 },
    { ke: 4, penceramah: "Ustaz Jamingan bin Sukran", pengisian: "Fiqh – Kitab Hukum Hakam Solat Berjamaah", kadar: 100, sarapan: 0 },
    { ke: 5, penceramah: "Ustaz Nor Sakini bin Pasikah", pengisian: "Tafsir – Kitab Tafsir Ibn Kathir", kadar: 100, sarapan: 0 },
  ]},
  // ISNIN Maghrib
  { hari: "Isnin", waktu: "Maghrib", minggu: [
    { ke: 1, penceramah: "Ustaz Khairul Syah bin Ahmad", pengisian: "Tasauf – Kitab Nashaihul'ibad", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Khairul Syah bin Ahmad", pengisian: "Tasauf – Kitab Nashaihul'ibad", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustaz Khairul Syah bin Ahmad", pengisian: "Tasauf – Kitab Nashaihul'ibad", kadar: 100, sarapan: 0 },
    { ke: 4, penceramah: "Ustaz Che Nur Azizi Aizuddin bin Che Abd Kadir", pengisian: "Fiqh – Kitab Wisyahul Afrah Waisbahul Falah", kadar: 100, sarapan: 0 },
    { ke: 5, penceramah: "Ustaz Khairul Syah bin Ahmad", pengisian: "Tasauf – Kitab Nashaihul'ibad", kadar: 100, sarapan: 0 },
  ]},
  // SELASA Duha
  { hari: "Selasa", waktu: "Duha", minggu: [
    { ke: 1, penceramah: "Ustaz Hj. Tajuddin bin Abd Halim", pengisian: "Wirid Khujakan", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Hj. Tajuddin bin Abd Halim", pengisian: "Wirid Khujakan", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustazah Hajah Maryamah binti Kamijan", pengisian: "Tahsin Al-Quran", kadar: 0, sarapan: 0 },
    { ke: 4, penceramah: "Ustazah Hajah Maryamah binti Kamijan", pengisian: "Tahsin Al-Quran", kadar: 0, sarapan: 0 },
  ]},
  // SELASA Maghrib
  { hari: "Selasa", waktu: "Maghrib", minggu: [
    { ke: 1, penceramah: "Ustaz Masiat bin Abd Hamid", pengisian: "Tajwid & Tafsir", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Masiat bin Abd Hamid", pengisian: "Tajwid & Tafsir", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustaz Masiat bin Abd Hamid", pengisian: "Tajwid & Tafsir", kadar: 100, sarapan: 0 },
    { ke: 4, penceramah: "Ustaz Masiat bin Abd Hamid", pengisian: "Tajwid & Tafsir", kadar: 100, sarapan: 0 },
    { ke: 5, penceramah: "Ustaz Masiat bin Abd Hamid", pengisian: "Tajwid & Tafsir", kadar: 100, sarapan: 0 },
  ]},
  // RABU Duha
  { hari: "Rabu", waktu: "Duha", minggu: [
    { ke: 1, penceramah: "Ustaz Hj. Paruddin bin Md. Naroh", pengisian: "Fiqh – Kitab Panduan Ilmu Fiqh, Bab Solat", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Hj. Paruddin bin Md. Naroh", pengisian: "Fiqh – Kitab Panduan Ilmu Fiqh, Bab Solat", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustaz Hj. Paruddin bin Md. Naroh", pengisian: "Fiqh – Kitab Panduan Ilmu Fiqh, Bab Solat", kadar: 100, sarapan: 0 },
    { ke: 4, penceramah: "Ustaz Hj. Paruddin bin Md. Naroh", pengisian: "Fiqh – Kitab Panduan Ilmu Fiqh, Bab Solat", kadar: 100, sarapan: 0 },
    { ke: 5, penceramah: "Ustaz Hj. Paruddin bin Md. Naroh", pengisian: "Fiqh – Kitab Panduan Ilmu Fiqh, Bab Solat", kadar: 100, sarapan: 0 },
  ]},
  // RABU Maghrib
  { hari: "Rabu", waktu: "Maghrib", minggu: [
    { ke: 1, penceramah: "Ustaz Norhakim bin Rafique", pengisian: "Pengajian Am", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Hj. Ilham bin Imam", pengisian: "Hadith – Kitab Riyadhus Salihin", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustaz Fadhil bin Muhammad Amin", pengisian: "Wirid Ratib Al-Atas", kadar: 100, sarapan: 0 },
    { ke: 4, penceramah: "Ustaz Hj. Ilham bin Imam", pengisian: "Hadith – Kitab Riyadhus Salihin", kadar: 100, sarapan: 0 },
    { ke: 5, penceramah: "Ustaz Hj. Ilham bin Imam", pengisian: "Hadith – Kitab Riyadhus Salihin", kadar: 100, sarapan: 0 },
  ]},
  // KHAMIS Duha (Minggu 1 & 2 sahaja)
  { hari: "Khamis", waktu: "Duha", minggu: [
    { ke: 1, penceramah: "Ustazah Zabediah binti Othman", pengisian: "Pengurusan Jenazah", kadar: 0, sarapan: 0 },
    { ke: 2, penceramah: "Ustazah Zabediah binti Othman", pengisian: "Pengurusan Jenazah", kadar: 0, sarapan: 0 },
  ]},
  // KHAMIS Maghrib (malam Jumaat) — Majlis Yasin dan Tahlil mingguan oleh pegawai masjid (tiada saguhati)
  { hari: "Khamis", waktu: "Maghrib", minggu: [
    { ke: 1, penceramah: "Pegawai Bertugas", jenisProgram: "Majlis Yasin dan Tahlil", pengisian: "Bacaan Yasin dan Tahlil", kadar: 0, sarapan: 0 },
    { ke: 2, penceramah: "Pegawai Bertugas", jenisProgram: "Majlis Yasin dan Tahlil", pengisian: "Bacaan Yasin dan Tahlil", kadar: 0, sarapan: 0 },
    { ke: 3, penceramah: "Pegawai Bertugas", jenisProgram: "Majlis Yasin dan Tahlil", pengisian: "Bacaan Yasin dan Tahlil", kadar: 0, sarapan: 0 },
    { ke: 4, penceramah: "Pegawai Bertugas", jenisProgram: "Majlis Yasin dan Tahlil", pengisian: "Bacaan Yasin dan Tahlil", kadar: 0, sarapan: 0 },
  ]},
  // JUMAAT Tazkirah
  { hari: "Jumaat", waktu: "Jumaat", minggu: [
    { ke: 1, penceramah: "Ustaz Iskandar bin Hamzah", pengisian: "Tazkirah Jumaat", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Omar bin Abu Bakar", pengisian: "Tazkirah Jumaat", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustaz Hafizul Izani bin Lutfi Amir", pengisian: "Tazkirah Jumaat", kadar: 100, sarapan: 0 },
    { ke: 4, penceramah: "Ustaz Norhisham bin Jaliman", pengisian: "Tazkirah Jumaat", kadar: 100, sarapan: 0 },
    { ke: 5, penceramah: "Ustaz Lutfi bin Abdul Latif", pengisian: "Tazkirah Jumaat", kadar: 100, sarapan: 0 },
  ]},
  // JUMAAT Maghrib
  { hari: "Jumaat", waktu: "Maghrib", minggu: [
    { ke: 1, penceramah: "Ustaz Hj. Ishak bin Nor", pengisian: "Tauhid", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Ahmad Faiz bin Abd Rashid", pengisian: "Tasauf – Kitab Mukashafah Al-Qulub", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustaz Hj. Paruddin bin Md. Naroh", pengisian: "Fiqh", kadar: 100, sarapan: 0 },
    { ke: 4, penceramah: "Ustaz Ahmad Faiz bin Abd Rashid", pengisian: "Tasauf – Kitab Mukashafah Al-Qulub", kadar: 100, sarapan: 0 },
    { ke: 5, penceramah: "Ustaz Omar bin Abu Bakar", pengisian: "Pengajian Am", kadar: 100, sarapan: 0 },
  ]},
  // SABTU Maghrib
  { hari: "Sabtu", waktu: "Maghrib", minggu: [
    { ke: 1, penceramah: "Ustaz Aiman bin Muhammad", pengisian: "Hadith", kadar: 100, sarapan: 0 },
    { ke: 2, penceramah: "Ustaz Aiman bin Muhammad", pengisian: "Hadith", kadar: 100, sarapan: 0 },
    { ke: 3, penceramah: "Ustaz Hj. Mohamad bin Abdullah", pengisian: "Sirah Nabawiyah", kadar: 100, sarapan: 0 },
    { ke: 4, penceramah: "Ustaz Hj. Mohamad bin Abdullah", pengisian: "Sirah Nabawiyah", kadar: 100, sarapan: 0 },
    { ke: 5, penceramah: "Ustaz Hj. Mohamad bin Abdullah", pengisian: "Sirah Nabawiyah", kadar: 100, sarapan: 0 },
  ]},
]
