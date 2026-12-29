// Hiasan poster program besar: bingkai, ukiran awan larat, corak bintang dan pelita. Dilukis di atas latar dan di bawah tulisan.
const PI = Math.PI

/** Bintang lapan bucu (khatam). */
function bintang(q, X, Y, r) {
  q.beginPath()
  for (let i = 0; i < 16; i++) { const t = i * PI / 8 - PI / 2, j = i % 2 ? r * 0.765 : r; q.lineTo(X + Math.cos(t) * j, Y + Math.sin(t) * j) }
  q.closePath()
}

/** Garis berbintang di atas tarikh; `p` = separuh lebarnya. */
export function lukisPemisah(q, X, Y, p, emas) {
  q.save(); q.fillStyle = emas
  bintang(q, X, Y, 15); q.fill()
  for (const s of [-1, 1]) {
    q.fillStyle = emas; bintang(q, X + s * 34, Y, 6); q.fill()
    const g = q.createLinearGradient(X + s * 50, 0, X + s * p, 0); g.addColorStop(0, emas); g.addColorStop(1, "rgba(255,255,255,0.25)")
    q.fillStyle = g; q.fillRect(s < 0 ? X - p : X + 50, Y - 1.5, p - 50, 3)
  }
  q.restore()
}

/** Dua garis halus dengan bucu berlekuk; `d` = jarak dari tepi. */
function bingkai(q, W, H, d, tebal, s, emas) {
  const satu = d => {
    q.beginPath(); q.moveTo(d + s, d); q.lineTo(W - d - s, d); q.arc(W - d, d, s, PI, PI / 2, true); q.lineTo(W - d, H - d - s); q.arc(W - d, H - d, s, -PI / 2, -PI, true)
    q.lineTo(d + s, H - d); q.arc(d, H - d, s, 0, -PI / 2, true); q.lineTo(d, d + s); q.arc(d, d, s, PI / 2, 0, true); q.closePath(); q.stroke()
  }
  q.save(); q.strokeStyle = emas; q.lineWidth = tebal; satu(d); q.globalAlpha = 0.6; q.lineWidth = tebal * 0.5; satu(d + tebal * 3); q.restore()
}

// ── Awan larat: sulur yang bergulung dan mengecil dari penjuru, setiap gulungan berakhir dengan bunga ──
function daun(q, p, l) {
  q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(p * 0.2, -l, p * 0.75, -l * 0.95, p, -l * 0.15); q.bezierCurveTo(p * 0.7, l * 0.1, p * 0.35, l * 0.55, 0, 0); q.fill()
}
function bunga(q, X, Y, r, n, { emas, cerah, gelap }) {
  q.save(); q.translate(X, Y); q.fillStyle = cerah
  for (let i = 0; i < n; i++) { q.rotate(PI * 2 / n); q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(-r * 0.62, -r * 0.45, -r * 0.42, -r, 0, -r * 1.02); q.bezierCurveTo(r * 0.42, -r, r * 0.62, -r * 0.45, 0, 0); q.fill() }
  q.fillStyle = gelap; q.beginPath(); q.arc(0, 0, r * 0.3, 0, PI * 2); q.fill()
  q.fillStyle = emas; q.beginPath(); q.arc(0, 0, r * 0.15, 0, PI * 2); q.fill(); q.restore()
}
const DAUN = [[0.3, 1, 0.52], [0.55, -1, 0.4], [0.76, 1, 0.5], [1.1, 1, 0.5], [1.4, 1, 0.42], [1.8, 1, 0.36]]
const KECIL = [1, 0.8, 0.62]
/** `n` gulungan dari (0,0) ke kanan. */
function sulur(q, n, R, warna) {
  let x = 0
  q.lineCap = "round"; q.strokeStyle = q.fillStyle = warna.emas
  for (let i = 0; i < n; i++) {
    const r = R * KECIL[i], s = i % 2 ? -1 : 1, cx = x + r
    const titik = t => { const a = PI + t * PI, k = t <= 1 ? r : r * (1 - (t - 1) / 1.75 * 0.66); return [cx + Math.cos(a) * k, s * Math.sin(a) * k] }
    for (const [t, sisi, z] of DAUN) {
      const [a, b] = titik(t), [c, d] = titik(t + 0.02)
      q.save(); q.translate(a, b); q.rotate(Math.atan2(d - b, c - a)); q.scale(1, s * sisi); q.rotate(-0.4); daun(q, r * z, r * z * 0.45); q.restore()
    }
    for (let k = 0; k < 60; k++) { const t = k / 60 * 2.7; q.lineWidth = r * 0.1 * (t < 1 ? 1 : 1 - (t - 1) * 0.3); q.beginPath(); q.moveTo(...titik(t)); q.lineTo(...titik(t + 0.05)); q.stroke() }
    bunga(q, cx, 0, r * 0.38, 6, warna); q.fillStyle = warna.emas
    x += 2 * r
  }
  // hujung: tiga helai daun
  for (const a of [-0.75, 0, 0.75]) { q.save(); q.translate(x - R * 0.04, 0); q.rotate(a); daun(q, R * 0.5, R * 0.2); q.restore() }
}
/** Ukiran di satu penjuru; `sx`, `sy` = arah ke dalam. `nx`, `ny` = bilangan gulungan pada setiap sisi. */
function penjuru(q, X, Y, sx, sy, R, nx, ny, warna) {
  q.save(); q.translate(X, Y); q.scale(sx, sy); q.shadowColor = "rgba(0,0,0,0.45)"; q.shadowBlur = 8
  q.save(); q.translate(R * 1.5, R * 1.15); sulur(q, nx, R, warna); q.restore()
  q.save(); q.translate(R * 1.15, R * 1.5); q.rotate(PI / 2); q.scale(1, -1); sulur(q, ny, R, warna); q.restore()
  bunga(q, R * 1.05, R * 1.05, R * 0.66, 8, warna); q.restore()
}
const panjangUkiran = (R, n) => R * 1.5 + 2 * R * KECIL.slice(0, n).reduce((a, b) => a + b, 0) + R * 0.5

