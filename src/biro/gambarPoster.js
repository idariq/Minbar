// Latar poster program besar: foto masjid sendiri dan koleksi gambar dalam /public/poster (dimuat apabila diperlukan sahaja).
// Setiap `id` ada dua fail: `id`.webp (penuh) dan `id`-kecil.webp (pilihan).
import { getNamaProgram } from "./program.js"
import { ubahanPoster } from "./drafPoster.js"

/** `fx`, `fy` = titik tumpuan gambar (0–1). `naik` = gambar dianjak ke atas (px) pada poster telefon supaya bahagian bawahnya tidak dilindungi tulisan; negatif = diturunkan.
 *  `balik` = dicermin pada poster TV supaya tumpuannya di sebelah kanan; jangan sekali-kali untuk tempat sebenar atau gambar bertulisan.
 *  `tvX`, `tvY` = tepi kiri dan kedudukan menegak (0–1) gambar pada TV. `gelap` = warna di belakang tulisan, `atas` = khas untuk bahagian atas,
 *  `isi` = latar bulatan penceramah, `emas` = warna aksen.
 *  `jaga` = [atas, bawah] (0–1) bahagian gambar yang tidak boleh berada di belakang tulisan (mushaf, dinding berayat); gambar dianjak ikut panjang tulisan.
 *  `suci` = tempat suci yang dikenali: gambar penceramah sentiasa dalam bulatan, supaya tidak nampak seolah-olah bergambar di sana.
 *  `failTv` = ada gambar berasingan untuk TV. `langit` = gambar ini ialah langit di belakang foto masjid kita: [x, y, skala] pada telefon dan TV.
 * "menara": ayat al-Quran pada dinding di bahagian bawah gambar mesti kekal di luar atau tertutup sepenuhnya, bukan di belakang tulisan. */
export const LATAR = {
  masjid: { nama: "Masjid kita" },
  "masjid-bintang": { nama: "Masjid kita, langit berbintang", langit: { telefon: [-20, -30, 0.72], tv: [0, -700, 1.225] }, gelap: "4,20,38", isi: "40,90,130", emas: "#f5d9a4" },
  "masjid-sabit": { nama: "Masjid kita, anak bulan", langit: { telefon: [-260, -255, 0.85], tv: [340, -760, 1.12] }, gelap: "38,34,62", isi: "104,92,140", emas: "#ffd9a8" },
  "aqsa-malam": { nama: "Kubah Batu, Al-Aqsa (malam)", suci: true, failTv: true, fx: 0.5, fy: 0, jaga: [0.33, 0.72], tvX: 520, tvY: 0.3, gelap: "3,16,32", isi: "40,90,130", emas: "#f7cfa0" },
  aqsa: { nama: "Kubah Batu, Al-Aqsa (senja)", suci: true, fx: 0.51, fy: 0, naik: 140, jaga: [0.37, 0.74], tvX: 500, tvY: 0.62, gelap: "16,28,62", isi: "74,96,150", emas: "#ffd58f" },
  "anak-bulan": { nama: "Anak bulan dan menara", fx: 0.5, naik: 60, tvX: 600, tvY: 0.42, gelap: "18,38,46", isi: "78,120,128", emas: "#ffd999" },
  purnama: { nama: "Bulan penuh", fx: 0.55, fy: 0.6, naik: 60, tvX: 560, tvY: 0.42, gelap: "8,14,34", isi: "60,70,110", emas: "#ffdf9e" },
  iftar: { nama: "Pelita dan kurma", fx: 0.52, fy: 0, naik: 10, tvX: 560, tvY: 0.52, gelap: "26,16,16", isi: "120,72,56", emas: "#ffc48a" },
  mushaf: { nama: "Mushaf di atas rehal", fx: 0.43, jaga: [0.37, 0.6], tvX: 745, tvY: 0.45, gelap: "30,20,14", isi: "124,94,72", emas: "#ffdcae" },
  kafilah: { nama: "Kafilah unta", fx: 0.36, naik: 330, balik: true, atas: "27,45,74", gelap: "62,32,14", isi: "150,104,66", emas: "#ffd9a0" },
  lembah: { nama: "Lembah berbatu", fx: 0.58, naik: 160, gelap: "50,29,18", isi: "138,92,66", emas: "#ffd9a8" },
  kampung: { nama: "Kampung kurma", fx: 0.42, naik: 200, gelap: "45,30,27", isi: "128,92,72", emas: "#ffd49a" },
  gerbang: { nama: "Gerbang dan pelita", fx: 0.5, naik: 200, gelap: "42,30,24", isi: "124,96,74", emas: "#ffd8a0" },
  halaman: { nama: "Halaman masjid", fx: 0.52, gelap: "13,20,48", isi: "74,84,120", emas: "#ffd58f" },
  tasbih: { nama: "Pelita dan tasbih", fx: 0.42, naik: 260, gelap: "34,22,30", isi: "110,82,98", emas: "#ffcf8c" },
  rehal: { nama: "Pelita di tepi laut", fx: 0.72, naik: 300, gelap: "32,28,44", isi: "98,88,116", emas: "#ffd49a" },
  "masjid-air": { nama: "Masjid tepi air", fx: 0.7, gelap: "14,24,52", isi: "68,92,140", emas: "#ffd9a0" },
  kabus: { nama: "Masjid berkabus", fx: 0.67, gelap: "24,38,34", isi: "92,118,104", emas: "#ffdcae" },
  sungai: { nama: "Sungai dan bukit", fx: 0.62, naik: 280, gelap: "22,28,36", isi: "84,100,116", emas: "#ffdcae" },
  tasik: { nama: "Tasik berkabus", fx: 0.5, naik: 260, gelap: "22,30,50", isi: "84,100,130", emas: "#ffd9b0" },
  zaitun: { nama: "Dahan zaitun", fx: 0.45, gelap: "36,36,22", isi: "112,112,78", emas: "#ffe2a0" },
  payung: { nama: "Payung Masjid Nabawi", suci: true, fx: 0.5, fy: 1, tvX: 600, tvY: 0.76, gelap: "14,46,66", isi: "66,120,142", emas: "#ffdfae" },
  "menara-nabawi": { nama: "Menara Masjid Nabawi", suci: true, fx: 0.52, fy: 0, naik: -90, tvY: 0.3, gelap: "18,36,48", isi: "70,112,130", emas: "#ffdfae" },
  menara: { nama: "Menara dan langit", fx: 0.5, fy: 0, naik: -240, tvX: 560, gelap: "20,32,36", isi: "78,106,114", emas: "#ffe2b4" },
}
export const failLatar = (id, kecil) => `/poster/${kecil ? `${id}-kecil` : id === "masjid" ? "masjid-malam" : id}.webp`

