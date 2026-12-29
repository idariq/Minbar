// Latar poster program besar: foto masjid sendiri dan koleksi gambar dalam /public/poster (dimuat apabila diperlukan sahaja).
// Setiap `id` ada dua fail: `id`.webp (penuh) dan `id`-kecil.webp (pilihan).
import { getNamaProgram } from "./program.js"

/** `fx`, `fy` = titik tumpuan gambar (0–1). `naik` = gambar dianjak ke atas (px) pada poster telefon supaya bahagian bawahnya tidak dilindungi tulisan; negatif = diturunkan.
 *  `balik` = dicermin pada poster TV supaya tumpuannya di sebelah kanan; jangan sekali-kali untuk tempat sebenar atau gambar bertulisan.
 *  `tvX`, `tvY` = tepi kiri dan kedudukan menegak (0–1) gambar pada TV. `gelap` = warna di belakang tulisan, `atas` = khas untuk bahagian atas,
 *  `isi` = latar bulatan penceramah, `emas` = warna aksen.
 * "menara": ayat al-Quran pada dinding di bahagian bawah gambar mesti kekal di luar atau tertutup sepenuhnya, bukan di belakang tulisan. */
export const LATAR = {
  masjid: { nama: "Masjid kita" },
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
  payung: { nama: "Payung Masjid Nabawi", fx: 0.5, fy: 1, tvX: 600, tvY: 0.76, gelap: "14,46,66", isi: "66,120,142", emas: "#ffdfae" },
  "menara-nabawi": { nama: "Menara Masjid Nabawi", fx: 0.52, fy: 0, naik: -90, tvY: 0.3, gelap: "18,36,48", isi: "70,112,130", emas: "#ffdfae" },
  menara: { nama: "Menara dan langit", fx: 0.5, fy: 0, naik: -240, tvX: 560, gelap: "20,32,36", isi: "78,106,114", emas: "#ffe2b4" },
}
export const failLatar = (id, kecil) => `/poster/${kecil ? `${id}-kecil` : id === "masjid" ? "masjid-malam" : id}.webp`

// Gambar yang sesuai dengan nama program atau tajuknya; yang pertama menjadi pilihan awal.
const PADANAN = [
  [/hijrah/i, ["kafilah", "lembah"]],
  [/israk|mikraj/i, ["halaman", "masjid-air"]],
  [/nisfu|syaaban/i, ["halaman", "tasbih"]],
  [/maulid|rasul|nabi|selawat|sirah/i, ["payung", "menara-nabawi", "kampung", "gerbang"]],
  [/nuzul|khatam|qur['’]?an|ramadan|terawih/i, ["rehal", "tasbih"]],
  [/tahlil|akhirat|kematian|musibah|sabar/i, ["tasik", "sungai", "tasbih"]],
  [/qiam|zikir|doa|taubat/i, ["tasbih", "tasik"]],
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
