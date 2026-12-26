// Jadual A2 untuk papan kenyataan: satu helaian melintang berbentuk kalendar bagi sebulan, gaya sama dengan poster.
// Saiz tulisan dicari supaya semua kuliah muat; petak yang lapang dibesarkan sendiri.
import { importSelamat } from "../../importSelamat.js"
import { WAKTU_SORT } from "../konstanta.js"
import { getNamaProgram } from "../program.js"
import { cariPenceramahDalam, namaSebenar } from "../slot.js"
import { tarikhKeISO } from "../tarikh.js"
import { muatImej } from "./foto.js"
import {
  FON, KELABU, KERTAS, TINTA, berbayang, campur, lukisAwan, lukisBintang, lukisBulan, lukisBulatSlot, lukisLogo, lukisMatahari, muatTeks, pastikanFon, pecahPengisian, penulis,
} from "./kertas.js"
import { ronaPoster } from "./ronaPoster.js"

const W = 2245, H = 1587, SKALA = 1.75   // A2 melintang pada 96dpi; kanvas ~11 juta piksel (had iPhone ~16 juta)
const TEPI = 36, SELA = 8, SELA_SLOT = 5, PANEL_Y = 240, HARI_Y = PANEL_Y + 22, HARI_T = 44, KAKI = 78
const GRID_Y = HARI_Y + HARI_T + SELA, GRID_T = H - KAKI - 18 - GRID_Y
const BIRU = "#0874ad", GELAP = "#0b4a6f", MERAH = "#b3261e", PUDAR = "#5b6573"
const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"]
const JARAK = 1.22   // jarak baris berbanding saiz fon

/** Minggu Ahad–Sabtu bagi sebulan. Baki hari pada minggu keenam naik ke petak kosong minggu pertama, jadi paling banyak lima baris. */
export function mingguKalendar(bulan) {
  const [thn, bln] = bulan.split("-").map(Number)
  const petak = [...Array(new Date(thn, bln - 1, 1).getDay()).fill(null), ...Array.from({ length: new Date(thn, bln, 0).getDate() }, (_, i) => i + 1)]
  while (petak.length % 7) petak.push(null)
  petak.splice(35).forEach((d, i) => { if (d) petak[i] = d })
  return Array.from({ length: petak.length / 7 }, (_, i) => petak.slice(i * 7, i * 7 + 7))
}

/** Bungkus teks; had lebar setiap baris = `had(indeks)`. Baris diseimbangkan supaya tiada perkataan tertinggal seorang diri. */
export function bungkus(ctx, teks, berat, saiz, had) {
  ctx.font = `${berat} ${saiz}px ${FON}`
  const lebar = t => ctx.measureText(t).width, kata = teks.split(/\s+/)
  const cuba = k => {
    const baris = []
    let b = ""
    for (const x of kata) {
      const t = b ? `${b} ${x}` : x
      if (b && lebar(t) > had(baris.length) * k) { baris.push(b); b = x } else b = t
    }
    return [...baris, b]
  }
  let baris = cuba(1)
  // Dua baris: utamakan pecahan semula jadi ("… / bin …" atau "Topik – / Kitab …")
  if (baris.length === 2) {
    const i = kata.findIndex((x, n) => n && (/^(bin|binti)$/i.test(x) || kata[n - 1] === "–")), dua = [kata.slice(0, i).join(" "), kata.slice(i).join(" ")]
    if (i > 0 && dua.every((b, n) => lebar(b) <= had(n))) return dua
  }
  if (baris.length > 1) for (let k = 0.96; k > 0.5; k -= 0.04) {
    const c = cuba(k)
    if (c.length !== baris.length || c.some((b, i) => lebar(b) > had(i))) break
    baris = c
  }
  return baris
}

const ditangguh = s => s.ditangguhJadual || s.status === "Tangguh"
/** Masa yang sudah jelas daripada nama program ("Kuliah Subuh" → selepas solat Subuh) hanya dinyatakan sekali di kaki. */
const masaJelas = (s, masa) => masa.trim().toLowerCase() === `selepas solat ${s.waktu}`.toLowerCase() && getNamaProgram(s) === `Kuliah ${s.waktu}`

