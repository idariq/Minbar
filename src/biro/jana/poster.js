// Poster kuliah dan majlis. Bahagian atas (ayat, tajuk, masjid, penceramah, nama) dilukis oleh latarPoster.js.
// Dibaca di WhatsApp oleh warga emas: maklumat penting ≥ 38px pada kanvas 1080×1440.
import { majlisBesar } from "../konstanta.js"
import { getNamaProgram } from "../program.js"
import { tarikhKeISO } from "../tarikh.js"
import { ditangguh, ikonSlot, posterSiap } from "../slot.js"
import { gambarSlot } from "../programBesar.js"
import { bolehTasbih } from "../templat.js"
import { BLN, KAKI, KELABU, KERTAS, LUKIS_IKON, MERAH, TINTA, W, berbayang, lukisCop, lukisKaki, muatTeks, pastikanFon, pecahPengisian, penulis } from "./kertas.js"
import { maklumatPoster } from "./posterProgram.js"
import { latarSlot, susunLatar } from "../gambarPoster.js"
import { lukisLatarPoster } from "./latarPoster.js"
import { muatImej } from "./foto.js"
import { redupkan, ronaPoster } from "./ronaPoster.js"

const H = 1440, KAKI_Y = H - KAKI
const PETAK = 212   // tinggi minimum petak tarikh
const TASBIH = { sela: 26, tinggi: 76, r: 53, ruang: 112, warna: "#0b5a43" }   // jalur solat tasbih: `r` = jejari bulatan ikon, `ruang` = jumlah tinggi diperlukan
const MAKLUMAT_X = 366
// `naik` = jarak pusat pelekat dari bar kaki (diturunkan hingga `min` jika teks panjang di atasnya), `kiri` = had kanan bagi tempat dan jalur tasbih
export const PELEKAT = { x: 934, naik: 82, min: 34, lebar: 230, kiri: 796 }

/** Jemputan sebagai pelekat bergaris putus di sudut kanan bawah, di atas bar kaki. `teksY` = bawah teks terakhir yang melepasi ruang pelekat. */
export function lukisPelekat(ctx, baris, warna, teksY) {
  const tulis = penulis(ctx), dua = baris.length > 1, w = PELEKAT.lebar, h = dua ? 144 : 112
  const kotak = (d, r) => { ctx.beginPath(); ctx.roundRect(d - w / 2, d - h / 2, w - d * 2, h - d * 2, r) }
  const naik = Math.max(PELEKAT.min, Math.min(PELEKAT.naik, KAKI_Y - teksY - h / 2 - 22))   // 22 = senget, tepi putih dan jarak
  ctx.save(); ctx.translate(PELEKAT.x, KAKI_Y - naik); ctx.rotate(-6 * Math.PI / 180)
  berbayang(ctx, () => { ctx.fillStyle = KERTAS; kotak(-6, 28); ctx.fill() }, 15, 0.38)
  ctx.fillStyle = warna; kotak(0, 22); ctx.fill()
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.setLineDash([10, 7]); kotak(9, 15); ctx.stroke()
  const y = dua ? -23 : -5
  baris.forEach((b, i) => tulis(b, 0, y + i * 33, 800, dua ? 30 : 34, "#fff", "center"))
  tulis("dijemput hadir", 0, y + baris.length * 33, 700, 26, "#fff", "center")
  ctx.restore()
}

/** Jalur "Didahului Solat Sunat Tasbih" dengan ikon orang sujud. Sengaja hijau: poster Duha serba keemasan,
 *  jadi minggu yang ada solat ini terus dapat dibezakan daripada minggu yang tiada. */
