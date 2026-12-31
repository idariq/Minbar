// Jadual Kuliah Asar Ramadan: satu baris setiap hari dengan nama dan gambar penceramah, dan petak 1 hingga 30 Ramadan. Rupanya dikongsi dengan poster Qiamullail (kepalaRamadan.js).
// Penceramah tetap mengikut hari, jadi nama dan gambarnya dinyatakan sekali; setiap petak hanya tarikh.
import { PENGAJIAN_AM } from "../konstanta.js"
import { hariAsar, mesejAsar } from "../mesejAsar.js"
import { HARI_MINGGU, hariRamadan, pengisianAsar, tahunHijri } from "../musim.js"
import { cariPenceramahDalam } from "../slot.js"
import { formatTarikh, hariDari, tambahHari } from "../tarikh.js"
import { muatImej } from "./foto.js"
import { PANEL_Y, bawahSenarai, lukisKepalaRamadan, lukisSenaraiRamadan } from "./kepalaRamadan.js"
import { BLN, KAKI, TINTA, W, berbayang, campur, lukisFotoBulat, lukisKaki, muatTeks, pastikanFon, penulis } from "./kertas.js"
import { ronaPoster } from "./ronaPoster.js"

const AYAT = {
  ayat: "شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ",
  terjemah: "Bulan Ramadan yang diturunkan padanya Al-Quran, menjadi petunjuk bagi manusia.", src: "Surah Al-Baqarah: 185",
}
const RONA_HARI = [ // [utama, cerah] Isnin–Ahad: teks putih boleh dibaca di atas `utama`
  ["#2b4bb5", "#d5dfff"], ["#1b7a43", "#c9f0d8"], ["#946500", "#fff0b8"], ["#5f2bb0", "#dcc8ff"], ["#b8265c", "#ffcfe0"], ["#c2410c", "#ffe2c2"], ["#0f766e", "#b5f2e8"],
]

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

/** Kad rujukan seorang penceramah Kuliah Asar: semua tarikhnya sepanjang Ramadan dalam satu kad, dihantar melalui WhatsApp bersama `mesejAsar`. */
export async function janaKadAsar({ musim, nama, masjid = "Masjid Parit Setongkat", semPenceramah, setPratontonPoster }) {
  const p = cariPenceramahDalam(semPenceramah, nama), hari = hariAsar(musim, nama), tahun = tahunHijri(musim.mula), rona = ronaPoster({ waktu: "Asar" })
  const [logo, masjidImg, foto] = await Promise.all([muatImej("/logo-masjid.jpg"), muatImej("/masjid-siang.webp"), p?.gambar_url ? muatImej(p.gambar_url) : null, pastikanFon()])
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), tulis = penulis(ctx)
  const TEPI = 40, NAMA_Y = PANEL_Y + 74, NAMA_T = 250, HARI_Y = NAMA_Y + NAMA_T + 26, KEPALA = 118, PETAK = 196, SELANG = KEPALA + PETAK + 30
  canvas.width = W; canvas.height = HARI_Y + hari.length * SELANG + KAKI
  lukisKepalaRamadan(ctx, { H: canvas.height, rona, masjidImg, ayat: AYAT, tajuk: "Kuliah Asar", sub: `Takwim Ramadan${tahun ? ` ${tahun}H` : ""}`, pelita: rona.gelap, pil: [musim.masaAsar] })
  const kotak = (x, y, l, t, r, warna) => { ctx.fillStyle = warna; ctx.beginPath(); ctx.roundRect(x, y, l, t, r); ctx.fill() }

  lukisFotoBulat(ctx, foto, TEPI + 125, NAMA_Y + 125, 116, { utama: rona.utama, cerah: rona.cerah })
  const nm = muatTeks(ctx, nama, 800, W - TEPI * 2 - 290, 62, 44), tinggi = 44 + nm.baris.length * nm.saiz * 1.14
  const atas = NAMA_Y + (NAMA_T - tinggi) / 2
  tulis("Penceramah", TEPI + 286, atas + 28, 700, 34, rona.utama)
  nm.baris.forEach((b, i) => tulis(b, TEPI + 286, atas + 44 + nm.saiz * (0.94 + i * 1.14), 800, nm.saiz, TINTA))

  hari.forEach(({ hari: h, pengisian, tarikh }, i) => {
    const y = HARI_Y + i * SELANG, [utama] = RONA_HARI[HARI_MINGGU.indexOf(h)], lebar = (W - TEPI * 2 - 24 - (tarikh.length - 1) * 10) / tarikh.length
    berbayang(ctx, () => kotak(TEPI, y, W - TEPI * 2, KEPALA + PETAK + 12, 34, campur("#ffffff", utama, 0.14)), 10, 0.2)
    ctx.fillStyle = utama; ctx.beginPath(); ctx.roundRect(TEPI, y, W - TEPI * 2, KEPALA - 12, [34, 34, 0, 0]); ctx.fill()
    const isi = muatTeks(ctx, pengisian, 600, W - TEPI * 2 - 56, 34, 24)
    tulis(`Setiap ${h}`, TEPI + 28, y + 46, 800, 42, "#fff"); tulis(isi.baris.join(" "), TEPI + 28, y + 88, 600, isi.saiz, "#fff")
    tarikh.forEach(({ ke, iso }, k) => {
      const x = TEPI + 12 + k * (lebar + 10), cx = x + lebar / 2
      kotak(x, y + KEPALA, lebar, PETAK, 24, "#fffdf9")
      tulis(String(ke), cx, y + KEPALA + 88, 800, 92, utama, "center"); tulis("Ramadan", cx, y + KEPALA + 126, 700, 30, utama, "center")
      tulis(formatTarikh(iso), cx, y + KEPALA + 172, 800, 38, TINTA, "center")
    })
  })
  lukisKaki(ctx, logo, rona.gelap, masjid, { nota: ["Mohon maklumkan", "jika ada perubahan"] })
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename: `Kad Kuliah Asar Ramadan ${tahun || musim.mula.slice(0, 4)} - ${nama}.png`, tajuk: "Kad penceramah", isKad: true, noTel: p?.no_tel || "", mesej: mesejAsar(musim, nama) })
}