/** Corak bintang bersambung. `pudar(q)` = kecerunan yang menentukan tempat corak kelihatan. */
function corak(ctx, W, H, a, emas, kuat, pudar) {
  const c = document.createElement("canvas"); c.width = W; c.height = H
  const q = c.getContext("2d"), d = a * 0.354; q.strokeStyle = emas; q.lineWidth = 2
  for (let Y = 0; Y <= H + a; Y += a) for (let X = 0; X <= W + a; X += a) {
    bintang(q, X, Y, a * 0.5); q.stroke(); bintang(q, X, Y, a * 0.27); q.stroke()
    q.beginPath(); q.moveTo(X + d, Y + d); q.lineTo(X + a - d, Y + a - d); q.moveTo(X + a - d, Y + d); q.lineTo(X + d, Y + a - d); q.stroke()
  }
  q.globalCompositeOperation = "destination-in"; q.fillStyle = pudar(q); q.fillRect(0, 0, W, H)
  ctx.save(); ctx.globalAlpha = kuat; ctx.drawImage(c, 0, 0); ctx.restore()
}
const kecerunan = (q, a, b, titik) => { const g = q.createLinearGradient(...a, ...b); for (const [k, o] of titik) g.addColorStop(k, `rgba(0,0,0,${o})`); return g }

