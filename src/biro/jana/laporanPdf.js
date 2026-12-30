import { janaPdfLejar } from "./laporanLejar.js"
import { renderPdfKeImej } from "./pdfImej.js"

/** Laporan kewangan satu bulan untuk pentadbir: jana dan buka pratonton. Bulan lama (agihan) dan bulan lejar menggunakan reka bentuk yang sama. */
export async function janaLaporanPDF({ bulanAktif, data, laporanLoading, notis, setLaporanLoading, setPraLaporanState, slotPermulaan }) {
  if (!data || !bulanAktif || laporanLoading) return
  setLaporanLoading(true)
  try {
    const doc = await janaPdfLejar({ data, bulan: bulanAktif.bulan, label: bulanAktif.label, slotPermulaan })
    // Setiap halaman dijadikan imej (pdf.js) supaya pratonton sama dan berfungsi pada semua peranti
    const pages = await renderPdfKeImej(doc.output("arraybuffer"))
    setPraLaporanState({ url: doc.output("bloburl"), namaFail: `Laporan_Kewangan_${bulanAktif.label.replace(/\s/g, "_")}.pdf`, pages })
  } catch (err) {
    console.error("Ralat jana laporan PDF:", err)
    notis("Ralat semasa menjana laporan PDF. Sila cuba lagi.")
  } finally {
    setLaporanLoading(false)
  }
}
