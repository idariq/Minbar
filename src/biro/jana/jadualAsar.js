// Jadual Kuliah Asar Ramadan: satu baris setiap hari dengan nama dan gambar penceramah, dan petak 1 hingga 30 Ramadan. Rupanya dikongsi dengan poster Qiamullail (kepalaRamadan.js).
// Penceramah tetap mengikut hari, jadi nama dan gambarnya dinyatakan sekali; setiap petak hanya tarikh.
import { PENGAJIAN_AM } from "../konstanta.js"
import { HARI_MINGGU, pengisianAsar, tahunHijri } from "../musim.js"
import { cariPenceramahDalam } from "../slot.js"
import { formatTarikh, hariDari, tambahHari } from "../tarikh.js"
import { muatImej } from "./foto.js"
import { bawahSenarai, lukisKepalaRamadan, lukisSenaraiRamadan } from "./kepalaRamadan.js"
import { BLN, KAKI, W, lukisKaki, pastikanFon } from "./kertas.js"
import { ronaPoster } from "./ronaPoster.js"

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
  // Satu baris setiap hari, bermula dengan hari 1 Ramadan supaya petaknya menurun 1 hingga 7, 8 hingga 14 …
  const baris = hari.slice(0, 7).map(({ iso }, i) => {
    const h = hariDari(iso), [utama, cerah] = RONA_HARI[HARI_MINGGU.indexOf(h)]
    const a = musim.asar.find(x => x.hari === h) || {}
    return { hari: h, nama: a.penceramah?.trim() || "", kosong: "Akan dimaklumkan", sub: a.penceramah && (pengisianAsar(a) || PENGAJIAN_AM), rona: { utama, cerah }, petak: hari.filter((_, k) => k % 7 === i).map(d => [String(d.ke), formatTarikh(d.iso)]) }
  })
  const [logo, masjidImg] = await Promise.all([
    muatImej("/logo-masjid.jpg"), muatImej("/masjid-siang.webp"), pastikanFon(),
    ...baris.map(async b => { const url = cariPenceramahDalam(semPenceramah, b.nama)?.gambar_url; if (url) b.foto = await muatImej(url) }),
  ])
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d")
  canvas.width = W; canvas.height = bawahSenarai(baris.length) + 14 + KAKI
  const rona = ronaPoster({ waktu: "Asar" }), tahun = tahunHijri(musim.mula)
  lukisKepalaRamadan(ctx, { H: canvas.height, rona, masjidImg, ayat: AYAT, tajuk: "Kuliah Asar", sub: `Sepanjang Ramadan${tahun ? ` ${tahun}H` : ""}`, pelita: rona.gelap,
    pil: [julatPenuh(musim.mula, tambahHari(musim.raya, -1)), musim.masaAsar] })

  lukisSenaraiRamadan(ctx, { rona, kepala: ["Penceramah", `1 hingga ${hari.length} Ramadan`], petak: { bil: 5, lebar: 88, saiz: 54 }, baris })
  lukisKaki(ctx, logo, rona.gelap, masjid, { nota: ["Muslimin dan Muslimat", "dijemput hadir"] })
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename: `Jadual Kuliah Asar Ramadan ${tahun || musim.mula.slice(0, 4)}.png`, tajuk: "Jadual Kuliah Asar Ramadan" })
}
