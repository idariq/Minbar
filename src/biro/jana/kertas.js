// Bahagian yang dikongsi poster, kad penceramah dan jadual mingguan — gaya "papercraft" (lapisan kertas):
// langit satu rona ikut program, matahari/bulan ikut waktu, masjid bergaris putih, mihrab penceramah,
// dan panel cerah dengan nama penceramah. Pemanggil melukis maklumat di bawah nama.
import { formatTarikh } from "../tarikh.js"
import { laluanMihrab, lukisFotoDalam, muatImej, muatkanBaris } from "./posterMihrab.js"

export const W = 1080, CX = W / 2
export const FON = "'Plus Jakarta Sans'"
export const TINTA = "#141a24", KELABU = "#4a5564"
export const BLN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]
export const KERTAS = "#fffdf9"
const PANEL_Y = 850
const MASJID_Y = 330   // public/poster-masjid.webp dilukis penuh lebar bermula di sini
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

function lukisMatahari(ctx, x, y) {
  berbayang(ctx, () => {
    ctx.fillStyle = "#ffd76a"; ctx.beginPath()
    for (let i = 0; i < 32; i++) { const t = i / 32 * Math.PI * 2, r = i % 2 ? 50 : 66; ctx.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r) }
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.fill()
  })
}

function lukisBulan(ctx, x, y) {
  const c = document.createElement("canvas"); c.width = c.height = 120
  const q = c.getContext("2d")
  q.fillStyle = "#ffe9a8"; q.beginPath(); q.arc(60, 60, 48, 0, Math.PI * 2); q.fill()
  q.globalCompositeOperation = "destination-out"; q.beginPath(); q.arc(80, 48, 40, 0, Math.PI * 2); q.fill()
  berbayang(ctx, () => ctx.drawImage(c, x - 60, y - 60))
}

function lukisBintang(ctx, x, y, r) {
  berbayang(ctx, () => {
    ctx.fillStyle = "#ffe9a8"; ctx.beginPath()
    for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2, j = i % 2 ? r * 0.42 : r; ctx.lineTo(x + Math.cos(t) * j, y + Math.sin(t) * j) }
    ctx.closePath(); ctx.fill()
  }, 6)
}

// Jejak matahari dari kiri ke kanan: Duha baru naik (kiri, rendah), tengah hari tinggi, Asar condong (kanan, rendah).
// Subuh: fajar tanpa bulan/matahari (langitnya sendiri yang cerah). Tajuk yang lebar menolak matahari ke penjuru atas.
const MATAHARI = { Duha: { x: 96, y: 258 }, Zohor: { x: 978, y: 98 }, Jumaat: { x: 978, y: 98 }, Asar: { x: 996, y: 274 } }
export function lukisCakerawala(ctx, waktu, tajuk) {
  if (waktu === "Subuh") return
  const m = MATAHARI[waktu], x = m?.x || 978
  const sesak = Math.abs(x - CX) - 76 < tajuk.separuh   // tajuk sampai ke lajur matahari/bulan
  const y = m && !sesak ? m.y : 98
  const rapat = sesak && tajuk.atas < y + 72   // tajuk juga tinggi: naikkan dan kecilkan
  ctx.save(); ctx.translate(x, rapat ? 60 : y); if (rapat) ctx.scale(0.72, 0.72)
  if (m) lukisMatahari(ctx, 0, 0); else lukisBulan(ctx, 0, 0)
  ctx.restore()
  if (!m) for (const [bx, by, br] of [[86, 84, 14], ...(rapat ? [] : [[150, 132, 8]]), [226, 52, 8], [872, 66, 9]]) lukisBintang(ctx, bx, by, br)
}

/** Teks pada fon poster yang muat dalam `lebar` (lihat muatkanBaris). */
export const muatTeks = (ctx, teks, berat, lebar, mula, min) => muatkanBaris(ctx, teks, s => `${berat} ${s}px ${FON}`, lebar, mula, min)

/** Penulis teks fon poster: tulis(teks, x, y, berat, saiz, warna, jajar). */
export const penulis = ctx => (teks, x, y, berat, saiz, warna, jajar = "left") => { ctx.font = `${berat} ${saiz}px ${FON}`; ctx.fillStyle = warna; ctx.textAlign = jajar; ctx.fillText(teks, x, y) }

