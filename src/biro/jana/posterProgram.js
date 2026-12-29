// Poster program besar yang dijana: latar gambar (gambarPoster.js) atau foto masjid sendiri, dalam bentuk telefon (1080×1440) dan TV (1920×1080).
// Tulisan penting ≥ 38px pada telefon. Pada TV, tulisan dan gambar penceramah dijauhkan daripada tepi kerana sesetengah TV memotong tepi gambar.
import { BLN, FON, muatTeks, penulis, lukisLogo, pastikanFon } from "./kertas.js"
import { lukisKepalaDalam, lukisKepalaTimbul, lukisTanpaBingkai, muatImej, muatkanBaris, skalaTimbul } from "./foto.js"
import { LATAR, failLatar } from "../gambarPoster.js"
import { getNamaProgram } from "../program.js"
import { tetamuSlot } from "../programBesar.js"
import { cariPenceramahDalam } from "../slot.js"
import { hariDari } from "../tarikh.js"
import { SKALA, hiasanAwal } from "../drafPoster.js"
import { lukisHiasan, lukisPemisah } from "./hiasan.js"

const TELEFON = { W: 1080, H: 1440 }, TV = { W: 1920, H: 1080 }
const PUTIH = "#ffffff"
const JENIS = /^(Ceramah Perdana|Ceramah|Forum Perdana|Forum|Kuliah Perdana|Majlis(?! Ilmu)|Sambutan|Program|Tazkirah)\s+(?=\S)/i

/** Maklumat yang dipaparkan pada poster. `masa` = teks masa yang sudah dipilih, `senarai` = senarai penceramah tetap (untuk gambarnya). */
export function maklumatPoster(slot, { iso, masa, masjid, senarai }) {
  const nama = getNamaProgram(slot), jenis = nama.match(JENIS)?.[1] || ""
  const diganti = slot.status === "Ganti" && slot.ganti
  const [thn, bln, hari] = (iso || "").split("-").map(Number)
  const malam = ["Maghrib", "Isyak"].includes(slot.waktu)
  return {
    nama, jenis, hiasan: hiasanAwal(nama), tajuk: nama.slice(jenis.length).trim(), topik: slot.pengisian === nama ? "" : (slot.pengisian || "").trim(),
    tarikh: iso ? `${hariDari(iso)}${malam ? " malam" : ""}, ${hari} ${BLN[bln - 1]} ${thn}` : "",
    masa: masa || slot.waktu || "", masjid: masjid || "Masjid Parit Setongkat", siang: !malam && slot.waktu !== "Subuh",
    jemputan: /muslimat/i.test(nama) ? "Muslimat dijemput hadir" : "Muslimin dan Muslimat dijemput hadir",
    tetamu: (diganti ? [{ nama: slot.ganti }] : tetamuSlot(slot)).filter(t => t.nama?.trim())
      .map(t => ({ nama: t.nama.trim(), url: t.gambar || cariPenceramahDalam(senarai, t.nama)?.gambar_url || "" })),
  }
}

let _marcellus
function pastikanMarcellus() {
  _marcellus ||= (async () => {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Marcellus&display=swap"
    await new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 8000); document.head.appendChild(l) })
    if (!(await document.fonts.load("40px Marcellus").catch(() => [])).length) _marcellus = null
  })()
  return _marcellus
}

const kecerunan = (ctx, a, b, titik, warna) => { const g = ctx.createLinearGradient(...a, ...b); for (const [k, o] of titik) g.addColorStop(k, `rgba(${warna},${o})`); return g }

// ── Tulisan ── setiap bahagian diukur dahulu ({ tinggi, lukis(y) }), kemudian dilukis pada tempatnya

