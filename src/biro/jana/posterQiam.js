// Qiamullail Ramadan: kad imam (semua malamnya dalam satu kad), poster satu malam dan poster semua malam.
// Setiap tarikh menyebut "awal pagi" dan malamnya, kerana Qiamullail malam 23 berlangsung sebelum Subuh keesokan harinya.
import { QIAM } from "../konstanta.js"
import { mesejImam } from "../mesejQiam.js"
import { tahunHijri, tarikhQiam } from "../musim.js"
import { cariPenceramahDalam } from "../slot.js"
import { hariDari, tambahHari, tarikhPenuh } from "../tarikh.js"
import { muatImej } from "./foto.js"
import {
  CX, FON, KAKI, KELABU, SELA, TEPI, TINTA, W, berbayang, campur, lukisAwan, lukisBaris, lukisBintang, lukisBulan, lukisFotoBulat, lukisIkonQuran, lukisKaki, lukisPanel, muatTeks, pastikanFon, penulis, susunBaris,
} from "./kertas.js"
import { lukisAyat, lukisLatarPoster, mulaMaklumat, susunAyat } from "./latarPoster.js"
import { PELEKAT, lukisPelekat } from "./poster.js"
import { ronaPoster } from "./ronaPoster.js"

const MASJID = "Masjid Parit Setongkat", RONA = ronaPoster({ waktu: QIAM })
const HADIS = {
  ayat: "تَحَرَّوْا لَيْلَةَ الْقَدْرِ فِي الْوِتْرِ مِنَ الْعَشْرِ الْأَوَاخِرِ مِنْ رَمَضَانَ",
  terjemah: "Carilah Lailatulqadar pada malam ganjil daripada sepuluh malam terakhir Ramadan.", src: "HR Bukhari",
}
const LEBAR_TARIKH = 172, TEKS_X = TEPI + LEBAR_TARIKH + 28
const malamSebelum = iso => `malam ${hariDari(tambahHari(iso, -1))}`
const hijri = musim => { const t = tahunHijri(musim.mula); return `Ramadan${t ? ` ${t}H` : ""}` }
const gambar = (senarai, nama) => cariPenceramahDalam(senarai, nama)?.gambar_url

/** Tentatif bertulis "4.00 pagi: Kehadiran jemaah" setiap baris → masa di kiri, acara di kanan. */
function susunTentatif(ctx, teks, lebar) {
  const baris = (teks || "").split("\n").map(b => b.trim()).filter(Boolean).map(b => {
    const m = /^(\d[^:]*?)\s*:\s+(.+)$/.exec(b)
    return { masa: m?.[1] || "", acara: muatTeks(ctx, m?.[2] || b, 600, lebar - (m ? 200 : 0) - 56, 31, 29) }
  })
  return { baris, lebar, tinggi: baris.length ? baris.reduce((n, b) => n + b.acara.baris.length * 39 + 8, 0) + 36 : 0 }
}
function lukisTentatif(ctx, { baris, lebar, tinggi }, x, y) {
  if (!tinggi) return
  const tulis = penulis(ctx)
  ctx.fillStyle = "#fffdf9"; ctx.beginPath(); ctx.roundRect(x, y, lebar, tinggi, 30); ctx.fill()
  let by = y + 22
  for (const { masa, acara } of baris) {
    if (masa) tulis(masa, x + 28, by + 30, 800, 31, RONA.utama)
    acara.baris.forEach((b, i) => tulis(b, x + 28 + (masa ? 200 : 0), by + 30 + i * 39, 600, acara.saiz, TINTA))
    by += acara.baris.length * 39 + 8
  }
}
const kanvas = () => { const canvas = document.createElement("canvas"); return [canvas, canvas.getContext("2d")] }