function lukisTasbih(ctx, x, y, lebar) {
  const { tinggi, r, warna } = TASBIH, cx = x + r - 2, cy = y + tinggi / 2
  const bentuk = d => {
    ctx.beginPath(); ctx.roundRect(x - d, y - d, lebar + 2 * d, tinggi + 2 * d, tinggi / 2 + d)
    ctx.moveTo(cx + r + d, cy); ctx.arc(cx, cy, r + d, 0, Math.PI * 2); ctx.fill()
  }
  berbayang(ctx, () => { ctx.fillStyle = "#fff"; bentuk(5) }, 14, 0.35)
  ctx.fillStyle = warna; bentuk(0)
  penulis(ctx)("Didahului Solat Sunat Tasbih", (cx + r + x + lebar) / 2 - 6, y + 51, 800, 38, "#fff", "center")

  // Ikon dalam petak 100×100: betis, badan, lengan, kepala, sejadah
  ctx.save(); ctx.translate(cx - 39, cy - 50); ctx.scale(0.78, 0.78)
  ctx.lineCap = ctx.lineJoin = "round"; ctx.fillStyle = ctx.strokeStyle = "#fff"
  const garis = (tebal, laluan) => { ctx.lineWidth = tebal; ctx.stroke(new Path2D(laluan)) }
  garis(11, "M13 83H42")
  ctx.fill(new Path2D("M47.5 83L20 58Q16 38 35 37Q57 38 74 63L63 70Q51 61 45 62Z"))
  garis(9, "M66 64L65 83.5H78")
  ctx.beginPath(); ctx.arc(83, 75, 11.5, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = "#ffd76a"; ctx.beginPath(); ctx.roundRect(6, 92, 88, 6, 3); ctx.fill()
  ctx.restore()
}

const AYAT_LALAI = {
  ayat: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
  terjemah: "Sesiapa menempuh jalan menuntut ilmu, Allah mudahkan jalannya ke syurga.", src: "HR Muslim",
}
const AYAT_ZIKIR = {
  ayat: "أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ",
  terjemah: "Ketahuilah, dengan zikrullah itu, tenang tenteramlah hati manusia.", src: "Surah Ar-Ra'd: 28",
}

/** Poster siap yang dimuat naik untuk program besar: diambil dahulu supaya boleh terus dikongsi sebagai gambar. */
async function paparPosterSiap(slot, setPratontonPoster) {
  const r = await fetch(slot.posterUrl).catch(() => null)
  if (!r?.ok) throw new Error("Poster tidak dapat dibuka. Semak sambungan internet, kemudian cuba lagi.")
  const data = await r.blob()
  const dataUrl = await new Promise((ok, gagal) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = gagal; f.readAsDataURL(data) })
  setPratontonPoster({ dataUrl, filename: `${getNamaProgram(slot)}.${data.type === "image/png" ? "png" : "jpg"}` })
}

