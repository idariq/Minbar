// Poster rangka "Mihrab" — untuk program rutin (Kuliah Subuh/Duha/Asar/Maghrib/Isyak,
// Tazkirah Jumaat, Kelas Muslimat, Kelas Pegawai) dan Majlis Zikir.
// Majlis besar (MAJLIS_BESAR_DATA) kekal guna janaPosterId di poster.js.
import { getNamaProgram, getPosterTheme, pastikanFontPoster } from "../program.js"
import { tarikhKeISO } from "../tarikh.js"
import { bolehTasbih } from "../templat.js"

const W = 1080, H = 1440, CX = W / 2
const GOLD = "#c9a227"
const BLN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]
const LABEL_GENERIK = ["umum", "am", "tiada", "-", "–"]

export const hexRgba = (hex, a) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return `rgba(${r},${g},${b},${a})` }
const goldRgba = a => `rgba(201,162,39,${a})`

const muatImej = url => new Promise(resolve => {
  const img = new Image(); img.crossOrigin = "anonymous"
  img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = url
})

// Lengkung mihrab (tiga titik) — skala drpd laluan asal 418×500
export function laluanMihrab(ctx, x, y, w, h) {
  const sx = w / 418, sy = h / 500
  const P = (px, py) => [x + px * sx, y + py * sy]
  ctx.beginPath()
  ctx.moveTo(...P(0, 500)); ctx.lineTo(...P(0, 228))
  ctx.bezierCurveTo(...P(0, 126), ...P(137, 67), ...P(209, 0))
  ctx.bezierCurveTo(...P(281, 67), ...P(418, 126), ...P(418, 228))
  ctx.lineTo(...P(418, 500)); ctx.closePath()
}

// Bungkus teks: satu baris dahulu (kecilkan fon), jika masih tak muat → dua baris seimbang.
export function muatkanBaris(ctx, teks, fontFn, maxW, saizMula, saizMin) {
  let s = saizMula
  ctx.font = fontFn(s)
  while (s > saizMin && ctx.measureText(teks).width > maxW) { s -= 2; ctx.font = fontFn(s) }
  if (ctx.measureText(teks).width <= maxW) return { baris: [teks], saiz: s }
  const kata = teks.split(" ")
  s = saizMula
  for (; s >= saizMin; s -= 2) {
    ctx.font = fontFn(s)
    let terbaik = null
    for (let i = 1; i < kata.length; i++) {
      const a = ctx.measureText(kata.slice(0, i).join(" ")).width
      const b = ctx.measureText(kata.slice(i).join(" ")).width
      if (Math.max(a, b) <= maxW && (!terbaik || Math.abs(a - b) < terbaik.d)) terbaik = { i, d: Math.abs(a - b) }
    }
    if (terbaik) return { baris: [kata.slice(0, terbaik.i).join(" "), kata.slice(terbaik.i).join(" ")], saiz: s }
  }
  // Jaring keselamatan: bungkus rakus
  ctx.font = fontFn(saizMin)
  const baris = []; let b = ""
  for (const k of kata) {
    const t = b ? b + " " + k : k
    if (ctx.measureText(t).width > maxW && b) { baris.push(b); b = k } else b = t
  }
  if (b) baris.push(b)
  return { baris, saiz: saizMin }
}

export function teksSpasi(ctx, teks, x, y, spasi) {
  if ("letterSpacing" in ctx) {
    ctx.save(); ctx.letterSpacing = `${spasi}px`; ctx.fillText(teks, x + spasi / 2, y); ctx.restore()
  } else ctx.fillText(teks, x, y)
}

export function ikon(ctx, jenis, cx, cy, s) {
  ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"
  const r = s / 2
  ctx.beginPath()
  if (jenis === "kalendar") {
    ctx.roundRect(cx - r, cy - r + 4, s, s - 4, 4); ctx.moveTo(cx - r, cy - r + 14); ctx.lineTo(cx + r, cy - r + 14)
    ctx.moveTo(cx - r / 2, cy - r); ctx.lineTo(cx - r / 2, cy - r + 8); ctx.moveTo(cx + r / 2, cy - r); ctx.lineTo(cx + r / 2, cy - r + 8)
  } else if (jenis === "jam") {
    ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.moveTo(cx, cy - r * 0.55); ctx.lineTo(cx, cy); ctx.lineTo(cx + r * 0.45, cy + r * 0.3)
  } else {
    ctx.moveTo(cx, cy + r); ctx.bezierCurveTo(cx - r * 1.3, cy - r * 0.1, cx - r * 0.8, cy - r, cx, cy - r)
    ctx.bezierCurveTo(cx + r * 0.8, cy - r, cx + r * 1.3, cy - r * 0.1, cx, cy + r)
    ctx.moveTo(cx + r * 0.3, cy - r * 0.15); ctx.arc(cx, cy - r * 0.15, r * 0.3, 0, Math.PI * 2)
  }
  ctx.stroke(); ctx.restore()
}