/** Susun teks satu kuliah pada skala `f`. `elak` = ruang di kanan baris teratas untuk nombor tarikh. */
function susunSlot(ctx, x, lebar, f, elak) {
  const { slot, rona, program, nama, isi, masa } = x
  const foto = nama ? 62 * f : 0, teksX = 22 * f + (foto ? foto + 12 * f : 0), had = lebar - teksX - 10 * f
  const teks = [], bilangan = {}
  let tinggiTeks = 0, melimpah = false // satu perkataan lebih lebar daripada petak, atau terkena nombor tarikh
  const tambah = (t, berat, saiz, warna, jenis) => {
    if (!t) return
    const z = saiz * f, mula = tinggiTeks
    const hadBaris = i => had - (mula + i * z * JARAK < 38 ? elak : 0)
    const baris = bungkus(ctx, t, berat, z, hadBaris)
    ctx.font = `${berat} ${z}px ${FON}`
    if (baris.some((b, i) => ctx.measureText(b).width > hadBaris(i) + 1)) melimpah = true
    baris.forEach(b => teks.push({ b, berat, z, warna: ditangguh(slot) && jenis !== "sebab" ? PUDAR : warna }))
    bilangan[jenis] = baris.length
    tinggiTeks += baris.length * z * JARAK
  }
  if (nama) { tambah(program, 700, 19, rona.utama, "program"); tambah(nama, 800, 25, TINTA, "nama") }
  else tambah(program, 800, 24, TINTA, "nama")
  if (ditangguh(slot)) { // cop menggantikan pengisian dan masa, supaya nama tidak tertutup
    teks.push({ cop: 20 * f, z: 48 * f / JARAK })
    tinggiTeks += 48 * f
  } else {
    tambah(isi, 600, 18, rona.gelap, "isi")
    tambah(masa, 600, 18, KELABU, "masa")
  }
  tambah(slot.notaProgram, 600, 18, KELABU, "nota")
  if (slot.ditangguhJadual && slot.ganti !== "Tiada Pengganti") tambah(slot.ganti, 600, 18, MERAH, "sebab")
  return { ...x, teks, tinggiTeks, foto, teksX, f, melimpah, banyakBaris: bilangan.nama > 3 || bilangan.program > 1, tinggi: Math.max(tinggiTeks, foto) + 16 * f }
}
const jumlahTinggi = senarai => senarai.reduce((n, s) => n + s.tinggi + SELA_SLOT, -SELA_SLOT)

