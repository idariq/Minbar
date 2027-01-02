// Papan imam dan bilal: satu gambar melintang (nisbah A4) yang meniru papan magnet di masjid.
// Setiap nama ada ikon jawatannya, seperti magnet. Ahad–Sabtu, lima waktu, imam di kiri dan bilal di kanan. Waktu yang belum diisi dibiarkan kosong.
import { NAMA_WAKTU, PERANAN, diganti, jadualAsal, kuota, semuaSlot, yangDiganti } from "../pegawai.js"
import { WARNA_PAPAN, ronaPegawai } from "../magnet.js"
import { sekarangMalaysia, waktuTugas } from "../waktuSolat.js"
import { timData } from "../timPegawai.js"
import { belumNampak } from "../paparanAwal.js"
import { jenisIkon, lukisIkon } from "../ikonPegawai.js"
import { importSelamat } from "../../importSelamat.js"
import { muatImej } from "./foto.js"
import { BLN, FON, KELABU, MERAH, lukisLogo, pastikanFon, penulis } from "./kertas.js"

const { tinta: TINTA, garis: GARIS } = WARNA_PAPAN, BUCU = 12
const L = 2400, T = 1697, TEPI = 40, HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"]
const KEPALA = 122, BAR_HARI = 78, BAR_SATU = 52, // satu bahagian: tiada baris "Imam / Bilal"
  KAKI = 104, LAJUR_WAKTU = 150

/** Tulisan pegawai lain apabila seorang ditonjolkan: kelabu yang masih mudah dibaca atas putih. */
const LAIN = "#6b7280"
const PUTUS = [11, 7] // bingkai pengganti

const labelBulan = bulan => { const [t, b] = bulan.split("-"); return `${BLN[+b - 1]} ${t}` }

/** Baris papan (lima baris): hari yang melebihi baris kelima diletakkan di petak kosong baris pertama, seperti papan sebenar. */
export function barisPapan(bulan) {
  const [t, b] = bulan.split("-").map(Number), mula = new Date(t, b - 1, 1).getDay(), jumlah = new Date(t, b, 0).getDate()
  const petak = Array(35).fill(null)
  for (let h = 1; h <= jumlah; h++) petak[(mula + h - 1) % 35] = h
  return Array.from({ length: 5 }, (_, i) => petak.slice(i * 7, i * 7 + 7)).filter(m => m.some(Boolean))
}

/** Ukuran gambar papan (`hanya` = satu bahagian sahaja): `kepala` = mula baris nama hari, `atas`/`bawah` = sempadan petak, `kiri` = tepi kanan lajur waktu. */
export const ukuran = hanya => ({ L, T, kiri: TEPI + LAJUR_WAKTU, kepala: KEPALA - 8, atas: KEPALA + (hanya ? BAR_SATU : BAR_HARI), bawah: T - KAKI })

/** Titik tengah hari itu dalam gambar, atau null jika di luar bulan. */
export function letakHari(bulan, iso, hanya) {
  if (!iso?.startsWith(bulan)) return null
  const u = ukuran(hanya), minggu = barisPapan(bulan), r = minggu.findIndex(m => m.includes(+iso.slice(8))), c = minggu[r].indexOf(+iso.slice(8))
  return { x: u.kiri + (c + 0.5) * (L - TEPI - u.kiri) / 7, y: u.atas + (r + 0.5) * (u.bawah - u.atas) / minggu.length }
}

/** Tarikh hari yang ditekan; `x`, `y` = pecahan lebar dan tinggi gambar. Null di luar petak hari. */
export function hariDi(bulan, x, y, hanya) {
  const u = ukuran(hanya), minggu = barisPapan(bulan)
  const c = Math.floor((x * L - u.kiri) / ((L - TEPI - u.kiri) / 7)), r = Math.floor((y * T - u.atas) / ((u.bawah - u.atas) / minggu.length)), h = c >= 0 && c < 7 && minggu[r]?.[c]
  return h ? `${bulan}-${String(h).padStart(2, "0")}` : null
}

/** "Jadual Imam", "Jadual Bilal" atau "Jadual Imam dan Bilal". */
const tajukPapan = hanya => `Jadual ${PERANAN.filter(([p]) => !hanya || p === hanya).map(([, l]) => l).join(" dan ")}`