// Kesan PNG tanpa latar: kedua-dua penjuru atas lutsinar.
export function adaLutsinarAtas(img) {
  try {
    const c = document.createElement("canvas"); c.width = 32; c.height = 32
    const x = c.getContext("2d", { willReadFrequently: true })
    x.drawImage(img, 0, 0, 32, 32)
    return x.getImageData(0, 0, 1, 1).data[3] < 20 && x.getImageData(31, 0, 1, 1).data[3] < 20
  } catch { return false }
}

// Anggar kotak subjek (orang) dalam gambar tanpa PNG lutsinar: piksel yang jauh daripada warna latar
// (purata tepi kiri/kanan/atas). Pecahan 0..1 {x,y,w,h}; null jika tak yakin. Dicache pada objek gambar.
export function kotakSubjek(img) {
  if (img._kotak !== undefined) return img._kotak
  img._kotak = null
  try {
    const N = 64, M = Math.max(16, Math.round(N * img.naturalHeight / img.naturalWidth))
    const c = document.createElement("canvas"); c.width = N; c.height = M
    const x = c.getContext("2d", { willReadFrequently: true })
    x.drawImage(img, 0, 0, N, M)
    const d = x.getImageData(0, 0, N, M).data
    const px = (i, j) => { const k = (j * N + i) * 4; return [d[k], d[k + 1], d[k + 2]] }
    // latar: tepi atas + dua lajur tepi pada separuh atas
    const sampel = []
    for (let i = 0; i < N; i++) sampel.push(px(i, 0), px(i, 1))
    for (let j = 0; j < M / 2; j++) sampel.push(px(0, j), px(1, j), px(N - 1, j), px(N - 2, j))
    const bg = [0, 1, 2].map(k => sampel.reduce((t, v) => t + v[k], 0) / sampel.length)
    const baris = new Array(M).fill(0), lajur = new Array(N).fill(0)
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const v = px(i, j)
      if (Math.abs(v[0] - bg[0]) + Math.abs(v[1] - bg[1]) + Math.abs(v[2] - bg[2]) > 90) { baris[j]++; lajur[i]++ }
    }
    const cari = (arr, min) => [arr.findIndex(v => v >= min), arr.length - 1 - [...arr].reverse().findIndex(v => v >= min)]
    const [y0, y1] = cari(baris, Math.max(3, N * 0.07)), [x0, x1] = cari(lajur, Math.max(3, M * 0.07))
    if (y0 < 0 || x0 < 0 || y1 <= y0 || x1 <= x0) return null
    const k = { x: x0 / N, y: y0 / M, w: (x1 - x0 + 1) / N, h: (y1 - y0 + 1) / M }
    // sudah dibingkai rapat (subjek memenuhi gambar) atau terlalu kecil → tak yakin, guna lalai
    if (k.h > 0.75 || k.w > 0.9 || k.w < 0.15 || k.h < 0.15) return null
    img._kotak = k
  } catch { /* gambar tercemar/tak boleh dibaca */ }
  return img._kotak
}

