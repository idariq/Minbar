// Poster kuliah dan majlis — gaya "papercraft" (lapisan kertas): langit satu rona ikut program,
// matahari/bulan ikut waktu, masjid bergaris putih, mihrab penceramah, dan panel cerah untuk maklumat.
// Dibaca di WhatsApp oleh warga emas: maklumat penting ≥ 38px pada kanvas 1080×1440.
import { MAJLIS_BESAR_DATA } from "../konstanta.js"
import { getNamaProgram } from "../program.js"
import { tarikhKeISO } from "../tarikh.js"
import { bolehTasbih } from "../templat.js"
import { laluanMihrab, lukisFotoDalam, muatImej, muatkanBaris } from "./posterMihrab.js"
import { ronaPoster } from "./ronaPoster.js"

const W = 1080, H = 1440, CX = W / 2
const FON = "'Plus Jakarta Sans'"
const KERTAS = "#fffdf9", TINTA = "#141a24", KELABU = "#4a5564"
const PANEL_Y = 850, KAKI_Y = H - 80
const MASJID_Y = 330   // public/poster-masjid.webp dilukis penuh lebar bermula di sini
const BLN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]
const LABEL_GENERIK = ["umum", "am", "tiada", "-", "–"]

const AYAT_LALAI = {
  ayat: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
  terjemah: "Sesiapa menempuh jalan menuntut ilmu, Allah mudahkan jalannya ke syurga.", src: "HR Muslim",
}
const AYAT_ZIKIR = {
  ayat: "أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ",
  terjemah: "Ketahuilah, dengan zikrullah itu, tenang tenteramlah hati manusia.", src: "Surah Ar-Ra'd: 28",
}

// ── Fon ── tunggu helaian gaya benar-benar siap (bukan anggaran masa) dan muat subset Arab
// secara khusus; jika tidak, poster pertama dilukis dengan fon sistem.
let _fon = null
function pastikanFon() {
  _fon ||= (async () => {
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Amiri&display=swap"
    const siap = await new Promise(r => { l.onload = () => r(true); l.onerror = () => r(false); setTimeout(() => r(false), 8000); document.head.appendChild(l) })
    const hasil = await Promise.allSettled([
      ...[500, 600, 700, 800].map(b => document.fonts.load(`${b} 20px ${FON}`)),
      document.fonts.load("20px Amiri", AYAT_LALAI.ayat),
    ])
    if (!siap || hasil.some(h => h.status === "rejected" || !h.value.length)) _fon = null   // talian lemah: cuba lagi pada jana berikutnya
  })()
  return _fon
}