/** Kepala: langit siang di kiri beransur malam di kanan, dengan foto masjid pada kedua-dua waktu. */
function lukisKepalaA2(ctx, siang, malam, bulanLabel) {
  const tulis = penulis(ctx), T = PANEL_Y + 60
  const menegak = (c, henti) => { const g = c.createLinearGradient(0, 0, 0, PANEL_Y + 40); henti.forEach(([p, w]) => g.addColorStop(p, w)); return g }
  ctx.fillStyle = menegak(ctx, [[0, "#0768a0"], [0.45, "#0f86c4"], [0.75, "#4db5e6"], [1, "#a3dcf7"]]); ctx.fillRect(0, 0, W, T)
  const lapis = document.createElement("canvas"); lapis.width = W; lapis.height = T
  const q = lapis.getContext("2d")
  q.fillStyle = menegak(q, [[0, "#0d1740"], [0.6, "#1f357f"], [1, "#4a549f"]]); q.fillRect(0, 0, W, T)
  const pudar = q.createLinearGradient(W * 0.3, 0, W * 0.72, 0); pudar.addColorStop(0, "rgba(0,0,0,0)"); pudar.addColorStop(1, "#000")
  q.globalCompositeOperation = "destination-in"; q.fillStyle = pudar; q.fillRect(0, 0, W, T)
  ctx.drawImage(lapis, 0, 0)

  for (const [x, y, w] of [[690, 190, "#d4ecf8"], [30, 90, "#bfe0f2"], [1560, 200, "#7f8cc4"], [2215, 80, "#5a68a8"]]) lukisAwan(ctx, x, y, 0.62, w)
  ctx.save(); ctx.translate(672, 76); ctx.scale(0.72, 0.72); lukisMatahari(ctx, 0, 0); ctx.restore()
  ctx.save(); ctx.translate(1572, 76); ctx.scale(0.86, 0.86); lukisBulan(ctx, 0, 0); ctx.restore()
  for (const [x, y, r] of [[1490, 60, 9], [1660, 120, 7], [1960, 36, 6]]) lukisBintang(ctx, x, y, r)

  // Foto siang diterbalikkan: tepi bumbung yang terpotong dalam foto jatuh di tepi helaian pada kedua-dua sisi
  const z = 0.66
  for (const [img, kiri] of [[siang, true], [malam, false]]) if (img) berbayang(ctx, () => {
    ctx.save(); ctx.translate(kiri ? img.width * z : W - img.width * z, -10); ctx.scale(kiri ? -z : z, z); ctx.drawImage(img, 0, 0); ctx.restore()
  }, 18, 0.42)
  tulis("Jadual Kuliah", W / 2, 110, 800, 100, "#fff", "center")

  const panel = (warna, y, r) => berbayang(ctx, () => { ctx.fillStyle = warna; ctx.beginPath(); ctx.roundRect(0, y, W, H, [r, r, 0, 0]); ctx.fill() }, 20, 0.28)
  panel("#d6f0ff", PANEL_Y - 14, 48); panel("#f4f8fb", PANEL_Y, 42)
  ctx.font = `800 50px ${FON}`
  const lebar = ctx.measureText(bulanLabel).width + 110
  berbayang(ctx, () => { ctx.fillStyle = GELAP; ctx.beginPath(); ctx.roundRect((W - lebar) / 2, PANEL_Y - 88, lebar, 80, 40); ctx.fill() }, 16, 0.35)
  tulis(bulanLabel, W / 2, PANEL_Y - 30, 800, 50, "#fff", "center")
}

/** Cop getah "DITANGGUHKAN" senget: tepi kiri di `x`, tengah di `cy`; dikecilkan jika lebih lebar daripada `had`. */
function lukisCop(ctx, x, cy, had, saiz) {
  const teks = "DITANGGUHKAN"
  ctx.save()
  ctx.font = `800 ${saiz}px ${FON}`
  const l = ctx.measureText(teks).width + saiz * 1.2, t = saiz * 1.7, k = Math.min(1, had / l)
  ctx.translate(x + l * k / 2, cy); ctx.rotate(-0.06); ctx.scale(k, k)
  const kotak = j => { ctx.beginPath(); ctx.roundRect(-l / 2 + j, -t / 2 + j, l - j * 2, t - j * 2, saiz * 0.25) }
  ctx.fillStyle = "#fff"; kotak(0); ctx.fill()
  ctx.strokeStyle = MERAH; ctx.lineWidth = saiz * 0.13; kotak(0); ctx.stroke()
  ctx.lineWidth = saiz * 0.05; kotak(saiz * 0.2); ctx.stroke()
  penulis(ctx)(teks, 0, saiz * 0.36, 800, saiz, MERAH, "center")
  ctx.restore()
}

/** Lukis satu petak hari: kuliah memenuhi petak, nombor tarikh di penjuru kanan atas. */
function lukisPetak(ctx, hari, senarai, { x, y, lebar, tinggi, jumaat, saizTarikh }, foto) {
  const tulis = penulis(ctx), petak = () => { ctx.beginPath(); ctx.roundRect(x, y, lebar, tinggi, 18) }
  if (!hari) { ctx.fillStyle = "#e6eef4"; petak(); ctx.fill(); return }
  berbayang(ctx, () => { ctx.fillStyle = KERTAS; petak(); ctx.fill() }, 8, 0.16)
  ctx.save(); petak(); ctx.clip()
  const lebih = senarai.length ? (tinggi - jumlahTinggi(senarai)) / senarai.length : 0
  let sy = y
  for (const s of senarai) {
    const t = s.tinggi + lebih, tengah = sy + t / 2
    const warna = ditangguh(s.slot) ? "#8a94a3" : s.rona.utama
    ctx.fillStyle = campur("#ffffff", warna, 0.11); ctx.fillRect(x, sy, lebar, t)
    ctx.fillStyle = warna; ctx.fillRect(x, sy, 9, t)
    if (s.nama) lukisBulatSlot(ctx, s.slot, foto[s.nama], x + 22 * s.f + s.foto / 2, tengah, s.foto / 2, s.rona)
    let ty = tengah - s.tinggiTeks / 2
    for (const { b, berat, z, warna: w, cop } of s.teks) {
      if (cop) { lukisCop(ctx, x + s.teksX, ty + z * JARAK / 2, lebar - s.teksX - 8, cop); ty += z * JARAK; continue }
      const dasar = ty + z * 0.95
      tulis(b, x + s.teksX, dasar, berat, z, w)
      ty += z * JARAK
    }
    sy += t + SELA_SLOT
  }
  ctx.restore()
  tulis(String(hari), x + lebar - 12, y + saizTarikh * 0.95, 800, saizTarikh, jumaat ? BIRU : GELAP, "right")
}

