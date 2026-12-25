// Alat lukisan canvas yang dikongsi poster (kertas.js) dan kad penceramah: bentuk mihrab,
// pembungkus teks, dan peletakan gambar penceramah.

export const muatImej = url => new Promise(resolve => {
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

// Kesan PNG tanpa latar: kedua-dua penjuru atas lutsinar.
function adaLutsinarAtas(img) {
  try {
    const c = document.createElement("canvas"); c.width = 32; c.height = 32
    const x = c.getContext("2d", { willReadFrequently: true })
    x.drawImage(img, 0, 0, 32, 32)
    return x.getImageData(0, 0, 1, 1).data[3] < 20 && x.getImageData(31, 0, 1, 1).data[3] < 20
  } catch { return false }
}

// Anggar kotak subjek (orang) dalam gambar tanpa PNG lutsinar: piksel yang jauh daripada warna latar
// (purata tepi kiri/kanan/atas). Pecahan 0..1 {x,y,w,h}; null jika tak yakin. Dicache pada objek gambar.
function kotakSubjek(img) {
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

// Kotak kandungan (piksel tidak lutsinar) dalam PNG tanpa latar, pecahan 0..1
function kotakLutsinar(img) {
  if (img._kotakLutsinar) return img._kotakLutsinar
  const N = 128, c = document.createElement("canvas"); c.width = N; c.height = N
  const x = c.getContext("2d", { willReadFrequently: true })
  x.drawImage(img, 0, 0, N, N)
  const d = x.getImageData(0, 0, N, N).data
  let x0 = N, x1 = -1, y0 = N, y1 = -1
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (d[(j * N + i) * 4 + 3] > 60) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j) }
  return (img._kotakLutsinar = x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0 / N, y: y0 / N, w: (x1 - x0 + 1) / N, h: (y1 - y0 + 1) / N })
}

// Gambar penceramah di dalam lengkung (ax, ay, aw, ah); pemanggil sudah memotong (clip) ke bentuk mihrab.
export function lukisFotoDalam(ctx, fotoImg, ax, ay, aw, ah) {
  const CX = ax + aw / 2
  const a = fotoImg.naturalWidth / fotoImg.naturalHeight
  if (adaLutsinarAtas(fotoImg)) {
    // PNG tanpa latar: skala ikut badan sebenar (bukan bingkai fail) supaya saiz semua penceramah selaras;
    // badan duduk di alas, kepala hampir ke puncak, dan tidak melebihi lebar lengkung.
    const k = kotakLutsinar(fotoImg)
    const sk = Math.min((ah * 0.86) / (k.h * fotoImg.naturalHeight), (aw * 1.04) / (k.w * fotoImg.naturalWidth))
    const dw = fotoImg.naturalWidth * sk, dh = fotoImg.naturalHeight * sk
    ctx.drawImage(fotoImg, CX - (k.x + k.w / 2) * dw, ay + ah - (k.y + k.h) * dh, dw, dh)
  } else {
    let dw = aw, dh = aw / a
    if (dh < ah) { dh = ah; dw = ah * a }
    let dx = ax + (aw - dw) / 2, dy = ay + (ah - dh) * 0.15
    const kk = kotakSubjek(fotoImg)
    if (kk) {
      // Besarkan supaya subjek memenuhi lengkung (kepala hampir ke puncak), tanpa mengecil bawah lalai & maks 2.4x
      const sLalai = dw / fotoImg.naturalWidth
      // Kotak tirus yang tidak sampai ke bawah = hanya kepala dikesan (jubah cerah atas latar cerah): kira badan sekali
      const kepala = (kk.w * fotoImg.naturalWidth) / (kk.h * fotoImg.naturalHeight) < 0.8 && kk.y + kk.h < 0.95
      const tinggi = kepala ? Math.min(kk.h * 1.8, 1 - kk.y) : kk.h
      const sSasar = Math.min((ah * 0.86) / (tinggi * fotoImg.naturalHeight), (aw * 1.0) / (kk.w * fotoImg.naturalWidth))
      const sk = Math.min(Math.max(sLalai, sSasar), sLalai * 2.4)
      dw = fotoImg.naturalWidth * sk; dh = fotoImg.naturalHeight * sk
      dx = CX - (kk.x + kk.w / 2) * dw
      dy = ay + ah * 0.12 - kk.y * dh
      dx = Math.min(ax, Math.max(ax + aw - dw, dx)); dy = Math.min(ay, Math.max(ay + ah - dh, dy))
    }
    ctx.drawImage(fotoImg, dx, dy, dw, dh)
  }
}
