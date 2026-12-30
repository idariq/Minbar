// Rona poster setiap program. Setiap satu mesti mudah dibezakan sekali pandang di WhatsApp.
// gelap = kaki & bingkai, utama = petak tarikh (teks putih di atasnya), cerah = tajuk kecil & bingkai penceramah, pudar = tona lembut.
// langit (pilihan) = gradien menegak khas; awan (pilihan) = warna awan jika bukan daripada `cerah`.
// kad (pilihan) = warna kad poster malam jika campuran pudar dan cerah tidak serona.
// busur (pilihan) = warna busur di belakang masjid jika `utama` terlalu terang untuk langitnya.
// petak (pilihan) = latar baris dalam jadual jika campuran `utama` nampak kelabu seperti kuliah yang ditangguhkan.
// terang (pilihan) = warna langit siang jika `cerah` tidak serona dengan `utama`.
import { majlisBesar } from "../konstanta.js"
import { getNamaProgram } from "../program.js"
import { campur } from "./kertas.js"

const RONA_WAKTU = {
  Subuh: { gelap: "#14205c", utama: "#2b4bb5", cerah: "#d5dfff", pudar: "#fff0e2", awan: "#cfc3dc", kad: "#e4ebff", busur: "#1d3589",
    langit: [[0, "#0d1740"], [0.34, "#1f357f"], [0.5, "#4a549f"], [0.62, "#a77c9c"], [0.74, "#eba386"]] },
  Duha: { gelap: "#5f4000", utama: "#8f6200", cerah: "#fff0b8", pudar: "#fff9e3", awan: "#ffffff",
    langit: [[0, "#8a5c00"], [0.36, "#ad7800"], [0.6, "#dba21f"], [0.8, "#f6cb57"], [1, "#ffeaa3"]] },
  Zohor: { gelap: "#0b4a55", utama: "#0e7490", cerah: "#b5eefa", pudar: "#e2f8fd" },
  Asar: { gelap: "#702206", utama: "#c2410c", cerah: "#ffe2c2", pudar: "#fff1e0", awan: "#fff3e0",
    langit: [[0, "#a93a0a"], [0.36, "#cc5510"], [0.6, "#ea8a33"], [0.8, "#f8b866"], [1, "#ffdf9e"]] },
  Jumaat: { gelap: "#0b4a6f", utama: "#0874ad", cerah: "#d6f0ff", pudar: "#ecf8ff", awan: "#ffffff",
    langit: [[0, "#0768a0"], [0.36, "#0f86c4"], [0.6, "#4db5e6"], [0.8, "#a3dcf7"], [1, "#e3f6ff"]] },
  Maghrib: { gelap: "#3a1440", utama: "#a8324a", cerah: "#ffcf9e", pudar: "#ffecd9",
    langit: [[0, "#2b1145"], [0.45, "#7d2352"], [0.8, "#d4563c"], [1, "#f08a3c"]] },
  Isyak: { gelap: "#2c1157", utama: "#5f2bb0", cerah: "#dcc8ff", pudar: "#f0e8ff" },
}
const RONA_MAJLIS = { gelap: "#0a2e3d", utama: "#12637a", cerah: "#ffe3a0", pudar: "#fdf2d5", terang: "#a9dcea" }
const RONA_PROGRAM = {
  "Kelas Muslimat": { gelap: "#6d1546", utama: "#c02a78", cerah: "#ffc9e2", pudar: "#ffe8f3" },
  "Majlis Zikir": { gelap: "#0b3f3c", utama: "#0f766e", cerah: "#b5f2e8", pudar: "#e0faf5" },
  "Majlis Yasin dan Tahlil": { gelap: "#3b2417", utama: "#7a4a2b", cerah: "#f3d3b0", pudar: "#fbeee0" },
  // Malam emas: kertas krim dan ufuk keemasan, sengaja lain daripada semua kuliah
  "Qiamullail": { gelap: "#0a0e1f", utama: "#1c2546", cerah: "#f2d48a", pudar: "#fff6de", kad: "#fbf0d6", petak: "#fbeecb", awan: "#8f7a4e", busur: "#141a36",
    langit: [[0, "#05070f"], [0.4, "#121831"], [0.62, "#4a3a2c"], [0.8, "#b98a3a"], [1, "#e8c069"]] },
  "Kelas Pegawai": { gelap: "#1e293b", utama: "#475569", cerah: "#dbe4ef", pudar: "#eef2f7" },
}

// Kelas dan majlis boleh diadakan pada mana-mana waktu: warna program kekal, langitnya cerah atau gelap ikut waktu.
const SIANG = { langit: r => [[0, campur(r.gelap, r.utama, 0.8)], [0.36, campur(r.utama, r.terang, 0.08)], [0.6, campur(r.utama, r.terang, 0.42)], [0.8, campur(r.utama, r.terang, 0.78)], [1, r.pudar]], awan: "#ffffff" }
const LANGIT_WAKTU = {
  Subuh: { langit: r => [[0, campur(r.gelap, "#000000", 0.3)], [0.34, campur(r.gelap, r.utama, 0.7)], [0.5, campur(r.utama, "#a77c9c", 0.45)], [0.62, "#a77c9c"], [0.74, "#eba386"]], awan: "#cfc3dc" },
  Duha: SIANG, Zohor: SIANG, Jumaat: SIANG, Asar: SIANG,
  Maghrib: { langit: r => [[0, campur(r.gelap, "#000000", 0.3)], [0.45, campur(r.gelap, r.utama, 0.6)], [0.8, campur(r.utama, "#f08a3c", 0.4)], [1, "#f0a050"]] },
  Isyak: { langit: r => [[0, campur(r.gelap, "#000000", 0.4)], [0.5, r.gelap], [1, r.utama]] },
}
function ikutWaktu(rona, waktu) {
  const w = LANGIT_WAKTU[waktu]
  return w ? { ...rona, langit: w.langit({ terang: rona.cerah, ...rona }), awan: w.awan } : rona
}

/** Rona yang sama tetapi redup, untuk poster makluman. Kecerahan setiap warna dikekalkan supaya teks tetap jelas. */
export function redupkan(rona) {
  const w = c => {
    const [r, g, b] = c[0] === "#" ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).map(Number)
    const kelabu = 0.299 * r + 0.587 * g + 0.114 * b
    return "#" + [r, g, b].map(x => Math.round(x * 0.35 + kelabu * 0.65).toString(16).padStart(2, "0")).join("")
  }
  return Object.fromEntries(Object.entries(rona).map(([k, v]) => [k, Array.isArray(v) ? v.map(([p, c]) => [p, w(c)]) : v && w(v)]))
}

export function ronaPoster(slot) {
  const nama = getNamaProgram(slot)
  if (RONA_PROGRAM[nama]) return ikutWaktu(RONA_PROGRAM[nama], slot.waktu)
  if (slot.programRasmi || majlisBesar(nama) || nama.startsWith("Program ")) return ikutWaktu(RONA_MAJLIS, slot.waktu)
  return RONA_WAKTU[slot.waktu] || RONA_MAJLIS
}