/** Lukis helaian penuh dan pulangkan kanvasnya. */
export async function lukisJadualA2({ bulanAktif, data, getMasaSlot, getPengisian, semPenceramah }) {
  const { bulan, label } = bulanAktif
  // ── Kuliah bulan ini mengikut hari ──
  const ikutHari = {}, jelas = new Set()
  for (const slot of (data.minggu || []).flatMap(m => m.slots || [])) {
    const iso = tarikhKeISO(slot.tarikh, bulan)
    if (!iso?.startsWith(bulan)) continue
    const program = getNamaProgram(slot), { topik, kitab } = pecahPengisian(getPengisian(slot), program), masa = getMasaSlot(slot) || ""
    const sembunyi = masaJelas(slot, masa)
    if (sembunyi) jelas.add(slot.waktu)
    ;(ikutHari[+iso.slice(8)] ||= []).push({ slot, rona: ronaPoster(slot), program, nama: (namaSebenar(slot) || "").trim(), isi: [topik, kitab].filter(Boolean).join(" – "), masa: sembunyi ? "" : masa })
  }
  const semua = Object.values(ikutHari)
  semua.forEach(a => a.sort((p, q) => (WAKTU_SORT[p.slot.waktu] ?? 9) - (WAKTU_SORT[q.slot.waktu] ?? 9)))

  const foto = {}
  const [siang, malam, logo] = await Promise.all([
    muatImej("/masjid-siang.webp"), muatImej("/masjid-malam.webp"), muatImej("/logo-masjid.jpg"), pastikanFon(),
    ...[...new Set(semua.flat().map(x => x.nama).filter(Boolean))].map(async n => { const url = cariPenceramahDalam(semPenceramah, n)?.gambar_url; if (url) foto[n] = await muatImej(url) }),
  ])
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(W * SKALA); canvas.height = Math.round(H * SKALA)
  const ctx = canvas.getContext("2d")
  ctx.scale(SKALA, SKALA)
  const tulis = penulis(ctx)
  lukisKepalaA2(ctx, siang, malam, label)

  // ── Lajur: hari yang lebih banyak kuliah lebih lebar ──
  const minggu = mingguKalendar(bulan)
  const berat = HARI.map((_, i) => [0.75, 1, 1.22, 1.4][Math.min(3, Math.max(...minggu.map(m => (ikutHari[m[i]] || []).length)))])
  const unit = (W - TEPI * 2 - SELA * 6) / berat.reduce((a, b) => a + b)
  const lajur = berat.map((b, i) => ({ x: TEPI + berat.slice(0, i).reduce((a, c) => a + c * unit + SELA, 0), lebar: b * unit }))
  HARI.forEach((h, i) => {
    ctx.fillStyle = i === 5 ? BIRU : GELAP; ctx.beginPath(); ctx.roundRect(lajur[i].x, HARI_Y, lajur[i].lebar, HARI_T, 16); ctx.fill()
    tulis(h, lajur[i].x + lajur[i].lebar / 2, HARI_Y + 31, 800, 26, "#fff", "center")
  })

  // ── Skala terbesar yang memuatkan semua baris ──
  const saizTarikh = f => 42 * Math.min(1.3, Math.max(f, 0.9))
  const susun = (hari, i, f, elak = true) => (ikutHari[hari] || []).map((x, k) => susunSlot(ctx, x, lajur[i].lebar, f, elak && !k ? saizTarikh(f) * 1.2 + 10 : 0))
  const tinggiBaris = f => minggu.map(m => Math.max(60, ...m.map((d, i) => jumlahTinggi(susun(d, i, f)))))
  const jumlah = t => t.reduce((a, b) => a + b, 0) + (t.length - 1) * SELA
  let f = 0.25, atas = 1.7
  for (let i = 0; i < 11; i++) { const m = (f + atas) / 2; if (jumlah(tinggiBaris(m)) <= GRID_T) f = m; else atas = m }
  const tinggi = tinggiBaris(f), lebih = (GRID_T - jumlah(tinggi)) / tinggi.length

  /** Petak yang masih lapang: besarkan sehingga 1.3× selagi nama tidak terpecah terlalu banyak. */
  const susunPetak = (hari, i, t) => {
    const tarikhBawah = saizTarikh(f) * 1.05
    for (let g = f * 1.3; g > f; g -= 0.02) for (const elak of [false, true]) {
      const s = susun(hari, i, g, elak), baki = t - jumlahTinggi(s)
      if (!s.length || baki < 6 || s.some(x => x.banyakBaris || x.melimpah)) continue
      if (elak || (s[0].tinggi + baki / s.length - s[0].tinggiTeks) / 2 > tarikhBawah) return s   // teks bermula di bawah nombor tarikh
    }
    return susun(hari, i, f)
  }
  let y = GRID_Y
  minggu.forEach((m, r) => {
    const t = tinggi[r] + lebih
    m.forEach((d, i) => lukisPetak(ctx, d, susunPetak(d, i, t), { ...lajur[i], y, tinggi: t, jumaat: i === 5, saizTarikh: saizTarikh(f) }, foto))
    y += t + SELA
  })

  // ── Kaki ──
  const ky = H - KAKI / 2, LEMBUT = "rgba(255,255,255,0.88)"
  ctx.fillStyle = GELAP; ctx.fillRect(0, H - KAKI, W, KAKI)
  lukisLogo(ctx, logo, TEPI, ky, 28)
  tulis("Biro Pendidikan dan Dakwah", TEPI + 72, ky - 3, 700, 26, "#fff"); tulis(data.masjid || "Masjid Parit Setongkat", TEPI + 72, ky + 25, 500, 22, LEMBUT)
  tulis("Muslimin dan Muslimat dijemput hadir", W / 2, ky + 11, 800, 34, "#fff", "center")
  const waktu = [...jelas].sort((a, b) => WAKTU_SORT[a] - WAKTU_SORT[b])
  if (waktu.length) {
    const nota = `Kuliah ${waktu.length > 1 ? `${waktu.slice(0, -1).join(", ")} dan ${waktu.at(-1)}` : waktu[0]} bermula selepas solat`
    tulis(nota, W - TEPI, ky - 3, 600, muatTeks(ctx, nota, 600, 720, 24, 20).saiz, "#fff", "right")
  }
  tulis("Jadual tertakluk kepada perubahan", W - TEPI, ky + (waktu.length ? 27 : 8), 500, 22, LEMBUT, "right")
  return canvas
}

export async function janaJadualCetak(ruj) {
  const { bulanAktif, cetakLoading, data, notis, setCetakLoading, setPraState } = ruj
  if (!data || !bulanAktif || cetakLoading) return
  setCetakLoading(true)
  try {
    const [canvas, { jsPDF }] = await Promise.all([lukisJadualA2(ruj), importSelamat(() => import("jspdf"))])
    const imej = canvas.toDataURL("image/jpeg", 0.95)
    const pdf = new jsPDF({ unit: "mm", format: "a2", orientation: "landscape" })
    pdf.addImage(imej, "JPEG", 0, 0, 594, 420)
    setPraState({ url: URL.createObjectURL(pdf.output("blob")), namaFail: `Jadual_Kuliah_${bulanAktif.label.replace(/\s/g, "_")}.pdf`, pages: [imej] })
  } catch (err) {
    console.error("Ralat jana PDF:", err)
    notis("Ralat semasa menjana PDF. Sila cuba lagi.")
  } finally {
    setCetakLoading(false)
  }
}
