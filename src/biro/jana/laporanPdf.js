import { janaPdfLejar } from "./laporanLejar.js"
import { sediaPratonton } from "./pdfImej.js"

/** Laporan kewangan satu bulan untuk pentadbir: jana dan buka pratonton. Bulan lama (agihan) dan bulan lejar menggunakan reka bentuk yang sama. */
export async function janaLaporanPDF({ bulanAktif, data, laporanLoading, notis, setLaporanLoading, setPraLaporanState, slotPermulaan }) {
  if (!data || !bulanAktif || laporanLoading) return
  setLaporanLoading(true)
  try {
    const doc = await janaPdfLejar({ data, bulan: bulanAktif.bulan, label: bulanAktif.label, slotPermulaan })
    setPraLaporanState(await sediaPratonton(doc, `Laporan_Kewangan_${bulanAktif.label.replace(/\s/g, "_")}.pdf`))
  } catch (err) {
    console.error("Ralat jana laporan PDF:", err)
    notis("Ralat semasa menjana laporan PDF. Sila cuba lagi.")
  } finally {
    setLaporanLoading(false)
  }
}
