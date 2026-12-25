// Poster kuliah dan majlis. Bahagian atas (langit, masjid, mihrab, nama) dilukis oleh kertas.js.
// Dibaca di WhatsApp oleh warga emas: maklumat penting ≥ 38px pada kanvas 1080×1440.
import { MAJLIS_BESAR_DATA } from "../konstanta.js"
import { getNamaProgram } from "../program.js"
import { tarikhKeISO } from "../tarikh.js"
import { bolehTasbih } from "../templat.js"
import { BLN, CX, FON, KELABU, TINTA, W, berbayang, lukisKertas, pecahPengisian } from "./kertas.js"
import { muatkanBaris } from "./posterMihrab.js"
import { ronaPoster } from "./ronaPoster.js"

const H = 1440, KAKI_Y = H - 80
const PETAK = 212, TASBIH = 62   // tinggi petak tarikh dan jalur solat tasbih
const MAKS_ANGKAT = 96

const AYAT_LALAI = {
  ayat: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
  terjemah: "Sesiapa menempuh jalan menuntut ilmu, Allah mudahkan jalannya ke syurga.", src: "HR Muslim",
}
const AYAT_ZIKIR = {
  ayat: "أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ",
  terjemah: "Ketahuilah, dengan zikrullah itu, tenang tenteramlah hati manusia.", src: "Surah Ar-Ra'd: 28",
}