// Lengkung mihrab + gambar penceramah (dikongsi poster & kad penceramah)
export function lukisLengkungFoto(ctx, { W, H, ax, ay, aw, ah, fotoImg, bgImg, bgRect, ACC }) {
  const CX = ax + aw / 2
  const glow = ctx.createRadialGradient(CX, ay + ah * 0.5, 40, CX, ay + ah * 0.5, 460)
  glow.addColorStop(0, hexRgba(ACC, 0.5)); glow.addColorStop(1, hexRgba(ACC, 0))
  ctx.fillStyle = glow; ctx.fillRect(0, ay - 120, W, ah + 300)

  ctx.save()
  laluanMihrab(ctx, ax, ay, aw, ah); ctx.clip()
  const fill = ctx.createLinearGradient(0, ay, 0, ay + ah)
  if (fotoImg) {
    // Gambar PNG tanpa latar: biar gambar masjid kelihatan menerusi kawasan lutsinar (hanya tona nipis).
    if (bgImg) {
      if (bgRect) ctx.drawImage(bgImg, bgRect.x, bgRect.y, bgRect.w, bgRect.h)
      else {
        const a = bgImg.naturalWidth / bgImg.naturalHeight
        let dw = W, dh = W / a
        if (dh < H) { dh = H; dw = H * a }
        ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh)
      }
    }
    fill.addColorStop(0, hexRgba(ACC, 0.18)); fill.addColorStop(1, hexRgba(ACC, 0.32))
  } else {
    fill.addColorStop(0, hexRgba(ACC, 0.9)); fill.addColorStop(1, hexRgba(ACC, 0.35))
  }
  ctx.fillStyle = fill; ctx.fillRect(ax, ay, aw, ah)
  if (fotoImg) {
    const a = fotoImg.naturalWidth / fotoImg.naturalHeight
    if (adaLutsinarAtas(fotoImg)) {
      // PNG tanpa latar: kecilkan sedikit & sauh ke bawah supaya ada ruang di atas kepala
      const dh = ah * 0.84, dw = dh * a
      ctx.drawImage(fotoImg, CX - dw / 2, ay + ah - dh, dw, dh)
    } else {
      let dw = aw, dh = aw / a
      if (dh < ah) { dh = ah; dw = ah * a }
      let dx = ax + (aw - dw) / 2, dy = ay + (ah - dh) * 0.15
      const kk = kotakSubjek(fotoImg)
      if (kk) {
        // Besarkan supaya subjek memenuhi lengkung (kepala hampir ke puncak), tanpa mengecil bawah lalai & maks 2.4x
        const sLalai = dw / fotoImg.naturalWidth
        const sSasar = Math.min((ah * 0.86) / (kk.h * fotoImg.naturalHeight), (aw * 1.0) / (kk.w * fotoImg.naturalWidth))
        const sk = Math.min(Math.max(sLalai, sSasar), sLalai * 2.4)
        dw = fotoImg.naturalWidth * sk; dh = fotoImg.naturalHeight * sk
        dx = CX - (kk.x + kk.w / 2) * dw
        dy = ay + ah * 0.12 - kk.y * dh
        dx = Math.min(ax, Math.max(ax + aw - dw, dx)); dy = Math.min(ay, Math.max(ay + ah - dh, dy))
      }
      ctx.drawImage(fotoImg, dx, dy, dw, dh)
    }
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.22)"
    ctx.beginPath(); ctx.arc(CX, ay + ah * 0.42, aw * 0.17, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(CX, ay + ah + 10, aw * 0.36, ah * 0.36, 0, Math.PI, Math.PI * 2); ctx.fill()
  }
  const lindung = ctx.createLinearGradient(0, ay + ah - 160, 0, ay + ah)
  lindung.addColorStop(0, "rgba(0,0,0,0)"); lindung.addColorStop(1, "rgba(0,0,0,0.55)")
  ctx.fillStyle = lindung; ctx.fillRect(ax, ay + ah - 160, aw, 160)
  ctx.restore()
  // Garis emas lengkung (luar tebal, dalam nipis)
  ctx.save(); ctx.shadowColor = hexRgba(ACC, 0.8); ctx.shadowBlur = 18
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; laluanMihrab(ctx, ax, ay, aw, ah); ctx.stroke(); ctx.restore()
  ctx.strokeStyle = goldRgba(0.4); ctx.lineWidth = 1.2; laluanMihrab(ctx, ax - 14, ay - 14, aw + 28, ah + 14); ctx.stroke()

}