const campur = (a, b, p) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p)).join(",")})`

// Lukis `f` dengan bayang lembut di bawahnya, seperti kertas bertindih
function berbayang(ctx, f, kabur = 16, alfa = 0.3) {
  ctx.save(); ctx.shadowColor = `rgba(0,0,0,${alfa})`; ctx.shadowBlur = kabur; ctx.shadowOffsetY = 6; f(); ctx.restore()
}

function lukisAwan(ctx, cx, cy, z, warna) {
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
function lukisCakerawala(ctx, waktu, tajuk) {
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

export async function janaPosterId(ruj, slot, mingguKe = 1) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj

  // ── Data ──
  const program = getNamaProgram(slot)
  const majlis = MAJLIS_BESAR_DATA[program]
  const rona = ronaPoster(slot)
  const { gelap, utama, cerah, pudar } = rona
  const masjid = data?.masjid || "Masjid Parit Setongkat"
  const penceramah = (slot.penceramah || "").trim()
  const iso = tarikhKeISO(slot.tarikh, bulanAktif?.bulan)
  const dt = iso ? new Date(iso + "T00:00:00") : null
  const masa = majlis?.masa || getMasaSlot(slot) || ""   // kosong = tidak dipaparkan
  const pengisian = getPengisian(slot) || ""
  const sep = pengisian.indexOf(" – ")
  const topikMentah = (sep >= 0 ? pengisian.slice(0, sep) : pengisian).trim()
  const topik = LABEL_GENERIK.includes(topikMentah.toLowerCase()) || topikMentah === program ? "" : topikMentah
  const kitab = sep >= 0 ? pengisian.slice(sep + 3).trim() : ""
  const tasbih = slot.solatTasbih && bolehTasbih(slot.waktu, slot.jenisProgram)
  const jemputan = program === "Kelas Muslimat" ? "Muslimat dijemput hadir"
    : program === "Tazkirah Jumaat" ? "Muslimin dijemput hadir"
    : "Muslimin dan Muslimat dijemput hadir"

  const url = semPenceramah.find(p => p.nama === slot.penceramah)?.gambar_url
  const [foto, logo, masjidImg] = await Promise.all([
    url ? muatImej(url) : null, muatImej("/logo-masjid.jpg"), muatImej("/poster-masjid.webp"), pastikanFon(),
  ])

  const canvas = document.createElement("canvas")
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext("2d")
  const tulis = (teks, x, y, berat, saiz, warna, jajar = "left") => { ctx.font = `${berat} ${saiz}px ${FON}`; ctx.fillStyle = warna; ctx.textAlign = jajar; ctx.fillText(teks, x, y) }
  const muat = (teks, berat, lebar, mula, min) => muatkanBaris(ctx, teks, s => `${berat} ${s}px ${FON}`, lebar, mula, min)

  // ── Susun teks tajuk dahulu: teks yang panjang menolak mihrab ke bawah supaya tidak bertindih ──
  const barisAtas = []
  let ty = topik || kitab ? 208 : 232
  const tj = muat(program, 800, W - 110, 98, 58)
  if (tj.baris.length > 1) ty = 178
  tj.baris.forEach((b, i) => barisAtas.push([b, ty + i * tj.saiz, 800, tj.saiz, "#fff"]))
  ty += (tj.baris.length - 1) * tj.saiz
  ctx.font = `800 ${tj.saiz}px ${FON}`
  const tajuk = { separuh: Math.max(...tj.baris.map(b => ctx.measureText(b).width)) / 2, atas: barisAtas[0][1] - tj.saiz * 0.75 }
  if (topik) {
    const m = muat(topik, 700, W - 130, 44, 34)
    m.baris.forEach(b => { ty += m.saiz + 14; barisAtas.push([b, ty, 700, m.saiz, cerah]) })
  }
  if (kitab) {
    const m = muat(kitab, 600, W - 130, 32, 28)
    m.baris.forEach(b => { ty += m.saiz + 11; barisAtas.push([b, ty, 600, m.saiz, "#fff"]) })
  }
  const AW = 476, AX = CX - AW / 2, AY = 356 + Math.max(0, ty - 309)

  // ── Langit ──
  const langit = rona.langit ? ctx.createLinearGradient(0, 0, 0, 880) : ctx.createLinearGradient(0, 0, W, 900)
  for (const [p, w] of rona.langit || [[0, gelap], [1, utama]]) langit.addColorStop(p, w)
  ctx.fillStyle = langit; ctx.fillRect(0, 0, W, H)
  const sinar = ctx.createRadialGradient(CX, 620, 60, CX, 620, 560)
  sinar.addColorStop(0, cerah + "59"); sinar.addColorStop(1, cerah + "00")
  ctx.fillStyle = sinar; ctx.fillRect(0, 0, W, 900)
  for (const [r, p] of [[418, 0.08], [345, 0.18]]) berbayang(ctx, () => { ctx.fillStyle = campur(utama, cerah, p); ctx.beginPath(); ctx.arc(CX, 692, r, 0, Math.PI * 2); ctx.fill() })
  lukisCakerawala(ctx, slot.waktu, tajuk)
  const awan = p => rona.awan ? campur(utama, rona.awan, p + 0.3) : campur(utama, cerah, p)
  lukisAwan(ctx, 20, 344, 0.8, awan(0.42)); lukisAwan(ctx, 1062, 344, 0.8, awan(0.42))
  if (AY < 390) { lukisAwan(ctx, 262, 470, 0.72, awan(0.62)); lukisAwan(ctx, 792, 432, 0.66, awan(0.62)) }   // teks panjang: jangan letak awan di belakangnya

  // ── Masjid ──
  if (masjidImg) berbayang(ctx, () => ctx.drawImage(masjidImg, 0, MASJID_Y), 18, 0.42)
  const teduh = ctx.createLinearGradient(0, 740, 0, 900)
  teduh.addColorStop(0, gelap + "00"); teduh.addColorStop(1, gelap + (rona.langit ? "80" : "d9"))
  ctx.fillStyle = teduh; ctx.fillRect(0, 740, W, 180)

  // ── Mihrab dan penceramah ──
  const bingkai = () => laluanMihrab(ctx, AX - 16, AY - 24, AW + 32, 640)
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 36; ctx.fillStyle = gelap; bingkai(); ctx.fill(); ctx.restore()
  ctx.strokeStyle = KERTAS; ctx.lineWidth = 8; bingkai(); ctx.stroke()
  ctx.save(); laluanMihrab(ctx, AX, AY, AW, 580); ctx.clip()
  const dalam = ctx.createLinearGradient(0, AY, 0, PANEL_Y)
  dalam.addColorStop(0, cerah); dalam.addColorStop(1, pudar)
  ctx.fillStyle = dalam; ctx.fillRect(AX, AY, AW, 580)
  const tinggi = PANEL_Y - 16 - AY
  if (foto) lukisFotoDalam(ctx, foto, AX, AY, AW, tinggi)
  else {
    ctx.fillStyle = utama; ctx.globalAlpha = 0.35
    ctx.beginPath(); ctx.arc(CX, AY + tinggi * 0.42, 84, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(CX, AY + tinggi + 10, 172, 170, 0, Math.PI, Math.PI * 2); ctx.fill()
  }
  ctx.restore()

  // ── Kepala: logo + masjid (+ biro; majlis besar ialah acara masjid, bukan satu biro) + tajuk ──
  ctx.font = `700 32px ${FON}`
  const hx = CX - (ctx.measureText(masjid).width + 84) / 2
  ctx.save(); ctx.beginPath(); ctx.arc(hx + 34, 60, 34, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip()
  if (logo) ctx.drawImage(logo, hx, 26, 68, 68)
  ctx.restore()
  tulis(masjid, hx + 84, majlis ? 71 : 56, 700, 32, "#fff")
  if (!majlis) tulis("Biro Pendidikan dan Dakwah", hx + 84, 87, 500, 24, "rgba(255,255,255,0.92)")
  barisAtas.forEach(([b, y, berat, saiz, warna]) => tulis(b, CX, y, berat, saiz, warna, "center"))

  // ── Panel maklumat (dua lapis) ──
  berbayang(ctx, () => { ctx.fillStyle = cerah; ctx.beginPath(); ctx.roundRect(0, PANEL_Y - 16, W, 200, [62, 62, 0, 0]); ctx.fill() }, 20)
  berbayang(ctx, () => { ctx.fillStyle = KERTAS; ctx.beginPath(); ctx.roundRect(0, PANEL_Y, W, H, [56, 56, 0, 0]); ctx.fill() }, 24, 0.25)
  const nm = muat(penceramah, 800, W - 120, 50, 50)
  let y = PANEL_Y + 80
  nm.baris.forEach(b => { tulis(b, CX, y, 800, nm.saiz, TINTA, "center"); y += 58 })

  // Petak tarikh
  const PY = y - 18, PH = 212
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
    ctx.fillStyle = pudar; ctx.beginPath(); ctx.roundRect(60, y, W - 120, 62, 31); ctx.fill()
    tulis("Didahului Solat Sunat Tasbih", CX, y + 42, 700, 32, gelap, "center")
    y += 62
  }

  // ── Kaki: jemputan, dan ayat/hadis di ruang yang berbaki ──
  ctx.fillStyle = gelap; ctx.fillRect(0, KAKI_Y, W, 80)
  tulis(jemputan, CX, KAKI_Y + 52, 700, 34, "#fff", "center")
  lukisAyat(ctx, majlis || (program === "Majlis Zikir" ? AYAT_ZIKIR : AYAT_LALAI), y, KAKI_Y, gelap)

  // ── Pratonton ──
  const [fy, fm] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BLN[parseInt(fm) - 1] || ""} ${fy || ""}`.trim()
  const filename = `${program} (${slot.hari || ""}, Minggu ${mingguKe}) - ${slot.penceramah || ""}${bulanLabel ? ` - ${bulanLabel}` : ""}.png`.replace(/\s+/g, " ").trim()
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename })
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
