import { useState } from "react"
import { MoreVertical, Trash2 } from "lucide-react"
import { useTheme } from "../context/ThemeContext.jsx"
import { sekarangMalaysia } from "../biro/waktuSolat.js"
import { Kumpulan } from "./ui/Kumpulan.jsx"
import { BarisPilih } from "./ui/Borang.jsx"
import Butang from "./ui/Butang.jsx"
import Helaian from "./ui/Helaian.jsx"

/** Senarai rekod bulan (jadual kuliah / jadual pegawai): tekan untuk buka, ⋮ untuk padam. `onPadam(id)` async. */
export default function SenaraiBulan({ bulanList, onBuka, onPadam, amaranPadam }) {
  const { C } = useTheme()
  const [pilih, setPilih] = useState(null)
  const [memadam, setMemadam] = useState(false)
  const kini = sekarangMalaysia().iso.slice(0, 7)

  async function padam() {
    setMemadam(true)
    try { await onPadam(pilih.id) } finally { setMemadam(false); setPilih(null) }
  }

  return (
    <>
      {bulanList.length > 0 && <Kumpulan>{bulanList.map(b => (
        <div key={b.id} style={{ display: "flex", alignItems: "center", borderTop: `1px solid ${C.border}` }}>
          <div className="kumpulan" style={{ flex: 1, minWidth: 0, marginTop: -1 }}>
            <BarisPilih tajuk={b.label} sub={`Dikemas ${new Date(b.dikemas_pada).toLocaleDateString("ms-MY", { day: "numeric", month: "long" })}`} onClick={() => onBuka(b)}
              kanan={b.bulan === kini ? <span style={{ fontSize: 13, fontWeight: "700", padding: "4px 10px", borderRadius: 12, background: C.primaryLt, color: C.navyTxt, flexShrink: 0 }}>Bulan ini</span> : undefined} />
          </div>
          <button type="button" aria-label={`Tindakan ${b.label}`} onClick={() => setPilih(b)} style={{ width: 48, height: 48, marginRight: -14, border: "none", background: "none", color: C.txtMuted, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}><MoreVertical size={20} aria-hidden="true" /></button>
        </div>
      ))}</Kumpulan>}
      {pilih && (
        <Helaian tajuk={pilih.label} sub={amaranPadam} onTutup={() => setPilih(null)}>
          <Butang varian="bahaya" ikon={Trash2} disabled={memadam} onClick={padam}>{memadam ? "Memadam…" : "Padam bulan ini"}</Butang>
          <Butang varian="sekunder" onClick={() => setPilih(null)}>Batal</Butang>
        </Helaian>
      )}
    </>
  )
}
