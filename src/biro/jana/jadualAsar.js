// Jadual Kuliah Asar Ramadan: satu baris setiap hari dengan nama dan gambar penceramah, dan petak 1 hingga 30 Ramadan. Bahagian atasnya sama dengan poster Qiamullail (kepalaRamadan.js).
// Penceramah tetap mengikut hari, jadi nama dan gambarnya dinyatakan sekali; setiap petak hanya tarikh.
import { HARI_MINGGU, tahunHijri } from "../musim.js"
import { cariPenceramahDalam } from "../slot.js"
import { formatTarikh, hariDari, tambahHari } from "../tarikh.js"
import { muatImej } from "./foto.js"
import { PANEL_Y, lukisKepalaRamadan } from "./kepalaRamadan.js"
import { BLN, KAKI, KELABU, KERTAS, TINTA, W, berbayang, campur, lukisFotoBulat, lukisKaki, muatTeks, pastikanFon, penulis } from "./kertas.js"
import { ronaPoster } from "./ronaPoster.js"

const TEPI = 24, SELA = 10, KEPALA_Y = PANEL_Y + 62, KEPALA_T = 62, BARIS_Y = KEPALA_Y + KEPALA_T + SELA, BARIS_T = 152, HARI_L = 156
const PETAK_L = 88, PETAK_X = W - TEPI - 12 - (PETAK_L * 5 + 5 * 4) // lima petak: setiap hari berulang paling banyak lima kali
const AYAT = {
  ayat: "شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ",
  terjemah: "Bulan Ramadan yang diturunkan padanya Al-Quran, menjadi petunjuk bagi manusia.", src: "Surah Al-Baqarah: 185",
}
const RONA_HARI = [ // [utama, cerah] Isnin–Ahad: teks putih boleh dibaca di atas `utama`
  ["#2b4bb5", "#d5dfff"], ["#1b7a43", "#c9f0d8"], ["#946500", "#fff0b8"], ["#5f2bb0", "#dcc8ff"], ["#b8265c", "#ffcfe0"], ["#c2410c", "#ffe2c2"], ["#0f766e", "#b5f2e8"],
]

/** Semua hari Ramadan: [{ ke, iso }, …]. */
export function hariRamadan({ mula, raya }) {
  const hari = []
  for (let iso = mula, ke = 1; iso < raya; iso = tambahHari(iso, 1), ke++) hari.push({ ke, iso })
  return hari
}

/** "8 Februari – 9 Mac 2027" */
function julatPenuh(dari, hingga) {
  const t = (iso, tahun) => `${+iso.slice(8)} ${BLN[+iso.slice(5, 7) - 1]}${tahun ? ` ${iso.slice(0, 4)}` : ""}`
  return `${t(dari, dari.slice(0, 4) !== hingga.slice(0, 4))} – ${t(hingga, true)}`
}

export async function janaJadualAsar({ musim, masjid = "Masjid Parit Setongkat", semPenceramah, setPratontonPoster }) {
  const hari = hariRamadan(musim)
  const baris = hari.slice(0, 7).map(({ iso }, i) => {
    const h = hariDari(iso), [utama, cerah] = RONA_HARI[HARI_MINGGU.indexOf(h)]
    return { hari: h, nama: musim.asar.find(a => a.hari === h)?.penceramah?.trim() || "", rona: { utama, cerah }, tarikh: hari.filter((_, k) => k % 7 === i) }
  })
  const [logo, masjidImg] = await Promise.all([
    muatImej("/logo-masjid.jpg"), muatImej("/masjid-siang.webp"), pastikanFon(),
    ...baris.map(async b => { const url = cariPenceramahDalam(semPenceramah, b.nama)?.gambar_url; if (url) b.foto = await muatImej(url) }),
  ])
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), tulis = penulis(ctx)
  const kotak = (x, y, l, t, r, warna) => { ctx.fillStyle = warna; ctx.beginPath(); ctx.roundRect(x, y, l, t, r); ctx.fill() }
  canvas.width = W; canvas.height = BARIS_Y + baris.length * (BARIS_T + SELA) + 14 + KAKI
  const rona = ronaPoster({ waktu: "Asar" }), tahun = tahunHijri(musim.mula)
  lukisKepalaRamadan(ctx, { H: canvas.height, rona, masjidImg, ayat: AYAT, tajuk: "Kuliah Asar", sub: `Sepanjang Ramadan${tahun ? ` ${tahun}H` : ""}`, pelita: rona.gelap,
    pil: [julatPenuh(musim.mula, tambahHari(musim.raya, -1)), musim.masaAsar] })

  // ── Kepala: penceramah di kiri, hari Ramadan di kanan ──
  kotak(TEPI, KEPALA_Y, PETAK_X - 12 - TEPI, KEPALA_T, 20, campur("#ffffff", rona.utama, 0.16)); kotak(PETAK_X - 4, KEPALA_Y, W - TEPI - PETAK_X + 4, KEPALA_T, 20, rona.utama)
  tulis("Penceramah", (TEPI + PETAK_X - 12) / 2, KEPALA_Y + 43, 800, 34, rona.gelap, "center")
  tulis(`1 hingga ${hari.length} Ramadan`, (PETAK_X - 4 + W - TEPI) / 2, KEPALA_Y + 43, 800, 36, "#fff", "center")

  // ── Satu baris setiap hari, bermula dengan hari 1 Ramadan supaya petaknya menurun 1 hingga 7, 8 hingga 14 … ──
  baris.forEach((b, i) => {
    const y = BARIS_Y + i * (BARIS_T + SELA), { utama } = b.rona, tengah = TEPI + HARI_L / 2, namaX = TEPI + HARI_L + 18
    berbayang(ctx, () => kotak(TEPI, y, W - TEPI * 2, BARIS_T, 26, campur("#ffffff", utama, 0.12)), 8, 0.18)
    kotak(TEPI, y, HARI_L, BARIS_T, 26, utama)
    tulis(b.hari, tengah, y + 37, 800, 33, "#fff", "center")
    lukisFotoBulat(ctx, b.foto, tengah, y + 95, 48, b.rona)
    const nama = muatTeks(ctx, b.nama || "Akan dimaklumkan", 800, PETAK_X - 14 - namaX, 38, 29), jarak = nama.saiz * 1.14
    nama.baris.forEach((n, k) => tulis(n, namaX, y + BARIS_T / 2 - nama.baris.length * jarak / 2 + k * jarak + nama.saiz * 0.92, 800, nama.saiz, b.nama ? TINTA : KELABU))
    b.tarikh.forEach((d, k) => {
      const x = PETAK_X + k * (PETAK_L + 5), cx = x + PETAK_L / 2
      kotak(x, y + 16, PETAK_L, BARIS_T - 32, 18, KERTAS)
      tulis(String(d.ke), cx, y + 78, 800, 54, utama, "center"); tulis(formatTarikh(d.iso), cx, y + 116, 700, 26, TINTA, "center")
    })
  })

  lukisKaki(ctx, logo, rona.gelap, masjid, { nota: ["Muslimin dan Muslimat", "dijemput hadir"] })
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename: `Jadual Kuliah Asar Ramadan ${tahun || musim.mula.slice(0, 4)}.png`, tajuk: "Jadual Kuliah Asar Ramadan" })
}