/** Kad rujukan seorang imam yang sudah bersetuju, dihantar kepadanya melalui WhatsApp bersama `mesejImam`. */
export async function janaKadImam({ musim, nama, masjid = MASJID, semPenceramah, setPratontonPoster }) {
  const { malam, masa, tentatif } = musim.qiam, p = cariPenceramahDalam(semPenceramah, nama)
  const [logo] = await Promise.all([muatImej("/logo-masjid.jpg"), pastikanFon()])
  const [canvas, ctx] = kanvas(), KAD_Y = 700
  const baris = malam.filter(m => m.penceramah === nama).map(m => {
    const iso = tarikhQiam(musim.mula, m.malam)
    return susunBaris(ctx, { slot: { hari: hariDari(iso), tarikh: iso }, rona: RONA, lebar: W - TEKS_X - 76, minTinggi: 136,
      atas: [[`Malam ${m.malam} Ramadan`, 800, 40, 34, RONA.utama], [`Awal pagi ${hariDari(iso)}, ${tarikhPenuh(iso)}`, 700, 33, 29, TINTA], [`(${malamSebelum(iso)})`, 600, 31, 29, KELABU]] })
  })
  const tt = susunTentatif(ctx, tentatif, W - TEPI * 2), tinggiMasa = masa?.trim() ? 66 : 0
  canvas.width = W; canvas.height = Math.round(mulaMaklumat(ctx, nama, KAD_Y) + baris.reduce((n, b) => n + b.tinggi + SELA, 0) + tinggiMasa + tt.tinggi + 30 + KAKI)
  let y = await lukisLatarPoster(ctx, { H: canvas.height, rona: RONA, waktu: QIAM, tajuk: "Imam Jemputan Qiamullail", bulan: hijri(musim), kadY: KAD_Y, nama, gambarUrl: p?.gambar_url, ikon: lukisIkonQuran })
  for (const b of baris) { lukisBaris(ctx, b, y, LEBAR_TARIKH, TEKS_X, true); y += b.tinggi + SELA }
  if (tinggiMasa) { penulis(ctx)(`Masa: ${masa.trim()}`, CX, y + 42, 800, 38, RONA.gelap, "center"); y += tinggiMasa }
  lukisTentatif(ctx, tt, TEPI, y)
  lukisKaki(ctx, logo, RONA.gelap, masjid, { nota: ["Mohon maklumkan", "jika ada perubahan"] })
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename: `Imam Jemputan Qiamullail - ${nama}.png`, tajuk: "Kad imam", isKad: true, tanpaNombor: true, noTel: p?.no_tel || "", mesej: mesejImam(musim, nama) })
}

/** Poster jemaah bagi satu malam. `tajukMalam` = "Malam 23 Ramadan". */
export async function janaPosterMalam({ tajukMalam, iso, imam, masa, tentatif, masjid = MASJID, semPenceramah, setPratontonPoster }) {
  const [logo] = await Promise.all([muatImej("/logo-masjid.jpg"), pastikanFon()])
  const [canvas, ctx] = kanvas(), tulis = penulis(ctx), H = 1440, KAKI_Y = H - KAKI, X = 366, PETAK = 212
  canvas.width = W; canvas.height = H
  const blok = [[tajukMalam, 800, 54, 40, RONA.utama, 0], [`Awal pagi ${hariDari(iso)} (${malamSebelum(iso)})`, 700, 38, 32, TINTA, 8], [masa?.trim(), 800, 46, 38, TINTA, 12], [masjid, 600, 34, 30, TINTA, 10]]
    .filter(([t]) => t).map(([t, berat, mula, min, warna, sela]) => ({ ...muatTeks(ctx, t, berat, W - 56 - X, mula, min), berat, warna, sela }))
  const tinggiBlok = blok.reduce((n, b) => n + b.sela + b.baris.length * b.saiz * 1.16, 0)
  const tt = susunTentatif(ctx, tentatif, PELEKAT.kiri - 60), PH = Math.max(PETAK, tinggiBlok), isi = PH + (tt.tinggi ? tt.tinggi + 22 : 0)
  const mula = await lukisLatarPoster(ctx, { H, kakiY: KAKI_Y, tinggiIsi: isi + 24, rona: RONA, waktu: QIAM, tajuk: QIAM, ayat: HADIS, nama: imam, gambarUrl: gambar(semPenceramah, imam), ikon: lukisIkonQuran })
  const y = Math.round(mula + Math.max(0, Math.min(40, (KAKI_Y - 24 - mula - isi) / 2)))
  berbayang(ctx, () => { ctx.fillStyle = RONA.utama; ctx.beginPath(); ctx.roundRect(60, y, 270, PH, 36); ctx.fill() }, 14)
  const ty = y + (PH - PETAK) / 2
  tulis(hariDari(iso), 195, ty + 52, 700, 36, "#fff", "center"); tulis(String(+iso.slice(8)), 195, ty + 144, 800, 108, "#fff", "center")
  tulis(`${tarikhPenuh(iso).replace(/^\d+ /, "")} ${iso.slice(0, 4)}`, 195, ty + 189, 700, 30, "#fff", "center")
  let my = y + (PH - tinggiBlok) / 2
  for (const b of blok) { my += b.sela; for (const t of b.baris) { tulis(t, X, my + b.saiz * 0.88, b.berat, b.saiz, b.warna); my += b.saiz * 1.16 } }
  lukisTentatif(ctx, tt, 60, y + PH + 22)
  lukisKaki(ctx, logo, RONA.gelap, masjid)
  lukisPelekat(ctx, ["Muslimin", "dan Muslimat"], RONA.utama, y + PH)
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename: `Qiamullail ${tajukMalam} - ${imam}.png`, tajuk: `Poster ${tajukMalam}` })
}

