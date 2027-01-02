// "Panduan biro" (A4 menegak): ringkasan kerja pada muka pertama, kemudian setiap bahagian dalam kotaknya sendiri.
import { BAHAGIAN, BILA } from "../panduan.js"
import { GARIS, KANAN, KELABU, TEPI, TINGGI, TINTA, bukaPdf } from "./kertasPdf.js"
import { sediaPratonton } from "./pdfImej.js"

const ATAS = 14, BAWAH = TINGGI - 17, BIRU = "#0b4a6f", LATAR = "#e8f4fb", NAMA = "Panduan biro", MASJID = "Masjid Parit Setongkat"

/** Jana dokumen jsPDF. */
export async function janaPdfPanduan() {
  const { doc, tulis, pecah, petak, garis, kepala, kaki } = await bukaPdf()
  let y = ATAS
  const mukaBaru = () => { doc.addPage(); y = ATAS }

  kepala({ masjid: MASJID, tajuk: NAMA, label: "Kerja harian, bulanan dan pertukaran orang" })
  y = 58
  tulis("Apa perlu dibuat, dan bila", TEPI, y + 4.5, 800, 15, BIRU); y += 9
  const tinggiBila = BILA.length * 11 + 3
  petak(TEPI, y, KANAN - TEPI, tinggiBila, 4, LATAR, "#b9dcef")
  BILA.forEach(([bila, apa], i) => {
    if (i) garis(TEPI + 5, KANAN - 5, y + 1.5 + i * 11, "#b9dcef")
    tulis(bila, TEPI + 5, y + 8.5 + i * 11, 700, 11.5); tulis(apa, TEPI + 56, y + 8.5 + i * 11, 500, 11.5)
  })
  y += tinggiBila + 8

  for (const { tajuk, nota, langkah, isi, akhir } of BAHAGIAN) {
    const x = TEPI + (langkah ? 15 : 5), lebar = KANAN - 5 - x
    const baris = (langkah || isi).map(([a, b]) => { const kiri = pecah(a, 700, 12, lebar), sub = pecah(b, 500, 11.5, lebar); return { kiri, sub, t: kiri.length * 5.2 + sub.length * 5 + 4.6 } })
    const atas = pecah(nota, 500, 11.5, KANAN - TEPI), bawah = pecah(akhir, 500, 11.5, KANAN - TEPI).filter(Boolean)
    const notaT = nota ? atas.length * 5 + 1 : 0, kotakT = baris.reduce((n, b) => n + b.t, 0)
    if (y + 8 + notaT + kotakT + bawah.length * 5 > BAWAH) mukaBaru() // satu bahagian tidak dipecahkan
    tulis(tajuk, TEPI, y + 4.5, 800, 15, BIRU); y += 8
    if (nota) { atas.forEach((t, n) => tulis(t, TEPI, y + 3.4 + n * 5, 500, 11.5, KELABU)); y += notaT + 1 }
    petak(TEPI, y, KANAN - TEPI, kotakT, 4, null, GARIS)
    baris.forEach((b, i) => {
      if (i) garis(TEPI + 5, KANAN - 5, y)
      if (langkah) { petak(TEPI + 4.5, y + 2.4, 7, 7, 3.5, BIRU); tulis(String(i + 1), TEPI + 8, y + 7.3, 800, 11, "#ffffff", "center") }
      b.kiri.forEach((t, n) => tulis(t, x, y + 6.2 + n * 5.2, 700, 12))
      b.sub.forEach((t, n) => tulis(t, x, y + 6.2 + b.kiri.length * 5.2 + n * 5, 500, 11.5, KELABU))
      y += b.t
    })
    if (bawah.length) { bawah.forEach((t, n) => tulis(t, TEPI, y + 5.5 + n * 5, 500, 11.5, KELABU)); y += bawah.length * 5 + 2 }
    y += 8
  }

  // Ruang untuk ditulis tangan: repo dan aplikasi tidak menyimpan nombor penjaga sistem
  if (y + 34 > BAWAH) mukaBaru()
  tulis("Penjaga sistem", TEPI, y + 4.5, 800, 15, BIRU); y += 8
  petak(TEPI, y, KANAN - TEPI, 25, 4, LATAR, "#b9dcef")
  for (const [i, t] of ["Nama", "Telefon"].entries()) { tulis(t, TEPI + 5, y + 9.5 + i * 10, 700, 12); garis(TEPI + 28, KANAN - 6, y + 10.5 + i * 10, TINTA) }
  kaki(NAMA, MASJID)
  return doc
}

export const sediaPanduan = async () => sediaPratonton(await janaPdfPanduan(), "Panduan_Biro_Minbar.pdf")