/** Pelita bergantung dari tepi atas; `Y` = tempat talinya berakhir, tinggi pelita 120 × `s`. */
function pelita(q, X, Y, s, emas) {
  q.save(); q.translate(X, 0); q.strokeStyle = emas; q.lineWidth = 2.5; q.beginPath(); q.moveTo(0, 0); q.lineTo(0, Y); q.stroke(); q.translate(0, Y); q.scale(s, s)
  const g = q.createRadialGradient(0, 62, 4, 0, 62, 120); g.addColorStop(0, "rgba(255,214,130,0.55)"); g.addColorStop(1, "rgba(255,214,130,0)"); q.fillStyle = g; q.fillRect(-120, -60, 240, 240)
  q.fillStyle = emas; q.beginPath(); q.arc(0, 0, 6, 0, PI * 2); q.fill()
  q.beginPath(); q.moveTo(0, 4); q.quadraticCurveTo(6, 24, 26, 32); q.lineTo(-26, 32); q.quadraticCurveTo(-6, 24, 0, 4); q.fill()
  const badan = () => { q.beginPath(); q.moveTo(-24, 34); q.lineTo(24, 34); q.lineTo(36, 62); q.lineTo(20, 96); q.lineTo(-20, 96); q.lineTo(-36, 62); q.closePath() }
  badan(); q.fillStyle = "#ffe2a0"; q.fill()
  q.save(); badan(); q.clip(); q.strokeStyle = "#9a6424"; q.lineWidth = 3; bintang(q, 0, 64, 24); q.stroke(); q.beginPath(); for (const x of [-24, 24]) { q.moveTo(x, 30); q.lineTo(x * 0.6, 100) } q.stroke(); q.restore()
  badan(); q.strokeStyle = emas; q.lineWidth = 4; q.stroke()
  q.fillStyle = emas; q.fillRect(-22, 95, 44, 7); q.beginPath(); q.moveTo(-10, 102); q.lineTo(10, 102); q.lineTo(0, 120); q.fill(); q.restore()
}

/** Gelapkan penjuru kanan atas dengan lembut supaya hiasan emas kelihatan pada langit yang cerah. */
function teduh(q, W, l, t, gelap) {
  q.save(); q.translate(W, 0); q.scale(l, t)
  const g = q.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [k, o] of [[0, 0.85], [0.45, 0.66], [0.75, 0.24], [1, 0]]) g.addColorStop(k, `rgba(${gelap},${o})`)
  q.fillStyle = g; q.fillRect(-1, 0, 1, 1); q.restore()
}

/** Lukis hiasan `id`. Pada telefon: `bawahKepala` dan `atas` = sempadan tulisan atas dan bawah, `batas(l)` = tepi atas baris pertama yang lebih lebar daripada `l`. */
export function lukisHiasan(ctx, id, { W, H, tv, emas, gelap, bawahKepala, atas, batas, kuat = 0.42 }) {
  const warna = { emas, cerah: "#fff0cc", gelap: `rgb(${gelap})` }
  if (id === "bingkai") return tv ? bingkai(ctx, W, H, 18, 4, 34, emas) : bingkai(ctx, W, H, 12, 3, 24, emas)
  if (id === "ukiran") {
    if (tv) { teduh(ctx, W, 760, 640, gelap); return penjuru(ctx, W - 28, 28, -1, 1, 54, 3, 3, warna) }
    const R = 38, had = batas(W - 210) - 14, n = [2, 1].find(n => 14 + panjangUkiran(R, n) <= had) || 0
    for (const s of [1, -1]) penjuru(ctx, s > 0 ? 14 : W - 14, 14, s, 1, R, 2, n, warna)
    return
  }
  corak(ctx, W, H, tv ? 150 : 135, emas, kuat, q => tv ? kecerunan(q, [0, 0], [1050, 0], [[0, 1], [0.5, 0.45], [1, 0]])
    : kecerunan(q, [0, 0], [0, H], [[0, 1], [Math.min(0.45, bawahKepala / H), 0], [Math.min(0.9, atas / H), 0], [1, 0.8]]))
  if (id !== "pelita") return
  if (tv) { teduh(ctx, W, 680, 620, gelap); pelita(ctx, W - 120, 190, 1.35, emas); return pelita(ctx, W - 255, 90, 1, emas) }
  const hujung = Math.min(190, batas(W - 270) - 6), s = Math.min(0.9, Math.max(0.6, (hujung - 40) / 120))
  for (const X of [88, W - 88]) pelita(ctx, X, hujung - 120 * s, s, emas)
}

/** Contoh kecil untuk butang pilihan. */
export function contohHiasan(kanvas, id) {
  const q = kanvas.getContext("2d"), l = kanvas.width, k = l / 215
  q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = "#10264a"; q.fillRect(0, 0, l, l); q.setTransform(k, 0, 0, k, id === "pelita" ? 19.5 * k : 0, 0)
  if (id !== "tiada") lukisHiasan(q, id, { W: 1080, H: 1440, emas: "#f5d9a4", gelap: "16,38,74", bawahKepala: 600, atas: 1000, batas: () => 190, kuat: 0.8 })
}