/** Lukis papan sebulan. `hanya` = "imam" atau "bilal" untuk satu bahagian sahaja (nama mendapat seluruh lebar hari). `hariIni` (pilihan) = tarikh yang ditandakan, untuk paparan di skrin sahaja; `waktuKini` = waktu yang sedang atau akan masuk hari itu, labelnya digelapkan pada baris minggu itu. `fokus` = nama yang ditonjolkan: tugasnya (termasuk yang diganti orang) berwarna penuh, yang lain tulisan kelabu tanpa magnet. `asal` = Jadual Asal sebelum sebarang penggantian; `tajuk` = perkataan sebelum nama bulan. */
export async function lukisPapan({ bulan, data: semasa, masjid = "Masjid Parit Setongkat", draf = false, asal = false, hariIni, waktuKini, hanya, fokus, tajuk = tajukPapan(hanya) }) {
  const data = asal ? jadualAsal(semasa) : semasa
  const [logo] = await Promise.all([muatImej("/logo-masjid.jpg"), pastikanFon()])
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), tulis = penulis(ctx)
  canvas.width = L; canvas.height = T
  const label = labelBulan(bulan), tim = timData(data)
  const peranan = PERANAN.filter(([p]) => !hanya || p === hanya), satu = peranan.length === 1, saizNama = satu ? 36 : 31, ikon = satu ? 37 : 34
  const rona = (nama, peranan) => ronaPegawai(nama, peranan, tim)
  const gayaGaris = () => { ctx.strokeStyle = GARIS; ctx.lineWidth = 2 }
  const cari = new Map(semuaSlot(data).map(s => [`${s.tarikh} ${s.waktu}`, s]))
  const kotak = (x, y, l, t, warna, garis, tebal = 2, j = BUCU) => { ctx.beginPath(); ctx.roundRect(x, y, l, t, j); ctx.fillStyle = warna; ctx.fill(); if (garis) { ctx.strokeStyle = garis; ctx.lineWidth = tebal; ctx.stroke() } }
  // Nama dikecilkan hingga muat sebaris; nama yang masih panjang dipotong dengan "…"
  const nama = (teks, cx, cy, had, warna, tebal = 700) => {
    let s = saizNama, t = teks
    const lebar = () => { ctx.font = `${tebal} ${s}px ${FON}`; return ctx.measureText(t).width }
    while (s > 22 && lebar() > had) s--
    while (t.length > 2 && lebar() > had) t = `${t.replace(/…$/, "").slice(0, -1)}…`
    tulis(t, cx, cy + s * 0.36, tebal, s, warna, "center")
  }

  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, L, T)
  lukisLogo(ctx, logo, TEPI, KEPALA / 2 + 6, 44)
  tulis(`${tajuk} ${label}`, TEPI + 112, 66, 800, 54, TINTA)
  tulis(masjid, TEPI + 112, 106, 600, 30, KELABU)
  if (draf || data.awal) {
    // Di sebelah tajuk: sudut kanan atas dibiarkan kosong untuk butang Tutup dalam pratonton
    ctx.font = `800 54px ${FON}`; const bx = TEPI + 112 + ctx.measureText(`${tajuk} ${label}`).width + 36
    kotak(bx, 24, 300, 64, "#fff3cd", "#8a5a00", 3, 32); tulis(data.awal ? "Belum dikunci" : "Belum muktamad", bx + 150, 67, 800, 32, "#6b4500", "center")
  }

  const gx = TEPI + LAJUR_WAKTU, lajur = (L - TEPI - gx) / 7, gy = KEPALA + (satu ? BAR_SATU : BAR_HARI)
  const minggu = barisPapan(bulan), baris = (T - gy - KAKI) / minggu.length, tarikhT = 46, petak = (baris - tarikhT - 10) / 5
  const letakKini = letakHari(bulan, hariIni, hanya), lajurKini = letakKini ? Math.floor((letakKini.x - gx) / lajur) : -1
  HARI.forEach((h, i) => {
    const x = gx + i * lajur, kini = i === lajurKini
    kotak(x + 6, KEPALA, lajur - 12, 40, kini ? WARNA_PAPAN.kini : WARNA_PAPAN.hari)
    tulis(h, x + lajur / 2, KEPALA + 31, 800, 30, kini ? "#ffffff" : TINTA, "center")
    if (!satu) peranan.forEach(([, l], k) => tulis(l, x + lajur * (k ? 0.75 : 0.25), KEPALA + 68, 700, 24, KELABU, "center"))
  })

  const tindih = []
  minggu.forEach((m, r) => {
    const y = gy + r * baris
    gayaGaris(); ctx.beginPath(); ctx.moveTo(TEPI, y); ctx.lineTo(L - TEPI, y); ctx.stroke()
    NAMA_WAKTU.forEach((w, i) => { const wy = y + tarikhT + i * petak, kini = w === waktuKini && !!hariIni?.startsWith(bulan) && m.includes(+hariIni.slice(8)); kotak(TEPI, wy + 3, LAJUR_WAKTU - 12, petak - 6, kini ? WARNA_PAPAN.kini : WARNA_PAPAN.waktu); tulis(w, TEPI + (LAJUR_WAKTU - 12) / 2, wy + petak / 2 + 10, 700, 28, kini ? "#ffffff" : TINTA, "center") })
    m.forEach((h, c) => {
      if (!h) return
      const x = gx + c * lajur
      const kini = hariIni === `${bulan}-${String(h).padStart(2, "0")}`
      kotak(x + 6, y + 6, lajur - 12, tarikhT - 10, kini ? WARNA_PAPAN.kini : WARNA_PAPAN.tarikh)
      tulis(String(h), x + lajur / 2, y + 34, 800, 30, kini ? "#ffffff" : TINTA, "center")
      NAMA_WAKTU.forEach((w, i) => {
        const s = cari.get(`${bulan}-${String(h).padStart(2, "0")} ${w}`), py = y + tarikhT + i * petak + 3, pl = satu ? lajur - 12 : lajur / 2 - 9
        peranan.forEach(([p], k) => {
          const px = x + 6 + k * (lajur / 2 - 3), n = s?.[p], sama = n && draf && s.imam === s.bilal, ganti = n && diganti(s, p)
          if (!n) { ctx.setLineDash([6, 6]); kotak(px, py, pl, petak - 6, "#ffffff", "#b6bcc6"); ctx.setLineDash([]); return }
          if (sama) tindih.push([px, py, pl])
          const { background, color } = rona(n, p), lain = !!fokus && n !== fokus && yangDiganti(s, p) !== fokus
          const jenis = jenisIkon(tim, n, p), ruang = jenis ? 33 : 0, tulisNama = (warna, tebal) => nama(n, px + ruang + (pl - ruang) / 2, py + (petak - 6) / 2, pl - ruang - 12, warna, tebal)
          if (lain) return tulisNama(LAIN, 500)
          if (ganti) ctx.setLineDash(PUTUS) // pengganti: bingkai putus-putus sewarna
          kotak(px, py, pl, petak - 6, background, ganti && color, 4)
          ctx.setLineDash([])
          if (jenis) lukisIkon(ctx, jenis, px + (satu ? 14 : 3), py + (petak - 6 - ikon) / 2, ikon, color)
          tulisNama(color, fokus ? 800 : 700)
        })
      })
    })
  })
  for (const [px, py, pl] of tindih) { ctx.strokeStyle = MERAH; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(px, py, pl, petak - 6, BUCU); ctx.stroke() }
  // Garis tegak antara hari
  gayaGaris()
  for (let i = 0; i <= 7; i++) { ctx.beginPath(); ctx.moveTo(gx + i * lajur, gy); ctx.lineTo(gx + i * lajur, T - KAKI); ctx.stroke() }
  ctx.beginPath(); ctx.moveTo(TEPI, T - KAKI); ctx.lineTo(L - TEPI, T - KAKI); ctx.stroke()
  // Hari ini: bingkai mengelilingi seluruh petak hari, di atas garisan papan dan di luar nama
  if (letakKini) { ctx.strokeStyle = WARNA_PAPAN.kini; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(letakKini.x - lajur / 2, letakKini.y - baris / 2, lajur, baris, 14); ctx.stroke() }

  // Kaki: bilangan waktu setiap orang (dibanding dengan papan) dan petunjuk bingkai
  let x = TEPI; const ky = T - KAKI + 28
  for (const [p, l] of peranan) {
    tulis(l, x, ky + 36, 800, 30, TINTA); x += ctx.measureText(l).width + 14
    if (belumNampak(data).includes(p)) { tulis("belum siap", x, ky + 35, 600, 28, KELABU); x += ctx.measureText("belum siap").width + 36; continue }
    for (const k of kuota(data, p)) {
      const t = `${k.nama} ${k.waktu}`; ctx.font = `700 28px ${FON}`; const lb = ctx.measureText(t).width + 28, jenis = jenisIkon(tim, k.nama, p), iq = jenis ? 34 : 0, { background, color } = rona(k.nama, p)
      kotak(x, ky, lb + iq, 50, background); if (jenis) lukisIkon(ctx, jenis, x + 8, ky + 8, 34, color)
      tulis(t, x + iq + lb / 2, ky + 35, 700, 28, color, "center"); x += lb + iq + 10
    }
    x += 26
  }
  const nota = tindih.length ? ["Nama imam dan bilal sama", MERAH] : semuaSlot(data).some(s => peranan.some(([p]) => diganti(s, p))) ? ["Pengganti", TINTA] : null
  if (nota) { tulis(nota[0], L - TEPI, ky + 35, 700, 28, nota[1], "right"); const lb = ctx.measureText(nota[0]).width; if (!tindih.length) ctx.setLineDash(PUTUS); kotak(L - TEPI - lb - 66, ky + 6, 50, 38, tindih.length ? "#fff" : WARNA_PAPAN.hari, nota[1], tindih.length ? 6 : 4); ctx.setLineDash([]) }

  return canvas
}

