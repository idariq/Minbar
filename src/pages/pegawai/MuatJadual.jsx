import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Download, FileText, Image as Gambar, Share2 } from "lucide-react"
import { muatTurun } from "../../muatTurun.js"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { janaPapanPegawai, janaPdfPapan } from "../../biro/jana/papanPegawai.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { jam12, sekarangMalaysia } from "../../biro/waktuSolat.js"
import { ButangTajuk } from "../../components/layout/BarTajuk.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"

const FORMAT = [
  { kunci: "gambar", label: "Gambar", huraian: "Untuk WhatsApp", Ikon: Gambar },
  { kunci: "PDF", label: "PDF", huraian: "Untuk dicetak pada A4", Ikon: FileText },
]
async function sediaFail(kunci, butiran) {
  if (kunci === "PDF") {
    const { iso, minit } = sekarangMalaysia()
    return janaPdfPapan(butiran, `Dijana pada ${tarikhPenuh(iso)} ${iso.slice(0, 4)}, ${jam12(minit)}`)
  }
  const { dataUrl, filename } = await janaPapanPegawai(butiran)
  return new File([Uint8Array.from(atob(dataUrl.split(",")[1]), c => c.charCodeAt(0))], filename, { type: "image/png" })
}

/** Satu format. Failnya disediakan sebaik helaian dibuka kerana telefon hanya membuka menu kongsi serta-merta selepas ditekan. */
function Format({ kunci, label, huraian, Ikon, butiran: { bulan, data, hanya, draf } }) {
  const { C } = useTheme(), { notis } = useUi()
  const [fail, setFail] = useState(null) // null = sedang disediakan | File | "gagal"
  const [cuba, setCuba] = useState(0)
  useEffect(() => {
    let batal = false
    sediaFail(kunci, { bulan, data, hanya, draf }).then(f => !batal && setFail(f), () => !batal && setFail("gagal"))
    return () => { batal = true }
  }, [kunci, bulan, data, hanya, draf, cuba])
  const sedia = fail && fail !== "gagal", boleh = sedia && !!navigator.canShare?.({ files: [fail] })
  function simpan() {
    const url = URL.createObjectURL(fail)
    muatTurun(url, fail.name)
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
  async function kongsi() {
    try { await navigator.share({ files: [fail] }) } catch (e) {
      if (e?.name === "AbortError") return // menu ditutup oleh pengguna
      simpan(); notis(`Menu kongsi tidak dapat dibuka. ${label} dimuat turun, dan boleh dilampirkan dalam WhatsApp.`)
    }
  }
  return (
    <section aria-label={label} style={{ padding: 14, borderRadius: 18, border: `1px solid ${C.border}`, color: C.txt }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <Ikon size={24} aria-hidden="true" style={{ flexShrink: 0 }} />
        <span style={{ fontSize: 16, lineHeight: 1.35, color: C.txtMuted }}><strong style={{ display: "block", fontSize: 17, color: C.txt }}>{label}</strong>{huraian}</span>
      </div>
      {!sedia ? <Butang varian="sekunder" disabled={!fail} onClick={() => { setFail(null); setCuba(n => n + 1) }}>{fail ? `${label} gagal disediakan. Cuba lagi` : "Menyediakan…"}</Butang> : (
        <div style={{ display: "flex", gap: 10 }}>
          <Butang varian="sekunder" ikon={Download} aria-label={`Muat turun ${kunci}`} onClick={simpan} style={{ flex: "1 1 auto", width: "auto", padding: "12px 10px", whiteSpace: "nowrap" }}>Muat turun</Butang>
          {boleh && <Butang ikon={Share2} aria-label={`Kongsi ${kunci}`} onClick={kongsi} style={{ flex: "1 1 auto", width: "auto", padding: "12px 10px", background: C.hijauPadat, color: "white" }}>Kongsi</Butang>}
        </div>
      )}
    </section>
  )
}

/** Kongsi atau muat turun jadual sebulan, sebagai gambar atau PDF. Fail ini tanpa tanda hari ini dan tanpa warna pudar, kerana ia dilihat oleh orang lain pada hari lain. `butiran` = { bulan, data, hanya, draf } seperti lukisPapan. */
export default function MuatJadual({ butiran, onTutup }) {
  return <Helaian tajuk="Kongsi jadual" onTutup={onTutup}>{FORMAT.map(f => <Format key={f.kunci} {...f} butiran={butiran} />)}</Helaian>
}

/** Butang "Kongsi" di kepala skrin, seperti dalam Kuliah. Helaiannya dibuka di luar kepala supaya menutup bar bawah juga. */
export function KongsiJadual({ style, ...butiran }) {
  const [buka, setBuka] = useState(false)
  return <>
    <ButangTajuk aria-label="Kongsi jadual" onClick={() => setBuka(true)} style={style}>Kongsi</ButangTajuk>
    {buka && createPortal(<MuatJadual butiran={butiran} onTutup={() => setBuka(false)} />, document.body)}
  </>
}
