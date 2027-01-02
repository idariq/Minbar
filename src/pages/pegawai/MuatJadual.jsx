import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { CalendarDays, FileText } from "lucide-react"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import { janaPapanPegawai, janaPdfPapan } from "../../biro/jana/papanPegawai.js"
import { labelDariBulan } from "../../biro/kosong.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { jam12, sekarangMalaysia } from "../../biro/waktuSolat.js"
import { BarisKongsi } from "../../biro/views/Kongsi.jsx"
import PratontonPoster from "../../biro/views/PratontonPoster.jsx"
import { ButangTajuk } from "../../components/layout/BarTajuk.jsx"
import Helaian from "../../components/ui/Helaian.jsx"

async function sediaJadual(butiran) {
  const { iso, minit } = sekarangMalaysia()
  const [{ dataUrl, filename, tajuk }, pdf] = await Promise.all([janaPapanPegawai(butiran), janaPdfPapan(butiran, `Dijana pada ${tarikhPenuh(iso)} ${iso.slice(0, 4)}, ${jam12(minit)}`)])
  return { dataUrl, filename, tajuk, lebar: true, pdf: { url: URL.createObjectURL(pdf), namaFail: pdf.name } }
}

/** Pratonton jadual sebulan untuk dikongsi atau dimuat turun sebagai gambar atau PDF, sama seperti Jadual A2 dalam Kuliah. Tanpa tanda hari ini dan tanpa nama yang ditonjolkan, kerana ia dilihat oleh orang lain pada hari lain. `butiran` = { bulan, data, hanya, draf } seperti lukisPapan. */
export default function MuatJadual({ butiran: { bulan, data, hanya, draf }, onTutup }) {
  const [poster, setPoster] = useState({ tajuk: "Kongsi jadual", mesej: "Menyediakan jadual…" })
  useKembaliSistem(true, onTutup)
  useEffect(() => {
    let batal = false
    sediaJadual({ bulan, data, hanya, draf }).then(p => (batal ? URL.revokeObjectURL(p.pdf.url) : setPoster(p)), () => !batal && setPoster({ tajuk: "Kongsi jadual", mesej: "Jadual tidak dapat disediakan. Tutup, kemudian cuba lagi." }))
    return () => { batal = true }
  }, [bulan, data, hanya, draf])
  return <PratontonPoster poster={{ ...poster, bulan: labelDariBulan(bulan) }} onTutup={onTutup} />
}

/** Butang "Kongsi" di kepala skrin, seperti dalam Kuliah. Dibuka di luar kepala supaya menutup bar bawah juga.
 *  `onLaporan` = sediakan dan papar laporan pegawai, atau beritahu jika gagal (biro dan pengerusi, jadual yang dikunci); tanpanya hanya ada satu pilihan, jadi jadual terus dipaparkan. */
export function KongsiJadual({ style, onLaporan, ...butiran }) {
  const [buka, setBuka] = useState(null), [menjana, setMenjana] = useState(null) // buka: null | "pilih" | "jadual"
  const mula = onLaporan ? "pilih" : null
  async function laporan() {
    setMenjana("laporan")
    try { await onLaporan() } finally { setMenjana(null) }
  }
  return <>
    <ButangTajuk aria-label="Kongsi jadual" onClick={() => setBuka(mula || "jadual")} style={style}>Kongsi</ButangTajuk>
    {buka && createPortal(<>
      {onLaporan && <Helaian tajuk="Kongsi" sub={labelDariBulan(butiran.bulan)} onTutup={() => setBuka(null)}>
        <div>
          <BarisKongsi kunci="jadual" ikon={CalendarDays} rona="biru" tajuk="Jadual imam dan bilal" huraian="Gambar untuk WhatsApp, atau PDF untuk dicetak" menjana={menjana} onClick={() => setBuka("jadual")} />
          <BarisKongsi kunci="laporan" ikon={FileText} rona="kuning" tajuk="Laporan pegawai" huraian="PDF kehadiran, makluman awal dan penggantian" menjana={menjana} onClick={laporan} />
        </div>
      </Helaian>}
      {buka === "jadual" && <MuatJadual butiran={butiran} onTutup={() => setBuka(mula)} />}
    </>, document.body)}
  </>
}