/** Jenis, nama program (satu baris besar, atau dua baris) dan tajuk. `y` = tepi atas. */
function susunKepala(ctx, m, { lebar, x, jajar, emas, z, maks }) {
  const tulis = penulis(ctx), fon = s => `${s}px Marcellus`
  const satu = muatkanBaris(ctx, m.tajuk, fon, lebar, maks, Math.max(96, Math.round(maks * 0.7)))
  let t = satu
  for (let s = Math.round(maks * 0.78); t.baris.length > 1 && s >= maks * 0.4; s -= 2) { t = muatkanBaris(ctx, m.tajuk, fon, lebar, s, s); if (t.baris.length <= 2) break }
  const p = m.topik && muatTeks(ctx, m.topik, 600, lebar, Math.round((jajar === "center" ? 42 : 50) * z), Math.round((jajar === "center" ? 38 : 42) * z))
  const j = m.jenis ? (jajar === "center" ? 46 : 58) * z : 0, barisT = t.saiz * 1.02, barisP = p ? p.saiz * 1.24 : 0
  ctx.font = fon(t.saiz)
  const lebarBaris = t.baris.map(b => ctx.measureText(b).width)
  return {
    /** Jarak dari tepi atas ke baris tajuk pertama yang lebih lebar daripada `l`; bahagian bawah tajuk jika tiada. */
    batas(l) { const i = lebarBaris.findIndex(w => w > l); return j * 0.95 + t.saiz * 0.28 + (i < 0 ? t.baris.length : i) * barisT },
    tinggi: j * 0.95 + t.saiz * 0.2 + t.baris.length * barisT + (p ? p.saiz * 0.75 + p.baris.length * barisP : 0),
    lukis(y) {
      if (j) { tulis(m.jenis, x, y + j * 0.8, 700, j, emas, jajar); y += j * 0.95 }
      ctx.font = fon(t.saiz); ctx.fillStyle = PUTIH; ctx.textAlign = jajar
      y += t.saiz * 0.2
      for (const b of t.baris) { ctx.fillText(b, x, y + t.saiz * 0.78); y += barisT }
      if (p) { y += p.saiz * 0.75; for (const b of p.baris) { tulis(b, x, y + p.saiz * 0.8, 600, p.saiz, PUTIH, jajar); y += barisP } }
    },
  }
}

