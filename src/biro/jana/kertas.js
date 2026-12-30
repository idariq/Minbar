// Bahagian yang dikongsi poster, kad penceramah dan jadual mingguan — gaya "papercraft" (lapisan kertas):
// langit satu rona ikut program, matahari/bulan, awan, panel cerah, baris kuliah dan bar kaki.
import { formatTarikh } from "../tarikh.js"
import { ikonSlot } from "../slot.js"
import { lukisKepalaDalam, muatkanBaris } from "./foto.js"

export const W = 1080, CX = W / 2
export const FON = "'Plus Jakarta Sans'"
export const TINTA = "#141a24", KELABU = "#4a5564", MERAH = "#b3261e"
export const BLN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]
export const KERTAS = "#fffdf9"
export const KAKI = 92   // tinggi bar kaki
const LABEL_GENERIK = ["umum", "am", "tiada", "-", "–"]

/** Topik umum (atau sama dengan nama program) tidak dipaparkan. */
export function pecahPengisian(teks, program) {
  const pengisian = teks || "", sep = pengisian.indexOf(" – ")
  const topik = (sep >= 0 ? pengisian.slice(0, sep) : pengisian).trim()
  return { topik: LABEL_GENERIK.includes(topik.toLowerCase()) || topik === program ? "" : topik, kitab: sep >= 0 ? pengisian.slice(sep + 3).trim() : "" }
}

// ── Fon ── tunggu helaian gaya benar-benar siap (bukan anggaran masa) dan muat subset Arab
// secara khusus; jika tidak, poster pertama dilukis dengan fon sistem.
let _fon = null
export function pastikanFon() {
  _fon ||= (async () => {
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Amiri&display=swap"
    const siap = await new Promise(r => { l.onload = () => r(true); l.onerror = () => r(false); setTimeout(() => r(false), 8000); document.head.appendChild(l) })
    const hasil = await Promise.allSettled([
      ...[500, 600, 700, 800].map(b => document.fonts.load(`${b} 20px ${FON}`)),
      document.fonts.load("20px Amiri", "بسم الله"),
    ])
    if (!siap || hasil.some(h => h.status === "rejected" || !h.value.length)) _fon = null   // talian lemah: cuba lagi pada jana berikutnya
  })()
  return _fon
}

