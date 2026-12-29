// Alat lukisan canvas yang dikongsi poster, kad penceramah dan jadual: pembungkus teks dan peletakan gambar penceramah.

export const muatImej = url => new Promise(resolve => {
  const img = new Image(); img.crossOrigin = "anonymous"
  img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = url
})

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

// Anggar kedudukan kepala (termasuk kopiah, serban atau tudung) daripada garis luar PNG tanpa latar.
// Pulangkan {x, y, t, bawah} dalam piksel gambar asal: pusat kepala, tinggi kepala dan hujung bawah badan (`terpotong` = puncak kepala dipotong tepi gambar); null jika tidak yakin.
function kotakKepala(img) {
  if (img._kepala !== undefined) return img._kepala
  img._kepala = null
  const N = 160, f = img.naturalWidth / N, M = Math.max(16, Math.round(img.naturalHeight / f))
  const c = document.createElement("canvas"); c.width = N; c.height = M
  const x = c.getContext("2d", { willReadFrequently: true })
  x.drawImage(img, 0, 0, N, M)
  const d = x.getImageData(0, 0, N, M).data
  const baris = Array.from({ length: M }, (_, j) => {
    let kiri = -1, kanan = -1
    for (let i = 0; i < N; i++) if (d[(j * N + i) * 4 + 3] > 60) { if (kiri < 0) kiri = i; kanan = i }
    return { kiri, lebar: kiri < 0 ? 0 : kanan - kiri + 1 }
  })
  const atas = baris.findIndex(b => b.lebar > 2), bawah = M - [...baris].reverse().findIndex(b => b.lebar > 2)
  if (atas < 0) return null
  // Lebar kepala = lebar pada kedalaman kira-kira paras mata; bahu = baris pertama yang jauh lebih lebar
  const mata = baris.findIndex((b, j) => j > atas && b.lebar > 2 && j - atas >= b.lebar * 0.7)
  if (mata < 0) return null
  const lebar = baris[mata].lebar
  const bahu = baris.findIndex((b, j) => j > mata && b.lebar > lebar * 1.35)
  const tinggi = Math.min(lebar * 1.75, Math.max(lebar * 1.3, (bahu < 0 ? bawah : bahu) - atas))
  const muka = baris.slice(atas + Math.round(lebar * 0.3), mata + 1)
  const pusat = muka.reduce((n, b) => n + b.kiri + b.lebar / 2, 0) / muka.length
  return (img._kepala = { x: pusat * f, y: (atas + tinggi / 2) * f, t: tinggi * f, bawah: bawah * f, terpotong: atas === 0 && baris[0].lebar > lebar * 0.35 })
}

/** Gambar penceramah dalam bulatan: kepala di tengah-tengah. Pemanggil sudah memotong (clip) ke bentuk bulatan. */
export function lukisKepalaDalam(ctx, img, cx, cy, r) {
  const k = adaLutsinarAtas(img) && kotakKepala(img)
  if (!k) return lukisFotoDalam(ctx, img, cx - r * 1.13, cy - r * 0.97, r * 2.26, r * 2.6)
  // Kepala 70% tinggi bulatan; dibesarkan sedikit jika badan dalam gambar terlalu pendek untuk sampai ke bawah bulatan
  const sk = Math.min((r * 1.7) / k.t, Math.max((r * 1.4) / k.t, r / (k.bawah - k.y)))
  const y = Math.max(cy, cy + r - (k.bawah - k.y) * sk)
  ctx.drawImage(img, cx - k.x * sk, y - k.y * sk, img.naturalWidth * sk, img.naturalHeight * sk)
}

/** Skala untuk kepala yang terkeluar di atas bulatan berjejari 1; 0 jika gambar tidak sesuai (ada latar, puncak kepala atau badan terpotong). */
export function skalaTimbul(img) {
  const k = img && adaLutsinarAtas(img) && kotakKepala(img)
  if (!k || k.terpotong) return 0
  const sk = Math.max(1.25 / k.t, 2.32 / (k.bawah - k.y + k.t / 2))   // badan mesti sampai ke bawah bulatan
  return sk * k.t > 1.8 ? 0 : sk
}
/** Penceramah di dalam bulatan dengan kepala terkeluar di atasnya (0.3 jejari). Bulatan sudah dilukis oleh pemanggil. */
export function lukisKepalaTimbul(ctx, img, cx, cy, r) {
  const k = kotakKepala(img), sk = skalaTimbul(img) * r
  ctx.save(); ctx.beginPath(); ctx.rect(cx - r * 0.72, cy - r * 2, r * 1.44, r * 2); ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip()
  ctx.drawImage(img, cx - k.x * sk, cy - r * 1.3 - (k.y - k.t / 2) * sk, img.naturalWidth * sk, img.naturalHeight * sk)
  ctx.restore()
}

/** Penceramah tanpa bingkai: kepala dan badan di dalam petak selebar 2.1 jejari dan setinggi 2.6 jejari yang berakhir di `bawah`; hujung bawahnya pudar. */
export function lukisTanpaBingkai(ctx, img, cx, bawah, r) {
  const k = kotakKepala(img), b = kotakLutsinar(img), tinggi = r * 2.6
  const sk = Math.min((r * 1.3) / k.t, (r * 2.1) / (b.w * img.naturalWidth)), h = Math.min(tinggi, (k.bawah - (k.y - k.t / 2)) * sk)
  const c = document.createElement("canvas"); c.width = Math.ceil(r * 2.1); c.height = Math.ceil(h)
  const x = c.getContext("2d")
  x.drawImage(img, c.width / 2 - (b.x + b.w / 2) * img.naturalWidth * sk, -(k.y - k.t / 2) * sk, img.naturalWidth * sk, img.naturalHeight * sk)
  const g = x.createLinearGradient(0, h * 0.8, 0, h); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)")
  x.globalCompositeOperation = "destination-in"; x.fillStyle = g; x.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(c, cx - c.width / 2, bawah - h)
}

// Gambar penceramah di dalam lengkung (ax, ay, aw, ah); pemanggil sudah memotong (clip) ke bentuk bingkai.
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