/** Poster kuliah; bagi kuliah yang ditangguhkan, poster makluman: warna redup, cop, tanpa ayat, masa dan jemputan. */
export async function janaPosterId(ruj, slot, mingguKe = 1) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster, simpanPoster } = ruj

  if (posterSiap(slot)) return paparPosterSiap(slot, setPratontonPoster)
  // Program besar: gambar latar dan bentuknya dipilih pada skrin pratonton (PosterProgram.jsx)
  if (slot.programRasmi && !ditangguh(slot)) {
    const maklumat = maklumatPoster({ ...slot, pengisian: getPengisian(slot) }, {
      iso: tarikhKeISO(slot.tarikh, bulanAktif?.bulan), masa: getMasaSlot(slot) || majlisBesar(getNamaProgram(slot))?.masa, masjid: data?.masjid, senarai: semPenceramah,
    })
    return setPratontonPoster({ program: maklumat, pilihan: susunLatar(slot), latar: latarSlot(slot), ubah: slot.ubahPoster || {}, simpanPoster })
  }

  // ── Data ──
  const program = getNamaProgram(slot)
  const majlis = majlisBesar(program)
  const makluman = ditangguh(slot), rona = makluman ? redupkan(ronaPoster(slot)) : ronaPoster(slot)
  const { gelap, utama } = rona
  const masjid = data?.masjid || "Masjid Parit Setongkat"
  const penceramah = (slot.penceramah || "").trim()
  const iso = tarikhKeISO(slot.tarikh, bulanAktif?.bulan)
  const dt = iso ? new Date(iso + "T00:00:00") : null
  const masa = slot.masaKustom || majlis?.masa || getMasaSlot(slot) || ""   // kosong = tidak dipaparkan
  const { topik, kitab } = pecahPengisian(getPengisian(slot), program)
  const tasbih = !makluman && slot.solatTasbih && bolehTasbih(slot.waktu, program)
  const jemputan = program === "Kelas Muslimat" ? ["Muslimat"] : program === "Tazkirah Jumaat" ? ["Muslimin"] : program === "Kelas Pegawai" ? ["Pegawai", "masjid"] : ["Muslimin", "dan Muslimat"]

  const [logo] = await Promise.all([muatImej("/logo-masjid.jpg"), pastikanFon()])
  const canvas = document.createElement("canvas")
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext("2d")
  const tulis = penulis(ctx)

  // ── Maklumat di sebelah petak tarikh; yang kosong tidak dipaparkan ──
  const jenis = ["Kuliah", "Kelas", "Majlis", "Tazkirah"].find(j => program.startsWith(j)) || "Program"
  const blok = (makluman ? [["", `${jenis} ini ditangguhkan`, 800, 50, 44, MERAH], ["", "Mohon maaf atas kesulitan.", 600, 40, 36, TINTA]] : [
    ["Masa", masa, 800, 48, 38, TINTA], ["Pengisian", topik, 800, 44, 36, utama],
    ["", kitab, 600, 34, 30, TINTA], ["Tempat", masjid, 800, 38, 32, TINTA],
  ]).filter(([, teks]) => teks).map(([label, teks, berat, mula, min, warna], i) => {
    const { baris, saiz } = muatTeks(ctx, teks, berat, (label === "Tempat" ? PELEKAT.kiri : W - 60) - MAKLUMAT_X, mula, min)
    return { label, baris, saiz, berat, warna, sela: !i ? 0 : label || makluman ? 16 : 4 }
  })
  const tinggiBlok = blok.reduce((n, b) => n + b.sela + (b.label ? 32 : 0) + b.baris.length * b.saiz * 1.12, 0)
  const PH = Math.max(PETAK, tinggiBlok + 8), tinggiSemua = PH + (tasbih ? TASBIH.ruang : 0)

  const mula = await lukisLatarPoster(ctx, {
    H, kakiY: KAKI_Y, tinggiIsi: tinggiSemua + 26, rona, waktu: slot.waktu, tajuk: program,
    ayat: makluman ? null : majlis || (program === "Majlis Zikir" ? AYAT_ZIKIR : AYAT_LALAI), nama: penceramah,
    gambarUrl: gambarSlot(slot, semPenceramah),
    ikon: LUKIS_IKON[ikonSlot(slot)],
  })
  if (makluman) lukisCop(ctx, 34, 690, 520, 58, true)
  const PY = Math.round(mula + Math.max(0, Math.min(40, (KAKI_Y - 26 - mula - tinggiSemua) / 2)))

  // ── Petak tarikh ──
  berbayang(ctx, () => { ctx.fillStyle = utama; ctx.beginPath(); ctx.roundRect(60, PY, 270, PH, 36); ctx.fill() }, 14)
  const ty = PY + (PH - PETAK) / 2
  if (dt) {
    tulis(slot.hari || "", 195, ty + 52, 700, 36, "#fff", "center")
    tulis(String(dt.getDate()), 195, ty + 144, 800, 108, "#fff", "center")
    tulis(`${BLN[dt.getMonth()]} ${dt.getFullYear()}`, 195, ty + 189, 700, 30, "#fff", "center")
  } else tulis(slot.tarikh || "", 195, ty + 118, 800, 40, "#fff", "center")

  let my = PY + (PH - tinggiBlok) / 2, teksY = 0
  for (const { label, baris, saiz, berat, warna, sela } of blok) {
    my += sela
    if (label) { tulis(label, MAKLUMAT_X, my + 23, 600, 27, KELABU); my += 32 }
    for (const b of baris) { tulis(b, MAKLUMAT_X, my + saiz * 0.84, berat, saiz, warna); if (MAKLUMAT_X + ctx.measureText(b).width > PELEKAT.kiri) teksY = my + saiz * 1.05; my += saiz * 1.12 }
  }
  if (tasbih) lukisTasbih(ctx, 60, PY + PH + TASBIH.sela, PELEKAT.kiri - 76)

  // ── Kaki dan jemputan ──
  lukisKaki(ctx, logo, gelap, masjid, { biro: !majlis })
  if (!makluman) lukisPelekat(ctx, jemputan, utama, teksY)

  // ── Pratonton ──
  const [fy, fm] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BLN[parseInt(fm) - 1] || ""} ${fy || ""}`.trim()
  const filename = `${makluman ? "Ditangguhkan - " : ""}${program} (${slot.hari || ""}, Minggu ${mingguKe}) - ${slot.penceramah || ""}${bulanLabel ? ` - ${bulanLabel}` : ""}.png`.replace(/\s+/g, " ").trim()
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename, tajuk: makluman ? "Poster makluman" : undefined })
}