export async function janaPosterMihrab(ruj, slot, mingguKe = 1) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj
  const namaProgram = getNamaProgram(slot)
  const isZikir = namaProgram === "Majlis Zikir"
  const theme = getPosterTheme(slot)
  const [TR, TG, TB] = theme.bg
  const ACC = theme.acc, ACL = theme.acl
  const pObj = semPenceramah.find(p => p.nama === slot.penceramah)

  const canvas = document.createElement("canvas")
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext("2d")
  await pastikanFontPoster()
  const [fotoImg, logoImg, bgImg] = await Promise.all([
    pObj?.gambar_url ? muatImej(pObj.gambar_url) : Promise.resolve(null),
    muatImej(window.location.origin + "/logo-masjid.jpg"),
    muatImej(window.location.origin + "/masjid-bg.jpg"),
  ])

  // ── Data ──
  const iso = tarikhKeISO(slot.tarikh, bulanAktif?.bulan)
  const dt = iso ? new Date(iso + "T00:00:00") : null
  const tarikhStr = dt ? `${slot.hari || ""}, ${dt.getDate()} ${BLN[dt.getMonth()]} ${dt.getFullYear()}` : (slot.tarikh || "")
  const masaStr = getMasaSlot(slot) || ""
  const lokasiStr = data?.masjid || "Masjid Parit Setongkat"
  const pengisian = getPengisian(slot)
  const sepIdx = pengisian ? pengisian.indexOf(" – ") : -1
  const rawTopik = pengisian ? (sepIdx >= 0 ? pengisian.slice(0, sepIdx) : pengisian) : ""
  const topikStr = LABEL_GENERIK.includes(rawTopik.trim().toLowerCase()) ? "" : rawTopik.trim()
  const kitabStr = pengisian && sepIdx >= 0 ? pengisian.slice(sepIdx + 3).trim() : ""
  const inviteTxt = namaProgram === "Kelas Muslimat" ? "Muslimat dijemput hadir"
    : namaProgram === "Tazkirah Jumaat" ? "Muslimin dijemput hadir"
    : "Muslimin dan Muslimat dijemput hadir"

  // Lukis keseluruhan poster; pulangkan berapa piksel kandungan melimpah ke bawah (0 = muat).
  const lukis = ahArg => {
  ctx.clearRect(0, 0, W, H)
  // ── Latar ──
  // Gambar masjid dalam warna asal; lapisan tema nipis di atas, lebih pekat di bawah (kebolehbacaan teks).
  ctx.fillStyle = `rgb(${TR},${TG},${TB})`; ctx.fillRect(0, 0, W, H)
  if (bgImg) {
    const a = bgImg.naturalWidth / bgImg.naturalHeight
    let dw = W, dh = W / a
    if (dh < H) { dh = H; dw = H * a }
    ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh)
  }
  const lap = ctx.createLinearGradient(0, 0, 0, H)
  lap.addColorStop(0, `rgba(${TR},${TG},${TB},0.22)`)
  lap.addColorStop(0.38, `rgba(${TR},${TG},${TB},0.14)`)
  lap.addColorStop(0.55, `rgba(${TR},${TG},${TB},0.5)`)
  lap.addColorStop(0.7, `rgba(${TR},${TG},${TB},0.8)`)
  lap.addColorStop(1, `rgba(${Math.round(TR * 0.6)},${Math.round(TG * 0.6)},${Math.round(TB * 0.6)},0.92)`)
  ctx.fillStyle = lap; ctx.fillRect(0, 0, W, H)
  // Lapisan gelap lembut di pengepala supaya tajuk emas jelas di atas langit cerah
  const atas = ctx.createLinearGradient(0, 0, 0, 180)
  atas.addColorStop(0, "rgba(0,0,0,0.6)"); atas.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = atas; ctx.fillRect(0, 0, W, 180)

  // Bingkai emas berganda
  ctx.strokeStyle = goldRgba(0.55); ctx.lineWidth = 2; ctx.strokeRect(26, 26, W - 52, H - 52)
  ctx.strokeStyle = goldRgba(0.25); ctx.lineWidth = 1; ctx.strokeRect(38, 38, W - 76, H - 76)

  // ── Pengepala ──
  const hY = 86
  const tajuk1 = "BIRO PENDIDIKAN DAN DAKWAH"
  ctx.font = "700 22px Lato"
  const t1W = ctx.measureText(tajuk1).width + tajuk1.length * 4
  ctx.font = "700 32px 'Playfair Display'"
  const t2W = ctx.measureText(lokasiStr).width
  const grpW = 72 + 24 + Math.max(t1W, t2W)
  const gx = CX - grpW / 2
  ctx.save()
  ctx.beginPath(); ctx.arc(gx + 36, hY, 36, 0, Math.PI * 2); ctx.closePath()
  ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip()
  if (logoImg) ctx.drawImage(logoImg, gx, hY - 36, 72, 72)
  ctx.restore()
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(gx + 36, hY, 36, 0, Math.PI * 2); ctx.stroke()
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2
  ctx.textAlign = "left"; ctx.fillStyle = "#e0b93a"; ctx.font = "700 22px Lato"
  teksSpasi(ctx, tajuk1, gx + 96, hY - 6, 4)
  ctx.fillStyle = "#fff"; ctx.font = "700 32px 'Playfair Display'"
  ctx.fillText(lokasiStr, gx + 96, hY + 30)
  ctx.restore()

  // ── Mihrab + gambar penceramah ──
  const ah = ahArg, aw = ah >= 500 ? 460 : Math.max(400, Math.round(ah * 0.92))
  const ax = CX - aw / 2, ay = 150
  lukisLengkungFoto(ctx, { W, H, ax, ay, aw, ah, fotoImg, bgImg, ACC })

  // ── Plat nama ──
  const namaPenuh = (slot.penceramah || "").trim()
  const plW = 800
  const nm = muatkanBaris(ctx, namaPenuh, s => `italic 700 ${s}px 'Playfair Display'`, plW - 60, 46, 46)
  const nmH = nm.baris.length * (nm.saiz + 6)
  const plH = 54 + nmH + 24
  const plY = ay + ah - 12
  ctx.save()
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8
  ctx.fillStyle = `rgba(${Math.round(TR * 0.6)},${Math.round(TG * 0.6)},${Math.round(TB * 0.6)},0.96)`
  ctx.beginPath(); ctx.roundRect(CX - plW / 2, plY, plW, plH, 6); ctx.fill(); ctx.restore()
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(CX - plW / 2, plY, plW, plH, 6); ctx.stroke()
  ctx.textAlign = "center"; ctx.fillStyle = GOLD; ctx.font = "700 22px Lato"
  teksSpasi(ctx, isZikir ? "PEMIMPIN MAJLIS" : "PENCERAMAH JEMPUTAN", CX, plY + 36, 4)
  ctx.fillStyle = "#fff"; ctx.font = `italic 700 ${nm.saiz}px 'Playfair Display'`
  nm.baris.forEach((b, i) => ctx.fillText(b, CX, plY + 54 + nm.saiz + i * (nm.saiz + 6) - 6))

  // ── Tajuk program ──
  let y = plY + plH + 30
  const tj = muatkanBaris(ctx, namaProgram.toUpperCase(), s => `900 ${s}px 'Playfair Display'`, W - 150, 92, 52)
  const tjAlas = tj.baris.length > 1 ? 1.08 : 1
  tj.baris.forEach((b, i) => {
    ctx.font = `900 ${tj.saiz}px 'Playfair Display'`
    const mw = ctx.measureText(b).width
    const g = ctx.createLinearGradient(CX - mw / 2, 0, CX + mw / 2, 0)
    g.addColorStop(0, "#fff4c9"); g.addColorStop(0.5, "#e6c04f"); g.addColorStop(1, "#b8891b")
    y += tj.saiz * tjAlas * (i === 0 ? 0.92 : 1)
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3
    ctx.fillStyle = g; ctx.textAlign = "center"; ctx.fillText(b, CX, y); ctx.restore()
  })
  if (topikStr) {
    const tp = muatkanBaris(ctx, topikStr, s => `italic 700 ${s}px 'Playfair Display'`, W - 170, 52, 34)
    ctx.fillStyle = ACL
    tp.baris.forEach(b => { y += tp.saiz + 12; ctx.font = `italic 700 ${tp.saiz}px 'Playfair Display'`; ctx.fillText(b, CX, y) })
  }
  if (kitabStr) {
    const kt = muatkanBaris(ctx, kitabStr, s => `400 ${s}px Lato`, W - 190, 34, 26)
    ctx.fillStyle = "rgba(255,255,255,0.78)"
    kt.baris.forEach(b => { y += kt.saiz + 10; ctx.font = `400 ${kt.saiz}px Lato`; ctx.fillText(b, CX, y) })
  }

  // ── Bar maklumat (tarikh / masa / lokasi) ──
  y += (topikStr || kitabStr) ? (isZikir ? 24 : 32) : 44
  // Tiga baris bertindan (ikon + label di kiri, nilai besar di kanan) supaya mudah dibaca warga emas di telefon
  const lajur = [
    { ik: "kalendar", label: "TARIKH", nilai: tarikhStr },
    { ik: "jam", label: "MASA", nilai: masaStr },
    { ik: "pin", label: "LOKASI", nilai: lokasiStr },
  ].filter(l => l.label !== "MASA" || l.nilai)   // masa kosong = baris MASA tidak dipaparkan
  const totalW = 900, labW = 250
  const bx = CX - totalW / 2
  const muat = lajur.map(l => muatkanBaris(ctx, l.nilai, s => `700 ${s}px Lato`, totalW - labW - 8, 42, 30))
  const tinggiBaris = muat.map(m => (m.baris.length > 1 ? 24 + m.baris.length * (m.saiz + 8) : 74))
  const barH = tinggiBaris.reduce((a, h) => a + h, 0)
  ctx.strokeStyle = goldRgba(0.7); ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + totalW, y); ctx.moveTo(bx, y + barH); ctx.lineTo(bx + totalW, y + barH); ctx.stroke()
  let ry = y
  lajur.forEach((l, i) => {
    const hb = tinggiBaris[i], cy = ry + hb / 2
    if (i > 0) { ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx + 20, ry); ctx.lineTo(bx + totalW - 20, ry); ctx.stroke(); ctx.restore() }
    ikon(ctx, l.ik, bx + 28, cy, 30)
    ctx.fillStyle = GOLD; ctx.textAlign = "left"; ctx.font = "700 22px Lato"; teksSpasi(ctx, l.label, bx + 66, cy + 8, 3)
    ctx.fillStyle = "#fff"; ctx.font = `700 ${muat[i].saiz}px Lato`
    const n = muat[i].baris.length, lh = muat[i].saiz + 8
    muat[i].baris.forEach((bs, j) => ctx.fillText(bs, bx + labW, cy - ((n - 1) * lh) / 2 + j * lh + muat[i].saiz * 0.35))
    ry += hb
  })
  ctx.textAlign = "center"
  y += barH
  const garisEmas = yy => { ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx + 20, yy); ctx.lineTo(bx + totalW - 20, yy); ctx.stroke(); ctx.restore() }
  if (slot.solatTasbih && bolehTasbih(slot.waktu, slot.jenisProgram)) {
    y += 44
    ctx.fillStyle = goldRgba(0.96); ctx.font = "700 30px Lato"; ctx.textAlign = "center"
    ctx.fillText("✦ Didahului Solat Sunat Tasbih ✦", CX, y)
    y += 24
    garisEmas(y)
    y += 0
  }

  // ── Hadis (kaki) ──
  y += isZikir ? 54 : 58
  ctx.save(); ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.fillStyle = "#f4e3a8"
  let ahf = isZikir ? 36 : 32
  const arab = isZikir
    ? ["ٱلَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ", "أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ"]
    : ["مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ"]
  ctx.font = `400 ${ahf}px Amiri`
  while (ahf > 22 && arab.some(l => ctx.measureText(l).width > W - 160)) { ahf -= 2; ctx.font = `400 ${ahf}px Amiri` }
  arab.forEach((l, i) => ctx.fillText(l, CX, y + i * (ahf + 14)))
  ctx.restore()
  y += (arab.length - 1) * (ahf + 14)
  const sumber = isZikir ? "(Ar-Ra'd: 28)" : "(HR Muslim)"
  const terj = isZikir
    ? ["(Iaitu) orang-orang yang beriman dan tenang tenteram hati mereka dengan zikrullah.", `Ketahuilah, dengan zikrullah itu, tenang tenteramlah hati manusia. ${sumber}`]
    : [`"Sesiapa yang menempuh jalan menuntut ilmu, Allah mudahkan baginya jalan ke syurga." ${sumber}`]
  let trf = 22
  ctx.font = `italic 400 ${trf}px Lato`
  while (trf > 15 && terj.some(l => ctx.measureText(l).width > W - 130)) { trf--; ctx.font = `italic 400 ${trf}px Lato` }
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.textAlign = "center"
  terj.forEach((l, i) => ctx.fillText(l, CX, y + 38 + i * (trf + 8)))
  y += 38 + (terj.length - 1) * (trf + 8)

  // ── Jemputan + nota ──
  const iy = y + 62
  ctx.fillStyle = GOLD; ctx.font = "700 italic 32px Lato"
  ctx.fillText(inviteTxt, CX, iy)
  ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "italic 400 18px Lato"
  const notaY = Math.max(iy + 32, H - 64)
  ctx.fillText("*Tertakluk kepada perubahan tanpa notis awal", CX, notaY)
  return Math.max(0, iy + 32 - (H - 64))
  }
  let ahMula = 520
  const lebih = lukis(ahMula)
  if (lebih > 0) lukis(Math.max(300, ahMula - lebih - 4))

  // ── Pratonton ──
  const penceramahNama = slot.penceramah || ""
  const [fnY, fnM] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BLN[parseInt(fnM) - 1] || ""} ${fnY || ""}`.trim()
  const filename = `${namaProgram} (${slot.hari || ""}, Minggu ${mingguKe}) - ${penceramahNama}${bulanLabel ? ` - ${bulanLabel}` : ""}.png`.replace(/\s+/g, " ").trim()
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename })
}