/** Poster semua malam ganjil: sesuai dihantar pada awal Ramadan. Malam yang belum ada imam tetap disenaraikan. */
export async function janaPosterSemuaMalam({ musim, masjid = MASJID, semPenceramah, setPratontonPoster }) {
  const { malam, masa, tentatif } = musim.qiam, FOTO = 118, fotoX = W - TEPI - 22 - FOTO / 2
  const [logo, masjidImg, , ...foto] = await Promise.all([muatImej("/logo-masjid.jpg"), muatImej("/masjid-malam.webp"), pastikanFon(), ...malam.map(m => { const u = gambar(semPenceramah, m.penceramah); return u ? muatImej(u) : null })])
  const [canvas, ctx] = kanvas(), tulis = penulis(ctx), at = susunAyat(ctx, HADIS), PANEL_Y = 760
  const baris = malam.map(m => {
    const iso = tarikhQiam(musim.mula, m.malam)
    return susunBaris(ctx, { slot: { hari: hariDari(iso), tarikh: iso }, rona: RONA, lebar: fotoX - FOTO / 2 - 20 - TEKS_X, minTinggi: 142,
      atas: [[`Malam ${m.malam} Ramadan`, 800, 34, 30, RONA.utama], [m.penceramah || "Imam akan dimaklumkan", 800, 36, 31, m.penceramah ? TINTA : KELABU], [`${tarikhPenuh(iso)}, awal pagi (${malamSebelum(iso)})`, 600, 29, 27, TINTA]] })
  })
  const tt = susunTentatif(ctx, tentatif, W - TEPI * 2), mulaY = PANEL_Y + (masa?.trim() ? 66 : 34)
  canvas.width = W; canvas.height = Math.round(mulaY + baris.reduce((n, b) => n + b.tinggi + SELA, 0) + tt.tinggi + 24 + KAKI)

  const langit = ctx.createLinearGradient(0, 0, 0, PANEL_Y)
  langit.addColorStop(0, campur(RONA.gelap, "#000000", 0.35)); langit.addColorStop(1, RONA.utama)
  ctx.fillStyle = langit; ctx.fillRect(0, 0, W, canvas.height)
  const tajukY = at.bawah + 112
  for (const [x, y, p] of [[20, tajukY + 60, 0.35], [470, tajukY + 190, 0.5], [1050, tajukY + 130, 0.35]]) lukisAwan(ctx, x, y, 0.7, campur(RONA.utama, RONA.cerah, p))
  lukisBulan(ctx, 978, tajukY - 34); lukisBintang(ctx, 104, tajukY - 60, 12); lukisBintang(ctx, 168, tajukY - 8, 8)
  if (masjidImg) berbayang(ctx, () => ctx.drawImage(masjidImg, 0, tajukY + 58, W, W * masjidImg.height / masjidImg.width), 18, 0.42)
  lukisAyat(ctx, at)
  tulis(QIAM, CX, tajukY, 800, 112, "#fff", "center")
  tulis(`Malam ganjil akhir ${hijri(musim)}`, CX, tajukY + 62, 700, 42, RONA.cerah, "center")
  const kad = campur(RONA.pudar, RONA.cerah, 0.3)
  lukisPanel(ctx, PANEL_Y, RONA.cerah, kad)
  if (masa?.trim()) {
    ctx.font = `800 42px ${FON}`; const l = ctx.measureText(masa.trim()).width + 90
    berbayang(ctx, () => { ctx.fillStyle = RONA.gelap; ctx.beginPath(); ctx.roundRect(CX - l / 2, PANEL_Y - 42, l, 84, 42); ctx.fill() }, 16, 0.35)
    tulis(masa.trim(), CX, PANEL_Y + 15, 800, 42, "#fff", "center")
  }
  let y = mulaY
  baris.forEach((b, i) => {
    lukisBaris(ctx, b, y, LEBAR_TARIKH, TEKS_X, true)
    if (malam[i].penceramah) lukisFotoBulat(ctx, foto[i], fotoX, y + b.tinggi / 2, FOTO / 2, RONA)
    y += b.tinggi + SELA
  })
  lukisTentatif(ctx, tt, TEPI, y)
  lukisKaki(ctx, logo, RONA.gelap, masjid, { nota: ["Muslimin dan Muslimat", "dijemput hadir"] })
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename: `Qiamullail ${hijri(musim)}.png`, tajuk: "Poster Qiamullail" })
}
