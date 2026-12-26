// Alat yang dikongsi laporan PDF (A4): fon, teks, petak, kepala langit muka pertama dan kaki setiap muka.
import { importSelamat } from "../../importSelamat.js"
import fon500 from "../../assets/fonts/PlusJakartaSans-500.ttf?url"
import fon700 from "../../assets/fonts/PlusJakartaSans-700.ttf?url"
import fon800 from "../../assets/fonts/PlusJakartaSans-800.ttf?url"
import { muatImej } from "./foto.js"
import { lukisLogo } from "./kertas.js"

export const LEBAR = 210, TINGGI = 297, TEPI = 12, KANAN = LEBAR - TEPI
export const TINTA = "#141a24", KELABU = "#4a5564", GARIS = "#dde3ec"
const KEPALA = 60

/** Langit dan masjid untuk kepala muka pertama. */
async function lukisKepala() {
  const [logo, masjid] = await Promise.all([muatImej("/logo-masjid.jpg"), muatImej("/masjid-siang.webp")])
  const z = 8, kanvas = document.createElement("canvas")
  kanvas.width = LEBAR * z; kanvas.height = KEPALA * z
  const ctx = kanvas.getContext("2d"); ctx.scale(z, z)
  const g = ctx.createLinearGradient(0, 0, 0, KEPALA)
  for (const [p, w] of [[0, "#07609a"], [0.6, "#0f7ab8"], [1, "#4db5e6"]]) g.addColorStop(p, w)
  ctx.fillStyle = g; ctx.fillRect(0, 0, LEBAR, KEPALA)
  if (masjid) { const t = 50, l = t * masjid.width / masjid.height; ctx.drawImage(masjid, LEBAR - l + 2, 6, l, t) }
  for (const [y, w] of [[47.4, "#d6f0ff"], [49, "#ffffff"]]) { ctx.fillStyle = w; ctx.beginPath(); ctx.roundRect(0, y, LEBAR, 30, [7, 7, 0, 0]); ctx.fill() }
  lukisLogo(ctx, logo, 14, 17.5, 6.5)
  return kanvas.toDataURL("image/jpeg", 0.92)
}

const keBase64 = async url => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`Fon tidak dapat dimuat (${r.status})`)
  let teks = ""
  for (const b of new Uint8Array(await r.arrayBuffer())) teks += String.fromCharCode(b)
  return btoa(teks)
}

/** Dokumen jsPDF A4 menegak dengan alat lukisannya (mm; y teks = garis dasar). */
export async function bukaPdf() {
  const [{ jsPDF }, langit, ...fon] = await Promise.all([importSelamat(() => import("jspdf")), lukisKepala(), ...[fon500, fon700, fon800].map(keBase64)])
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true })
  ;[500, 700, 800].forEach((b, i) => { doc.addFileToVFS(`J${b}.ttf`, fon[i]); doc.addFont(`J${b}.ttf`, `J${b}`, "normal") })
  const guna = (berat, saiz) => { doc.setFont(`J${berat}`, "normal"); doc.setFontSize(saiz) }
  const tulis = (teks, x, y, berat, saiz, warna = TINTA, align = "left") => { guna(berat, saiz); doc.setTextColor(warna); doc.text(teks, x, y, { align }) }
  const pecah = (teks, berat, saiz, lebar) => { guna(berat, saiz); return doc.splitTextToSize(teks || "", lebar) }
  const lebarTeks = (teks, berat, saiz) => { guna(berat, saiz); return doc.getTextWidth(teks) }
  const petak = (x, y, l, t, r, isi, tepi, tebal = 0.3) => {
    if (isi) doc.setFillColor(isi)
    if (tepi) { doc.setDrawColor(tepi); doc.setLineWidth(tebal) }
    doc.roundedRect(x, y, l, t, r, r, isi && tepi ? "FD" : isi ? "F" : "S")
  }
  const garis = (x1, x2, y, warna = GARIS, tebal = 0.25) => { doc.setDrawColor(warna); doc.setLineWidth(tebal); doc.line(x1, y, x2, y) }

  function kepala({ masjid, unit = "Biro Pendidikan dan Dakwah", tajuk, label }) {
    doc.addImage(langit, "JPEG", 0, 0, LEBAR, KEPALA)
    tulis(unit || masjid || "", 30, unit ? 16.6 : 19.5, 700, 10.5, "#ffffff")
    if (unit) tulis(masjid || "", 30, 21.5, 500, 10.5, "#ffffff")
    tulis(tajuk, 14, 36, 800, 26, "#ffffff")
    tulis(label || "", 14, 44, 700, 14.5, "#ffffff")
  }

  /** Dipanggil terakhir: nama laporan, tarikh cetak dan nombor muka, mengikut saiz setiap muka. */
  function kaki(nama, masjid) {
    const dicetak = new Date().toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric" }), jumlah = doc.getNumberOfPages()
    for (let n = 1; n <= jumlah; n++) {
      doc.setPage(n)
      const { width, height } = doc.internal.pageSize, kanan = width - TEPI
      garis(TEPI, kanan, height - 12.5)
      tulis(`${nama}, dicetak ${dicetak}`, TEPI, height - 8, 500, 9, KELABU)
      tulis(`Muka ${n} daripada ${jumlah}`, kanan, height - 8, 500, 9, KELABU, "right")
    }
    doc.setProperties({ title: nama, subject: masjid || "" })
  }

  return { doc, tulis, pecah, lebarTeks, petak, garis, kepala, kaki }
}