/** Logo, nama masjid dan (jika `biro`) nama biro di bahagian paling atas. */
export function lukisKepala(ctx, logo, masjid, biro) {
  const tulis = penulis(ctx)
  ctx.font = `700 32px ${FON}`
  const hx = CX - (ctx.measureText(masjid).width + 84) / 2
  ctx.save(); ctx.beginPath(); ctx.arc(hx + 34, 60, 34, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip()
  if (logo) ctx.drawImage(logo, hx, 26, 68, 68)
  ctx.restore()
  tulis(masjid, hx + 84, biro ? 56 : 71, 700, 32, "#fff")
  if (biro) tulis("Biro Pendidikan dan Dakwah", hx + 84, 87, 500, 24, "rgba(255,255,255,0.92)")
}

/** Panel cerah dua lapis dari `py` hingga ke bawah kanvas. */
export function lukisPanel(ctx, py, cerah) {
  berbayang(ctx, () => { ctx.fillStyle = cerah; ctx.beginPath(); ctx.roundRect(0, py - 16, W, 200, [62, 62, 0, 0]); ctx.fill() }, 20)
  berbayang(ctx, () => { ctx.fillStyle = KERTAS; ctx.beginPath(); ctx.roundRect(0, py, W, ctx.canvas.height, [56, 56, 0, 0]); ctx.fill() }, 24, 0.25)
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

/** Lukis baris daripada susunBaris: petak tarikh berwarna di kiri, teks bermula di `teksX`. */
export function lukisBaris(ctx, { slot, rona, teks, tinggiTeks, tinggi }, y, lebarTarikh, teksX) {
  const tulis = penulis(ctx)
  const kecil = tinggi < 130, tengah = y + tinggi / 2, tx = TEPI + lebarTarikh / 2
  ctx.fillStyle = campur("#ffffff", rona.utama, 0.1); ctx.beginPath(); ctx.roundRect(TEPI, y, W - TEPI * 2, tinggi, 32); ctx.fill()
  berbayang(ctx, () => { ctx.fillStyle = rona.utama; ctx.beginPath(); ctx.roundRect(TEPI, y, lebarTarikh, tinggi, 32); ctx.fill() }, 10, 0.22)
  tulis(slot.hari || "", tx, tengah - (kecil ? 22 : 28), 700, kecil ? 26 : 29, "#fff", "center")
  tulis(formatTarikh(slot.tarikh).replace(/\s.*$/, "") || "–", tx, tengah + (kecil ? 42 : 46), 800, kecil ? 68 : 78, "#fff", "center")
  let ty = tengah - tinggiTeks / 2
  for (const [t, berat, saiz, warna] of teks) { tulis(t, teksX, ty + saiz, berat, saiz, warna); ty += saiz * JARAK }
}

/** Sediakan kanvas W×H dan lukis hingga nama penceramah. `H` boleh fungsi(ctx, y bawah nama) jika tinggi ikut kandungan.
 *  `angkat(ctx, y bawah nama)` = berapa px panel perlu naik untuk memberi ruang kepada maklumat di bawahnya:
 *  tajuk, masjid dan mihrab turut naik sedikit, dan gambar mengecil hanya untuk bakinya. */
export async function lukisKertas({ H, angkat, rona, waktu, tajuk, topik, kitab, masjid, biro, nama, gambarUrl }) {
  const { gelap, utama, cerah, pudar } = rona
  const [foto, logo, masjidImg] = await Promise.all([
    gambarUrl ? muatImej(gambarUrl) : null, muatImej("/logo-masjid.jpg"), muatImej("/poster-masjid.webp"), pastikanFon(),
  ])
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  const tulis = penulis(ctx)
  const muat = (teks, berat, lebar, mula, min) => muatTeks(ctx, teks, berat, lebar, mula, min)
  const nm = muat(nama, 800, W - 120, 50, 50)
  const bawahNama = PANEL_Y + 80 + nm.baris.length * 58
  if (typeof H === "function") H = H(ctx, bawahNama)
  const naik = angkat ? angkat(ctx, bawahNama) : 0, py = PANEL_Y - naik
  const naikMasjid = Math.min(naik, 40)
  canvas.width = W; canvas.height = H

  // ── Susun teks tajuk dahulu: teks yang panjang menolak mihrab ke bawah supaya tidak bertindih ──
  const barisAtas = []
  const tj = muat(tajuk, 800, W - 110, 98, 58)
  const naikTajuk = tj.baris.length > 1 ? 0 : Math.min(naik, 18)   // tajuk dua baris sudah rapat dengan kepala
  let ty = (topik || kitab ? 208 : 232) - naikTajuk
  if (tj.baris.length > 1) ty = 178
  tj.baris.forEach((b, i) => barisAtas.push([b, ty + i * tj.saiz, 800, tj.saiz, "#fff"]))
  ty += (tj.baris.length - 1) * tj.saiz
  ctx.font = `800 ${tj.saiz}px ${FON}`
  const letakTajuk = { separuh: Math.max(...tj.baris.map(b => ctx.measureText(b).width)) / 2, atas: barisAtas[0][1] - tj.saiz * 0.75 }
  if (topik) {
    const m = muat(topik, 700, W - 130, 44, 34)
    m.baris.forEach(b => { ty += m.saiz + 14; barisAtas.push([b, ty, 700, m.saiz, cerah]) })
  }
  if (kitab) {
    const m = muat(kitab, 600, W - 130, 32, 28)
    m.baris.forEach(b => { ty += m.saiz + 11; barisAtas.push([b, ty, 600, m.saiz, "#fff"]) })
  }
  const AW = 476, AX = CX - AW / 2, AY = 356 - naikTajuk + Math.max(0, ty - 309 + naikTajuk)

  // ── Langit ──
  const langit = rona.langit ? ctx.createLinearGradient(0, 0, 0, 880) : ctx.createLinearGradient(0, 0, W, 900)
  for (const [p, w] of rona.langit || [[0, gelap], [1, utama]]) langit.addColorStop(p, w)
  ctx.fillStyle = langit; ctx.fillRect(0, 0, W, H)
  const sinar = ctx.createRadialGradient(CX, 620, 60, CX, 620, 560)
  sinar.addColorStop(0, cerah + "59"); sinar.addColorStop(1, cerah + "00")
  ctx.fillStyle = sinar; ctx.fillRect(0, 0, W, 900)
  for (const [r, p] of [[418, 0.08], [345, 0.18]]) berbayang(ctx, () => { ctx.fillStyle = campur(utama, cerah, p); ctx.beginPath(); ctx.arc(CX, 692 - naikMasjid, r, 0, Math.PI * 2); ctx.fill() })
  lukisCakerawala(ctx, waktu, letakTajuk)
  const awan = p => rona.awan ? campur(utama, rona.awan, p + 0.3) : campur(utama, cerah, p)
  lukisAwan(ctx, 20, 344, 0.8, awan(0.42)); lukisAwan(ctx, 1062, 344, 0.8, awan(0.42))
  if (AY < 390) { lukisAwan(ctx, 262, 470, 0.72, awan(0.62)); lukisAwan(ctx, 792, 432, 0.66, awan(0.62)) }   // teks panjang: jangan letak awan di belakangnya

  // ── Masjid ──
  if (masjidImg) berbayang(ctx, () => ctx.drawImage(masjidImg, 0, MASJID_Y - naikMasjid), 18, 0.42)
  const teduh = ctx.createLinearGradient(0, 740 - naik, 0, 900 - naik)
  teduh.addColorStop(0, gelap + "00"); teduh.addColorStop(1, gelap + (rona.langit ? "80" : "d9"))
  ctx.fillStyle = teduh; ctx.fillRect(0, 740 - naik, W, 180)

  // ── Mihrab dan penceramah ──
  const bingkai = () => laluanMihrab(ctx, AX - 16, AY - 24, AW + 32, 640)
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 36; ctx.fillStyle = gelap; bingkai(); ctx.fill(); ctx.restore()
  ctx.strokeStyle = KERTAS; ctx.lineWidth = 8; bingkai(); ctx.stroke()
  ctx.save(); laluanMihrab(ctx, AX, AY, AW, 580); ctx.clip()
  const dalam = ctx.createLinearGradient(0, AY, 0, py)
  dalam.addColorStop(0, cerah); dalam.addColorStop(1, pudar)
  ctx.fillStyle = dalam; ctx.fillRect(AX, AY, AW, 580)
  const tinggi = py - 16 - AY
  if (foto) lukisFotoDalam(ctx, foto, AX, AY, AW, tinggi)
  else {
    ctx.fillStyle = utama; ctx.globalAlpha = 0.35
    ctx.beginPath(); ctx.arc(CX, AY + tinggi * 0.42, 84, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(CX, AY + tinggi + 10, 172, 170, 0, Math.PI, Math.PI * 2); ctx.fill()
  }
  ctx.restore()

  // ── Kepala: logo + masjid (+ biro; majlis besar ialah acara masjid, bukan satu biro) + tajuk ──
  lukisKepala(ctx, logo, masjid, biro)
  barisAtas.forEach(([b, y, berat, saiz, warna]) => tulis(b, CX, y, berat, saiz, warna, "center"))

  // ── Panel maklumat (dua lapis) ──
  lukisPanel(ctx, py, cerah)
  let y = py + 80
  nm.baris.forEach(b => { tulis(b, CX, y, 800, nm.saiz, TINTA, "center"); y += 58 })
  return { canvas, ctx, tulis, muat, y }
}