export async function janaPosterId(ruj, slot, mingguKe = 1) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj

  // ── Data ──
  const program = getNamaProgram(slot)
  const majlis = MAJLIS_BESAR_DATA[program]
  const rona = ronaPoster(slot)
  const { gelap, utama, pudar } = rona
  const masjid = data?.masjid || "Masjid Parit Setongkat"
  const penceramah = (slot.penceramah || "").trim()
  const iso = tarikhKeISO(slot.tarikh, bulanAktif?.bulan)
  const dt = iso ? new Date(iso + "T00:00:00") : null
  const masa = majlis?.masa || getMasaSlot(slot) || ""   // kosong = tidak dipaparkan
  const { topik, kitab } = pecahPengisian(getPengisian(slot), program)
  const tasbih = slot.solatTasbih && bolehTasbih(slot.waktu, slot.jenisProgram)
  const jemputan = program === "Kelas Muslimat" ? "Muslimat dijemput hadir"
    : program === "Tazkirah Jumaat" ? "Muslimin dijemput hadir"
    : "Muslimin dan Muslimat dijemput hadir"

  const ayat = majlis || (program === "Majlis Zikir" ? AYAT_ZIKIR : AYAT_LALAI)
  const { canvas, ctx, tulis, muat, y: bawahNama } = await lukisKertas({
    H, angkat: (c, yNama) => Math.min(MAKS_ANGKAT, Math.max(0, tinggiAyat(c, ayat) - (KAKI_Y - (yNama - 18 + PETAK + 24 + (tasbih ? TASBIH : 0))))),
    rona, waktu: slot.waktu, tajuk: program, topik, kitab, masjid, biro: !majlis, nama: penceramah,
    gambarUrl: semPenceramah.find(p => p.nama === slot.penceramah)?.gambar_url,
  })
  let y = bawahNama

  // Petak tarikh
  const PY = y - 18, PH = PETAK
  berbayang(ctx, () => { ctx.fillStyle = utama; ctx.beginPath(); ctx.roundRect(60, PY, 270, PH, 36); ctx.fill() }, 14)
  if (dt) {
    tulis(slot.hari || "", 195, PY + 52, 700, 36, "#fff", "center")
    tulis(String(dt.getDate()), 195, PY + 144, 800, 108, "#fff", "center")
    tulis(`${BLN[dt.getMonth()]} ${dt.getFullYear()}`, 195, PY + 189, 700, 30, "#fff", "center")
  } else tulis(slot.tarikh || "", 195, PY + 118, 800, 40, "#fff", "center")

  // Masa dan tempat, ditengahkan terhadap petak tarikh
  const mm = masa ? muat(masa, 800, W - 366 - 60, 48, 38) : null
  const tp = muat(masjid, 800, W - 366 - 60, 40, 32)
  const blok = [...(mm ? [["Masa", mm.baris, mm.baris.length > 1 ? Math.min(mm.saiz, 38) : mm.saiz]] : []), ["Tempat", tp.baris, tp.saiz]]
  const jumlah = blok.reduce((n, [, l, s]) => n + 32 + l.length * s * 1.12, 0)
  const sela = blok.length > 1 ? Math.max(0, Math.min(26, PH - jumlah)) : 0
  let my = PY + (PH - jumlah - sela) / 2
  for (const [label, baris, saiz] of blok) {
    tulis(label, 366, my + 23, 600, 27, KELABU); my += 32
    baris.forEach(b => { tulis(b, 366, my + saiz * 0.84, 800, saiz, TINTA); my += saiz * 1.12 })
    my += sela
  }
  y = PY + PH + 24
  if (tasbih) {
    ctx.fillStyle = pudar; ctx.beginPath(); ctx.roundRect(60, y, W - 120, TASBIH, 31); ctx.fill()
    tulis("Didahului Solat Sunat Tasbih", CX, y + 42, 700, 32, gelap, "center")
    y += TASBIH
  }

  // ── Kaki: jemputan, dan ayat/hadis di ruang yang berbaki ──
  ctx.fillStyle = gelap; ctx.fillRect(0, KAKI_Y, W, 80)
  tulis(jemputan, CX, KAKI_Y + 52, 700, 34, "#fff", "center")
  lukisAyat(ctx, ayat, y, KAKI_Y, gelap)

  // ── Pratonton ──
  const [fy, fm] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BLN[parseInt(fm) - 1] || ""} ${fy || ""}`.trim()
  const filename = `${program} (${slot.hari || ""}, Minggu ${mingguKe}) - ${slot.penceramah || ""}${bulanLabel ? ` - ${bulanLabel}` : ""}.png`.replace(/\s+/g, " ").trim()
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename })
}

/** Ruang yang diperlukan supaya ayat Arab dan terjemahannya muat pada saiz yang selesa dibaca. */
function tinggiAyat(ctx, { ayat, terjemah, src }) {
  const lebar = W - 110, { baris, saiz } = muatkanBaris(ctx, `${terjemah} (${src})`, z => `500 ${z}px ${FON}`, lebar, 24, 22)
  let a = 40
  ctx.font = `${a}px Amiri`
  while (a > 28 && ctx.measureText(ayat).width > lebar) ctx.font = `${--a}px Amiri`
  return Math.ceil(a * 1.7 + baris.length * (saiz + 7)) + 25
}

// Ayat + terjemahan antara `atas` dan `bawah`. Pilihan pertama yang muat menang: terjemahan sebaris,
// dua baris, kemudian terjemahan sahaja; tiada ruang langsung = tidak dilukis.
function lukisAyat(ctx, { ayat, terjemah, src }, atas, bawah, warna) {
  const ruang = bawah - atas - 24, lebar = W - 110
  const teks = `${terjemah} (${src})`
  const cuba = [...[24, 23, 22].map(s => [s, 1, true]), ...[24, 23, 22, 21, 20].map(s => [s, 3, true]), ...[24, 22, 20].map(s => [s, 3, false])]
  for (const [s, maksBaris, denganAyat] of cuba) {
    const { baris } = muatkanBaris(ctx, teks, z => `500 ${z}px ${FON}`, lebar, s, s)
    if (baris.length > maksBaris) continue
    let a = denganAyat ? 42 : 0
    const muat = () => { ctx.font = `${a}px Amiri`; return (!a || ctx.measureText(ayat).width <= lebar) && a * 1.7 + baris.length * (s + 7) <= ruang }
    while (a > 28 && !muat()) a--
    if (!muat()) continue
    let y = atas + 12 + (ruang - a * 1.7 - baris.length * (s + 7)) / 2
    if (a) {
      y += a * 1.15
      ctx.save(); ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.fillStyle = warna; ctx.fillText(ayat, CX, y); ctx.restore()
      y += a * 0.55
    }
    ctx.font = `500 ${s}px ${FON}`; ctx.fillStyle = KELABU; ctx.textAlign = "center"
    for (const b of baris) { y += s + 7; ctx.fillText(b, CX, y - 4) }
    return
  }
}