export const campur = (a, b, p) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p)).join(",")})`

// Lukis `f` dengan bayang lembut di bawahnya, seperti kertas bertindih
export function berbayang(ctx, f, kabur = 16, alfa = 0.3) {
  ctx.save(); ctx.shadowColor = `rgba(0,0,0,${alfa})`; ctx.shadowBlur = kabur; ctx.shadowOffsetY = 6; f(); ctx.restore()
}

export function lukisAwan(ctx, cx, cy, z, warna) {
  berbayang(ctx, () => {
    ctx.fillStyle = warna; ctx.beginPath(); ctx.roundRect(cx - 120 * z, cy - 34 * z, 240 * z, 44 * z, 22 * z)
    for (const [a, b, r] of [[-62, -36, 38], [-8, -58, 52], [56, -38, 40]]) { ctx.moveTo(cx + (a + r) * z, cy + b * z); ctx.arc(cx + a * z, cy + b * z, r * z, 0, Math.PI * 2) }
    ctx.fill()
  })
}

export function lukisMatahari(ctx, x, y) {
  berbayang(ctx, () => {
    ctx.fillStyle = "#ffd76a"; ctx.beginPath()
    for (let i = 0; i < 32; i++) { const t = i / 32 * Math.PI * 2, r = i % 2 ? 50 : 66; ctx.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r) }
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.fill()
  })
}

export function lukisBulan(ctx, x, y) {
  const c = document.createElement("canvas"); c.width = c.height = 120
  const q = c.getContext("2d")
  q.fillStyle = "#ffe9a8"; q.beginPath(); q.arc(60, 60, 48, 0, Math.PI * 2); q.fill()
  q.globalCompositeOperation = "destination-out"; q.beginPath(); q.arc(80, 48, 40, 0, Math.PI * 2); q.fill()
  berbayang(ctx, () => ctx.drawImage(c, x - 60, y - 60))
}

export function lukisBintang(ctx, x, y, r) {
  berbayang(ctx, () => {
    ctx.fillStyle = "#ffe9a8"; ctx.beginPath()
    for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2, j = i % 2 ? r * 0.42 : r; ctx.lineTo(x + Math.cos(t) * j, y + Math.sin(t) * j) }
    ctx.closePath(); ctx.fill()
  }, 6)
}

/** Teks pada fon poster yang muat dalam `lebar` (lihat muatkanBaris). */
export const muatTeks = (ctx, teks, berat, lebar, mula, min) => muatkanBaris(ctx, teks, s => `${berat} ${s}px ${FON}`, lebar, mula, min)

/** Penulis teks fon poster: tulis(teks, x, y, berat, saiz, warna, jajar). */
export const penulis = ctx => (teks, x, y, berat, saiz, warna, jajar = "left") => { ctx.font = `${berat} ${saiz}px ${FON}`; ctx.fillStyle = warna; ctx.textAlign = jajar; ctx.fillText(teks, x, y) }

/** Cop getah "DITANGGUHKAN" senget: tepi kiri di `x`, tengah di `cy`; dikecilkan jika lebih lebar daripada `had`. `bayang` = timbul di atas foto. */
export function lukisCop(ctx, x, cy, had, saiz, bayang) {
  const teks = "DITANGGUHKAN"
  ctx.save()
  ctx.font = `800 ${saiz}px ${FON}`
  const l = ctx.measureText(teks).width + saiz * 1.2, t = saiz * 1.7, k = Math.min(1, had / l)
  ctx.translate(x + l * k / 2, cy); ctx.rotate(-0.06); ctx.scale(k, k)
  const kotak = j => { ctx.beginPath(); ctx.roundRect(-l / 2 + j, -t / 2 + j, l - j * 2, t - j * 2, saiz * 0.25) }
  const dasar = () => { ctx.fillStyle = "#fff"; kotak(0); ctx.fill() }
  if (bayang) berbayang(ctx, dasar, 18, 0.4); else dasar()
  ctx.strokeStyle = MERAH; ctx.lineWidth = saiz * 0.13; kotak(0); ctx.stroke()
  ctx.lineWidth = saiz * 0.05; kotak(saiz * 0.2); ctx.stroke()
  penulis(ctx)(teks, 0, saiz * 0.36, 800, saiz, MERAH, "center")
  ctx.restore()
}

/** Panel cerah dua lapis dari `py` hingga ke bawah kanvas. */
export function lukisPanel(ctx, py, cerah, warna = KERTAS) {
  berbayang(ctx, () => { ctx.fillStyle = cerah; ctx.beginPath(); ctx.roundRect(0, py - 16, W, 200, [62, 62, 0, 0]); ctx.fill() }, 20)
  berbayang(ctx, () => { ctx.fillStyle = warna; ctx.beginPath(); ctx.roundRect(0, py, W, ctx.canvas.height, [56, 56, 0, 0]); ctx.fill() }, 24, 0.25)
}

/** Logo masjid dalam bulatan putih berjejari `r`, tepi kirinya di `x`. */
export function lukisLogo(ctx, logo, x, cy, r) {
  if (!logo) return
  ctx.save(); ctx.beginPath(); ctx.arc(x + r, cy, r, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip()
  ctx.drawImage(logo, x, cy - r, r * 2, r * 2); ctx.restore()
}

/** Gambar penceramah dalam bulatan berjejari `r` (bayang orang jika tiada gambar). */
export function lukisFotoBulat(ctx, foto, cx, cy, r, rona) {
  const s = r / 62, atas = cy - r
  const bulatan = () => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2) }
  ctx.save(); bulatan(); ctx.fillStyle = rona.cerah; ctx.fill(); ctx.clip()
  if (foto) lukisKepalaDalam(ctx, foto, cx, cy, r)
  else {
    ctx.fillStyle = rona.utama; ctx.globalAlpha = 0.4
    ctx.beginPath(); ctx.arc(cx, atas + 48 * s, 23 * s, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(cx, atas + 128 * s, 43 * s, 44 * s, 0, Math.PI, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 6 * s; bulatan(); ctx.stroke()
}

/** Al-Quran terbuka di atas rehal dalam bulatan berjejari `r`, untuk program Al-Quran tanpa penceramah. */
export function lukisIkonQuran(ctx, cx, cy, r, rona) {
  const bulatan = () => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2) }
  ctx.save(); bulatan(); ctx.fillStyle = rona.cerah; ctx.fill(); ctx.clip()
  ctx.translate(cx, cy); ctx.scale(r / 100, r / 100); ctx.lineCap = ctx.lineJoin = "round"
  // Satu muka (sisi = -1 kiri, 1 kanan): `t` = tepi luar, `n` = turun, untuk kulit dan kertas
  const muka = (sisi, t, n) => { ctx.beginPath(); ctx.moveTo(0, -22 + n); ctx.bezierCurveTo(sisi * 18, -42 + n, sisi * 46, -44 + n, sisi * t, -36 + n); ctx.lineTo(sisi * t, 14 + n); ctx.bezierCurveTo(sisi * 46, 6 + n, sisi * 18, 8 + n, 0, 27 + n); ctx.closePath() }
  // Rehal: dua kaki bersilang
  ctx.strokeStyle = rona.gelap; ctx.lineWidth = 13
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * -46, 24); ctx.lineTo(s * 36, 64); ctx.stroke() }
  ctx.fillStyle = rona.utama; for (const s of [-1, 1]) { muka(s, 71, 9); ctx.fill() }
  berbayang(ctx, () => { ctx.fillStyle = "#fff"; for (const s of [-1, 1]) { muka(s, 63, 0); ctx.fill() } }, r / 12, 0.3)
  ctx.strokeStyle = rona.utama; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 25); ctx.stroke()
  ctx.lineWidth = 4.5; ctx.globalAlpha = 0.55
  for (const s of [-1, 1]) for (const y of [-22, -9, 4]) { ctx.beginPath(); ctx.moveTo(s * 14, y - 3); ctx.quadraticCurveTo(s * 32, y - 10, s * 51, y - 6); ctx.stroke() }
  ctx.restore()
  ctx.strokeStyle = "#fff"; ctx.lineWidth = r * 6 / 62; bulatan(); ctx.stroke()
}

/** Buku Yasin bertutup dalam bulatan berjejari `r`, untuk Majlis Yasin dan Tahlil. */
export function lukisIkonYasin(ctx, cx, cy, r, rona) {
  const bulatan = () => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2) }
  const kotak = (x, y, l, t, j) => { ctx.beginPath(); ctx.roundRect(x, y, l, t, j) }
  ctx.save(); bulatan(); ctx.fillStyle = rona.cerah; ctx.fill(); ctx.clip()
  ctx.translate(cx, cy); ctx.scale(r / 88, r / 88); ctx.rotate(-0.09)
  // Kulit belakang, helaian kertas, kemudian kulit depan
  berbayang(ctx, () => { ctx.fillStyle = rona.gelap; kotak(-38, -58, 86, 124, 8); ctx.fill() }, r / 12, 0.3)
  ctx.fillStyle = "#fff"; kotak(-38, -60, 82, 120, 6); ctx.fill()
  ctx.fillStyle = rona.utama; kotak(-46, -64, 84, 122, 8); ctx.fill()
  ctx.fillStyle = rona.gelap; kotak(-46, -64, 11, 122, [8, 0, 0, 8]); ctx.fill()
  // Bingkai dan panel tajuk
  ctx.strokeStyle = rona.cerah; ctx.lineWidth = 4; kotak(-27, -55, 56, 104, 5); ctx.stroke()
  ctx.fillStyle = "#fff"; kotak(-22, -36, 46, 66, 23); ctx.fill()
  ctx.fillStyle = rona.gelap; ctx.font = '700 60px Amiri, "Noto Naskh Arabic", serif'; ctx.textAlign = "center"; ctx.direction = "rtl"
  const m = ctx.measureText("يس"), skala = Math.min(1, 41 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight))
  ctx.translate(1, -3); ctx.scale(skala, skala)
  ctx.fillText("يس", (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  ctx.restore()
  ctx.strokeStyle = "#fff"; ctx.lineWidth = r * 6 / 62; bulatan(); ctx.stroke()
}

export const LUKIS_IKON = { quran: lukisIkonQuran, yasin: lukisIkonYasin }

/** Gambar bulat satu kuliah: ikon Yasin atau Al-Quran jika berkenaan (lihat `ikonSlot`), selainnya gambar penceramah. */
export const lukisBulatSlot = (ctx, slot, foto, cx, cy, r, rona) => {
  const ikon = LUKIS_IKON[ikonSlot(slot)]
  return ikon ? ikon(ctx, cx, cy, r, rona) : lukisFotoBulat(ctx, foto, cx, cy, r, rona)
}

/** Bar kaki: logo dan penganjur di kiri (`biro` = false: acara masjid, bukan satu biro), `nota` dua baris di kanan. */
export function lukisKaki(ctx, logo, warna, masjid, { biro = true, nota = [] } = {}) {
  const tulis = penulis(ctx), y = ctx.canvas.height - KAKI, ky = y + KAKI / 2
  ctx.fillStyle = warna; ctx.fillRect(0, y, W, KAKI)
  lukisLogo(ctx, logo, 60, ky, 27)
  if (biro) { tulis("Biro Pendidikan dan Dakwah", 128, ky - 5, 700, 25, "#fff"); tulis(masjid, 128, ky + 25, 500, 23, "rgba(255,255,255,0.88)") }
  else tulis(masjid, 128, ky + 9, 700, 26, "#fff")
  nota.forEach((b, i) => tulis(b, W - 60, ky - 5 + i * 30, 600, 25, "#fff", "right"))
}

// ── Baris kuliah (kad penceramah dan jadual mingguan) ──
export const TEPI = 48, SELA = 16
const JARAK = 1.3   // jarak baris teks berbanding saiz fon

/** Susun teks satu baris kuliah: `atas` = [[teks, berat, mula, min, warna]], kemudian pengisian dan masa.
 *  `padat` menggabungkan pengisian dan masa jika muat sebaris. */
export function susunBaris(ctx, { slot, rona, atas, topik, kitab, masa, lebar, padat, minTinggi }) {
  const teks = []
  const tambah = ([t, berat, mula, min, warna]) => { if (t) { const m = muatTeks(ctx, t, berat, lebar, mula, min); m.baris.forEach(b => teks.push([b, berat, m.saiz, warna])) } }
  atas.forEach(tambah)
  const isi = [topik, kitab].filter(Boolean).join(" – ")
  const gabung = [isi, masa].filter(Boolean).join(", ")
  if (padat && muatTeks(ctx, gabung, 600, lebar, 29, 27).baris.length === 1) tambah([gabung, 600, 29, 27, rona.gelap])
  else { tambah([isi, 600, 29, 27, rona.gelap]); tambah([masa, 600, 29, 27, KELABU]) }
  const tinggiTeks = teks.reduce((n, [, , s]) => n + s * JARAK, 0)
  return { slot, rona, teks, tinggiTeks, tinggi: Math.max(minTinggi, Math.round(tinggiTeks + 34)) }
}

/** Lukis baris daripada susunBaris: petak tarikh berwarna di kiri, teks bermula di `teksX`. `putih` untuk kad berwarna. */
export function lukisBaris(ctx, { slot, rona, teks, tinggiTeks, tinggi }, y, lebarTarikh, teksX, putih) {
  const tulis = penulis(ctx)
  const kecil = tinggi < 130, tengah = y + tinggi / 2, tx = TEPI + lebarTarikh / 2
  ctx.fillStyle = putih ? KERTAS : rona.petak || campur("#ffffff", rona.utama, 0.1); ctx.beginPath(); ctx.roundRect(TEPI, y, W - TEPI * 2, tinggi, 32); ctx.fill()
  berbayang(ctx, () => { ctx.fillStyle = rona.utama; ctx.beginPath(); ctx.roundRect(TEPI, y, lebarTarikh, tinggi, 32); ctx.fill() }, 10, 0.22)
  tulis(slot.hari || "", tx, tengah - (kecil ? 22 : 28), 700, kecil ? 26 : 29, "#fff", "center")
  tulis(formatTarikh(slot.tarikh).replace(/\s.*$/, "") || "–", tx, tengah + (kecil ? 42 : 46), 800, kecil ? 68 : 78, "#fff", "center")
  let ty = tengah - tinggiTeks / 2
  for (const [t, berat, saiz, warna] of teks) { tulis(t, teksX, ty + saiz, berat, saiz, warna); ty += saiz * JARAK }
}

/** Latar langit (gradien rona), sinar lembut dan dua busur di belakang masjid. */
export function lukisLangit(ctx, { gelap, utama, cerah, langit: warnaLangit, busur = utama }, H, yBusur) {
  const langit = warnaLangit ? ctx.createLinearGradient(0, 0, 0, 880) : ctx.createLinearGradient(0, 0, W, 900)
  for (const [p, w] of warnaLangit || [[0, gelap], [1, utama]]) langit.addColorStop(p, w)
  ctx.fillStyle = langit; ctx.fillRect(0, 0, W, H)
  const sinar = ctx.createRadialGradient(CX, 620, 60, CX, 620, 560)
  sinar.addColorStop(0, cerah + "59"); sinar.addColorStop(1, cerah + "00")
  ctx.fillStyle = sinar; ctx.fillRect(0, 0, W, 900)
  for (const [r, p] of [[418, 0.08], [345, 0.18]]) berbayang(ctx, () => { ctx.fillStyle = campur(busur, cerah, p); ctx.beginPath(); ctx.arc(CX, yBusur, r, 0, Math.PI * 2); ctx.fill() })
}
