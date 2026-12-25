// Rona poster setiap program. Setiap satu mesti mudah dibezakan sekali pandang di WhatsApp.
// gelap = kaki & bingkai, utama = petak tarikh (teks putih di atasnya), cerah = topik & mihrab, pudar = tona lembut.
// langit (pilihan) = gradien menegak khas; awan (pilihan) = warna awan jika bukan daripada `cerah`.
import { MAJLIS_BESAR_DATA } from "../konstanta.js"
import { getNamaProgram } from "../program.js"

const RONA_WAKTU = {
  Subuh: { gelap: "#14205c", utama: "#2b4bb5", cerah: "#d5dfff", pudar: "#fff0e2", awan: "#ffe1cf",
    langit: [[0, "#1c3384"], [0.36, "#3a5dbd"], [0.58, "#8c93d2"], [0.78, "#f0ae98"], [1, "#ffd79a"]] },
  Duha: { gelap: "#5f4000", utama: "#a06e00", cerah: "#ffe58f", pudar: "#fff5d2" },
  Zohor: { gelap: "#0b4a55", utama: "#0e7490", cerah: "#b5eefa", pudar: "#e2f8fd" },
  Asar: { gelap: "#702206", utama: "#c2410c", cerah: "#ffcfae", pudar: "#ffe9da" },
  Jumaat: { gelap: "#07382a", utama: "#0f7a55", cerah: "#b0f0d4", pudar: "#dcf8ec" },
  Maghrib: { gelap: "#3a1440", utama: "#a8324a", cerah: "#ffcf9e", pudar: "#ffecd9",
    langit: [[0, "#2b1145"], [0.45, "#7d2352"], [0.8, "#d4563c"], [1, "#f08a3c"]] },
  Isyak: { gelap: "#2c1157", utama: "#5f2bb0", cerah: "#dcc8ff", pudar: "#f0e8ff" },
}
const RONA_MAJLIS = { gelap: "#0a2e3d", utama: "#12637a", cerah: "#ffe3a0", pudar: "#fdf2d5" }
const RONA_PROGRAM = {
  "Kelas Muslimat": { gelap: "#6d1546", utama: "#c02a78", cerah: "#ffc9e2", pudar: "#ffe8f3" },
  "Majlis Zikir": { gelap: "#0b3f3c", utama: "#0f766e", cerah: "#b5f2e8", pudar: "#e0faf5" },
  "Majlis Yasin dan Tahlil": { gelap: "#3b2417", utama: "#7a4a2b", cerah: "#f3d3b0", pudar: "#fbeee0" },
  "Kelas Pegawai": { gelap: "#1e293b", utama: "#475569", cerah: "#dbe4ef", pudar: "#eef2f7" },
}

export function ronaPoster(slot) {
  const nama = getNamaProgram(slot)
  if (RONA_PROGRAM[nama]) return RONA_PROGRAM[nama]
  if (MAJLIS_BESAR_DATA[nama] || nama.startsWith("Program ")) return RONA_MAJLIS
  return RONA_WAKTU[slot.waktu] || RONA_MAJLIS
}