function lukisOrang(ctx, foto, cx, cy, r, { emas, isi }, gaya) {
  if (gaya === "bebas" && skalaTimbul(foto)) return lukisTanpaBingkai(ctx, foto, cx, cy + r * 1.07, r)
  const bulat = j => { ctx.beginPath(); ctx.arc(cx, cy, j, 0, Math.PI * 2) }, tepi = Math.max(4, r * 0.045)
  ctx.save(); bulat(r + tepi); ctx.fillStyle = emas; ctx.fill()
  bulat(r); ctx.fillStyle = `rgb(${isi})`; ctx.fill()
  if (gaya !== "bulat" && skalaTimbul(foto)) { lukisKepalaTimbul(ctx, foto, cx, cy, r); return ctx.restore() }
  ctx.clip()
  if (foto) lukisKepalaDalam(ctx, foto, cx, cy, r)
  else {
    ctx.fillStyle = "rgba(255,255,255,0.55)"
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.22, r * 0.36, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.05, r * 0.7, r * 0.72, 0, Math.PI, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

/** Penceramah: seorang dengan bulatan besar (kepalanya terkeluar sedikit jika gambarnya tanpa latar), atau senarai bagi forum. Bulatan tidak dilukis jika tiada seorang pun yang bergambar. */
function susunPenceramah(ctx, tetamu, palet, { x, lebar, saiz, r: jejari, label, z, gaya: pilihan, skala = 1 }) {
  const n = tetamu.length
  if (!n) return { tinggi: 0, lukis() {} }
  const tulis = penulis(ctx), bergambar = pilihan !== "tiada" && n <= 4 && tetamu.some(t => t.foto)
  // Lalai: kepala terkeluar untuk seorang, bulatan untuk ramai. Gambar yang tidak sesuai sentiasa dalam bulatan.
  const gaya = (pilihan === "bebas" && palet.suci ? "timbul" : pilihan) || (n === 1 ? "timbul" : "bulat"), keluar = gaya !== "bulat" && tetamu.some(t => skalaTimbul(t.foto))
  const r = bergambar ? jejari[Math.min(n, 4) - 1] * z * skala : 0, naik = !r || !keluar ? 0 : r * (gaya === "bebas" ? 0.46 : 0.3), X = r ? x + r * 2.07 + 38 * z : x
  const [mula, min] = saiz[n > 1 ? 1 : 0].map(s => Math.round(s * z)), sl = saiz[2]
  const muat = had => tetamu.map(t => muatTeks(ctx, t.nama, 800, lebar - (X - x), had, min))
  const baris = muat(Math.min(...muat(mula).map(b => b.saiz)))   // semua nama sama besar
  const adaLabel = label || !bergambar, lb = adaLabel ? Math.round(sl * z) : 0, sebaris = n === 1   // seorang: label di sebelah bulatan juga
  const teks = b => b.baris.length * b.saiz * 1.2, sela = (r ? 18 : 12) * z
  const tinggi = baris.map(b => Math.max(r * 2.14 + (sebaris ? 0 : naik), teks(b) + (sebaris && lb ? lb * 1.35 : 0)))
  return {
    tinggi: (sebaris ? naik : 0) + tinggi.reduce((a, b) => a + b, 0) + sela * (n - 1) + (sebaris ? 0 : lb * 1.6),
    lukis(y) {
      if (sebaris) y += naik
      if (lb && !sebaris) { tulis("Penceramah", x, y + lb * 0.8, 600, lb, palet.emas); y += lb * 1.6 }
      baris.forEach((b, i) => {
        if (r) lukisOrang(ctx, tetamu[i].foto, x + r * 1.07, y + tinggi[i] / 2 + (sebaris ? 0 : naik / 2), r, palet, gaya)
        let ty = y + (tinggi[i] - teks(b) - (sebaris && lb ? lb * 1.35 : 0)) / 2
        if (sebaris && lb) { tulis("Penceramah", X, ty + lb * 0.8, 600, lb, palet.emas); ty += lb * 1.35 }
        for (const s of b.baris) { tulis(s, X, ty + b.saiz * 0.9, 800, b.saiz, PUTIH); ty += b.saiz * 1.2 }
        y += tinggi[i] + sela
      })
    },
  }
}

function tulisanTelefon(ctx, m, palet, logo) {
  const { W, H } = TELEFON, tulis = penulis(ctx), had = W - 120
  const kepala = susunKepala(ctx, m, { lebar: W - 140, x: W / 2, jajar: "center", emas: palet.emas, z: 1, maks: 156 })
  ctx.font = `800 44px ${FON}`
  const sebaris = ctx.measureText(m.tarikh).width + ctx.measureText(m.masa).width + 50 <= had
  const masa = sebaris ? null : muatTeks(ctx, m.masa, 800, had, 44, 38), tarikh = muatTeks(ctx, m.tarikh, 800, had, 44, 38)
  const tambah = m.tambahan && muatTeks(ctx, m.tambahan, 600, had, 40, 36), tinggiTambah = tambah ? tambah.baris.length * 50 + 4 : 0
  const yT = 1314 - tinggiTambah - (masa ? masa.baris.length * 58 : 0), garis = yT - 68
  const susun = skala => susunPenceramah(ctx, m.tetamu, palet, { x: 60, lebar: had, saiz: [[54, 48], [46, 38], 36], r: [116, 64, 58, 52], label: true, z: 1, gaya: m.gaya, skala })
  const cariAtas = o => (o.tinggi ? garis - 30 - o.tinggi : garis - 20)
  let skala = SKALA[m.saiz] || 1, orang = susun(skala)
  while (cariAtas(orang) < 110 + kepala.tinggi && skala > 0.8) orang = susun(skala -= 0.07)   // gambar besar dikecilkan jika tajuk panjang
  const atas = cariAtas(orang)
  // tanpa jenis program, tajuk lebar diturunkan supaya tidak menyentuh hiasan di penjuru
  const mula = !m.jenis && ["pelita", "ukiran"].includes(m.hiasan) && kepala.batas(W - 270) < 60 && atas >= 180 + kepala.tinggi ? 150 : 80
  return {
    bawahKepala: mula + kepala.tinggi, atas, batas: l => mula + kepala.batas(l),
    lukis() {
      kepala.lukis(mula); orang.lukis(atas)
      if (m.hiasan === "tiada") { ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(60, garis, had, 2) }
      else lukisPemisah(ctx, W / 2, garis, had / 2, palet.emas)
      tulis(tarikh.baris.join(" "), 60, yT, 800, tarikh.saiz, PUTIH)
      if (masa) masa.baris.forEach((b, i) => tulis(b, 60, yT + 58 * (i + 1), 800, masa.saiz, palet.emas))
      else tulis(m.masa, W - 60, yT, 800, 44, palet.emas, "right")
      if (tambah) tambah.baris.forEach((b, i) => tulis(b, 60, 1314 - tinggiTambah + 54 + i * 50, 600, tambah.saiz, PUTIH))
      lukisLogo(ctx, logo, 60, H - 50, 27); tulis(m.masjid, 128, H - 40, 700, 28, PUTIH)
      const ruang = W - 60 - 128 - ctx.measureText(m.masjid).width - 28
      if (m.jemputan) tulis(m.jemputan, W - 60, H - 40, 700, muatkanBaris(ctx, m.jemputan, s => `700 ${s}px ${FON}`, ruang, 28, 20).saiz, PUTIH, "right")
    },
  }
}

function tulisanTv(ctx, m, palet, logo) {
  const x = 84, lebar = 880, atasTeks = 84, tulis = penulis(ctx)
  const susun = (z, skala) => {
    const kepala = susunKepala(ctx, m, { lebar, x, jajar: "left", emas: palet.emas, z, maks: Math.round(166 * z) })
    const orang = susunPenceramah(ctx, m.tetamu, palet, { x, lebar, saiz: [[62, 56], [54, 42], 42], r: [112, 82, 62, 48], z: Math.max(z, 0.88), gaya: m.gaya, skala })   // nama kekal besar walaupun tajuk mengecil
    const kaki = [[m.tarikh, palet.emas, 800, 60], [m.masa, PUTIH, 800, 60], [m.tambahan, PUTIH, 600, 48]].filter(([t]) => t).map(([t, warna, berat, s]) => ({ warna, berat, ...muatTeks(ctx, t, berat, lebar, Math.max(36, Math.round(s * z)), Math.max(34, Math.round(Math.min(s, 46) * z))) }))
    const tinggiKaki = kaki.reduce((n, b) => n + b.baris.length * b.saiz * 1.36, 0)
    return { kepala, orang, kaki, tinggiKaki, jumlah: kepala.tinggi + orang.tinggi + tinggiKaki + (orang.tinggi ? 92 : 46) * z }
  }
  const bawah = 946   // tepi atas nama masjid
  let z = 1, skala = SKALA[m.saiz] || 1, s = susun(z, skala)
  const had = m.tetamu.length === 1 ? 0.8 : 1   // seorang dengan gambar besar: tajuk dikecilkan sedikit dahulu, kemudian gambarnya
  while (s.jumlah > bawah - atasTeks && (skala > 1 || z > 0.6)) s = skala > 1 && z <= had ? susun(z, skala = Math.max(1, skala - 0.07)) : susun(z -= 0.04, skala)
  return {
    lukis() {
      s.kepala.lukis(atasTeks)
      let y = bawah - s.tinggiKaki
      s.orang.lukis((atasTeks + s.kepala.tinggi + y - s.orang.tinggi) / 2)
      for (const b of s.kaki) for (const t of b.baris) { tulis(t, x, y + b.saiz * 0.95, b.berat, b.saiz, b.warna); y += b.saiz * 1.36 }
      lukisLogo(ctx, logo, x, 1000, 36); tulis(m.masjid, x + 90, 1015, 700, 44, PUTIH)
    },
  }
}

// ── Latar ──

/** Gambar penuh, digelapkan di tempat tulisan sahaja. */
function latarGambar(ctx, foto, l, tv, teks) {
  const { W, H } = tv ? TV : TELEFON, { width: fw, height: fh } = foto, fy = l.fy ?? 0.5
  const gelap = tv ? (l.balik && l.atas) || l.gelap : l.gelap
  ctx.fillStyle = `rgb(${gelap})`; ctx.fillRect(0, 0, W, H)
  if (tv) {
    // tumpuan gambar dianjak ke kanan supaya tidak di bawah tulisan
    const s = Math.max(H / fh, 1500 / fw), w = fw * s, h = fh * s, fx = l.balik ? 1 - l.fx : l.fx
    const X = Math.min(l.tvX ?? W - 1500, Math.max(W - w, 1350 - fx * w))
    ctx.save(); ctx.translate(X, (H - h) * (l.tvY ?? (l.fy === undefined ? 0.6 : fy)))
    if (l.balik) { ctx.translate(w, 0); ctx.scale(-1, 1) }
    ctx.drawImage(foto, 0, 0, w, h); ctx.restore()
    ctx.fillStyle = kecerunan(ctx, [Math.max(0, X), 0], [Math.max(1240, X + 330), 0], [[0, 1], [0.35, 0.93], [0.6, 0.66], [0.8, 0.3], [0.92, 0.08], [1, 0]], gelap)
    return ctx.fillRect(0, 0, 1600, H)
  }
  const s = Math.max(W / fw, H / fh), w = fw * s, h = fh * s, X = Math.min(0, Math.max(W - w, W / 2 - l.fx * w))
  let Y = (H - h) * fy - (l.naik || 0), tutup = teks.atas + 90
  if (l.jaga) {
    // muat antara tajuk dengan penceramah; jika tulisan terlalu panjang, bahagian yang dijaga ditutup sepenuhnya di tempat bertindih
    const [a, b] = l.jaga.map(n => n * h)
    Y = Math.max(Math.min(Y, teks.atas - 16 - b), teks.bawahKepala + 8 - a)
    if (Y + b > teks.atas) tutup = teks.atas - 24
  }
  const naik = (H - h) * fy - Y, hujung = Math.min(tutup, Y + h)
  if (Y > 0) ctx.drawImage(foto, 0, 0, fw, 4, X, 0, w, Y + 1)   // langit disambung ke atas
  ctx.drawImage(foto, X, Y, w, h)
  const mula = tutup < teks.atas ? hujung - 130 : Math.min(teks.atas - 240, hujung - 200)
  ctx.fillStyle = kecerunan(ctx, [0, mula], [0, hujung], [[0, 0], [0.2, 0.14], [0.6, 0.8], [1, naik || l.jaga ? 1 : 0.95]], gelap); ctx.fillRect(0, mula, W, H)
  const had = Math.max(640, teks.bawahKepala * 1.6)
  ctx.fillStyle = kecerunan(ctx, [0, 0], [0, had], [[0, 0.88], [0.55, 0.62], [0.82, 0.2], [1, 0]], l.atas || gelap); ctx.fillRect(0, 0, W, had)
}

const MASJID = {
  malam: { gelap: "8,22,49", isi: "53,89,124", emas: "#f5d9a4", langit: [[0, "#081631"], [0.35, "#173a63"], [0.62, "#4d6a86"], [0.82, "#c99a76"], [1, "#eebd84"]], cahaya: "rgba(255,205,140,0.45)" },
  siang: { gelap: "9,48,84", isi: "78,140,184", emas: "#ffe3a3", langit: [[0, "#0a3f70"], [0.34, "#1c6aa6"], [0.62, "#5ba9d8"], [0.85, "#b5def2"], [1, "#e6f5fb"]], cahaya: "rgba(255,255,255,0.4)" },
}

/** Foto Masjid Parit Setongkat di bawah langit senja (malam dan Subuh) atau langit cerah (siang), atau di bawah gambar langit `langit`. */
function latarMasjid(ctx, foto, l, tv, teks, siang, langit) {
  const { W, H } = tv ? TV : TELEFON
  let benih = 11
  const rawak = () => (benih = (benih * 16807) % 2147483647) / 2147483647
  if (langit) {
    const [x, y, s] = l.langit[tv ? "tv" : "telefon"]
    ctx.fillStyle = `rgb(${l.gelap})`; ctx.fillRect(0, 0, W, H); ctx.drawImage(langit, x, y, langit.width * s, langit.height * s)
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, tv ? H : 1000)
    for (const [k, w] of l.langit) g.addColorStop(k, w)
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  }
  if (langit) { /* bintang dan bulan sudah ada dalam gambar */ }
  else if (!siang) for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(255,248,225,${0.2 + rawak() * 0.6})`; ctx.beginPath(); ctx.arc(rawak() * W, rawak() * 400, 0.8 + rawak() * 1.8, 0, Math.PI * 2); ctx.fill() }
  else for (let i = 0; i < 16; i++) {   // awan nipis
    const w = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); w.addColorStop(0, "rgba(255,255,255,0.34)"); w.addColorStop(1, "rgba(255,255,255,0)")
    ctx.save(); ctx.translate(rawak() * W, (tv ? 120 : 420) + rawak() * 380); ctx.scale(260 + rawak() * 160, 20 + rawak() * 26); ctx.fillStyle = w; ctx.fillRect(-1, -1, 2, 2); ctx.restore()
  }
  const s = tv ? 1.13 : 1.27, w = foto.width * s, h = foto.height * s
  const y = tv ? H - h + 6 : Math.max(teks.bawahKepala - 40, 398 - Math.max(0, 1030 - teks.atas))
  ctx.save(); ctx.shadowColor = l.cahaya; ctx.shadowBlur = 40; ctx.drawImage(foto, tv ? W - w + 8 : -36, y, w, h); ctx.restore()
  if (tv) {
    ctx.fillStyle = kecerunan(ctx, [560, 0], [1080, 0], [[0, 1], [langit ? 0.6 : 0, langit ? 0.75 : 1], [1, 0]], l.gelap); ctx.fillRect(0, 0, 1080, H)
  } else {
    if (langit) { ctx.fillStyle = kecerunan(ctx, [0, 0], [0, teks.bawahKepala + 60], [[0, 0.72], [0.6, 0.6], [1, 0]], l.gelap); ctx.fillRect(0, 0, W, teks.bawahKepala + 60) }
    // masjid masih kelihatan samar di belakang senarai penceramah yang panjang
    const hujung = y + h - 2, mula = Math.min(teks.atas - 200, hujung - 230), gelapDi = Math.min(0.9, (teks.atas + 20 - mula) / (hujung - mula))
    ctx.fillStyle = kecerunan(ctx, [0, mula], [0, hujung], [[0, 0], [gelapDi, 0.86], [1, 1]], l.gelap); ctx.fillRect(0, mula, W, H)
  }
}

/** Lukis poster program dengan latar `id`; mengembalikan data URL JPEG. */
export async function lukisPosterProgram(m, id, tv) {
  const langit = !!LATAR[id].langit, masjid = langit || id === "masjid", siang = id === "masjid" && m.siang
  const [foto, fotoLangit, logo, ...orang] = await Promise.all([
    muatImej(siang ? "/poster/masjid-siang.webp" : failLatar(langit ? "masjid" : tv && LATAR[id].failTv ? `${id}-tv` : id)), langit ? muatImej(failLatar(id)) : null, muatImej("/logo-masjid.jpg"),
    ...m.tetamu.map(t => (t.url ? muatImej(t.url) : null)), pastikanFon(), pastikanMarcellus(),
  ])
  if (!foto || (langit && !fotoLangit)) throw new Error("Gambar poster tidak dapat dibuka. Semak sambungan internet, kemudian cuba lagi.")
  const isi = { ...m, tetamu: m.tetamu.map((t, i) => ({ ...t, foto: orang[i] })) }
  const l = id === "masjid" ? MASJID[siang ? "siang" : "malam"] : { cahaya: MASJID.malam.cahaya, ...LATAR[id] }
  const canvas = document.createElement("canvas"), { W, H } = tv ? TV : TELEFON
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext("2d"), teks = (tv ? tulisanTv : tulisanTelefon)(ctx, isi, l, logo)
  if (masjid) latarMasjid(ctx, foto, l, tv, teks, siang, fotoLangit)
  else latarGambar(ctx, foto, l, tv, teks)
  if (m.hiasan !== "tiada") lukisHiasan(ctx, m.hiasan, { ...teks, W, H, tv, emas: l.emas, gelap: l.gelap })
  teks.lukis()
  return canvas.toDataURL("image/jpeg", 0.92)
}

/** Gambar yang boleh dipaparkan pada poster: ada gambar (paling ramai empat penceramah), dan ada yang tanpa latar. */
export async function semakGambar(m) {
  const foto = m.tetamu.length > 4 ? [] : (await Promise.all(m.tetamu.map(t => (t.url ? muatImej(t.url) : null)))).filter(Boolean)
  return { ada: foto.length > 0, tanpaLatar: foto.some(f => skalaTimbul(f)) }
}