/** Gambar papan untuk pratonton, muat turun dan kongsi. `potongKaki` = bahagian bawah (baris kiraan) yang tidak dipaparkan dalam pratonton; draf memerlukan petunjuk di situ.
 *  `lekat` = lajur waktu (pecahan gambar) yang kekal di kiri apabila pratonton dileret. */
export async function janaPapanPegawai(butiran) {
  const canvas = await lukisPapan(butiran), label = labelBulan(butiran.bulan), nama = tajukPapan(butiran.hanya), u = ukuran(butiran.hanya)
  return { dataUrl: canvas.toDataURL("image/png"), filename: `${nama} ${label}.png`, tajuk: `${nama[0]}${nama.slice(1).toLowerCase()} ${label}`, lebar: true, potongKaki: butiran.draf ? 0 : (KAKI - 14) / T,
    nisbah: L / T, lekat: { kiri: (u.kiri + 1) / L, atas: u.kepala / T, bawah: 1 - (u.bawah + 1) / T } }
}

/** Papan yang dibesarkan untuk dilihat: bertanda hari ini dan dibuka pada hari itu (`tengah` = pecahan lebar). */
export async function janaPapanBesar(butiran) {
  const letak = letakHari(butiran.bulan, butiran.hariIni, butiran.hanya)
  return { ...(await janaPapanPegawai({ ...butiran, waktuKini: waktuTugas(sekarangMalaysia()) })), tengah: letak ? letak.x / L : undefined }
}

/** Papan yang sama sebagai PDF A4 melintang satu helai. `dijana` = ayat tarikh dan masa di bawah papan, supaya salinan lama mudah dikenali. */
export async function janaPdfPapan(butiran, dijana) {
  const [canvas, { jsPDF }] = await Promise.all([lukisPapan(butiran), importSelamat(() => import("jspdf"))])
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" }), lebar = 279, x = (297 - lebar) / 2
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", x, 5, lebar, lebar * T / L)
  pdf.setFontSize(10); pdf.setTextColor(74, 85, 104)
  pdf.text(dijana, 297 - x - lebar * TEPI / L, 206, { align: "right" })
  return new File([pdf.output("blob")], `${tajukPapan(butiran.hanya)} ${labelBulan(butiran.bulan)}${butiran.data.awal || butiran.draf ? " (belum dikunci)" : ""}.pdf`, { type: "application/pdf" })
}