// Gambar yang sesuai dengan nama program atau tajuknya; yang pertama menjadi pilihan awal.
const PADANAN = [
  [/hijrah/i, ["kafilah", "lembah"]],
  [/israk|mikraj/i, ["aqsa-malam", "aqsa", "masjid-bintang", "halaman"]],
  [/aqsa|palestin|gaza/i, ["aqsa", "aqsa-malam"]],
  [/nisfu|syaaban/i, ["purnama", "masjid-bintang", "tasbih"]],
  [/maulid|rasul|nabi|selawat|sirah/i, ["payung", "menara-nabawi", "kampung", "purnama"]],
  [/iftar|berbuka|moreh/i, ["iftar", "masjid-sabit"]],
  [/nuzul|khatam|tadarus|qur['’]?an/i, ["mushaf", "rehal"]],
  [/ramadan|terawih/i, ["masjid-sabit", "anak-bulan", "iftar", "rehal"]],
  [/syawal|aidilfitri/i, ["masjid-sabit", "anak-bulan"]],
  [/tahlil|akhirat|kematian|musibah|sabar/i, ["tasik", "sungai", "tasbih"]],
  [/qiam|zikir|doa|taubat/i, ["masjid-bintang", "tasbih", "tasik"]],
  [/subuh/i, ["masjid-air", "kabus"]],
  [/solat|azan/i, ["menara", "masjid-air"]],
  [/syukur|rezeki|alam/i, ["sungai", "zaitun"]],
  [/keluarga|ibu|bapa|anak|ilmu|jiran|remaja/i, ["zaitun", "gerbang"]],
]

/** Semua latar, yang paling sesuai dengan program dahulu; "Masjid kita" sentiasa antara empat yang pertama. */
export function susunLatar(slot) {
  const sesuai = teks => PADANAN.filter(([pola]) => pola.test(teks)).flatMap(([, id]) => id)
  const umum = ["Subuh", "Duha"].includes(slot.waktu) ? ["kabus", "masjid-air"] : ["halaman", "masjid-air"]
  const utama = [...new Set([...sesuai(getNamaProgram(slot)), ...sesuai(slot.pengisian || ""), ...umum])]
  return [...new Set([...utama.slice(0, 3), "masjid", ...utama, ...Object.keys(LATAR)])]
}

/** Latar yang dipilih untuk program itu, atau cadangan pertama. */
export const latarSlot = slot => (LATAR[slot.latarPoster] ? slot.latarPoster : susunLatar(slot)[0])

/** Simpan draf poster ke dalam program; pilihan yang sama dengan asal tidak disimpan supaya poster terus mengikut maklumat program. */
export function simpanDraf(slot, { latar, ubah }) {
  if (latar === susunLatar(slot)[0]) delete slot.latarPoster; else slot.latarPoster = latar
  const u = ubahanPoster(ubah)
  if (u) slot.ubahPoster = u; else delete slot.ubahPoster
}
