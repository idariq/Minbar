import { useState } from "react"
import { MoreVertical, Trash2 } from "lucide-react"
import { useTheme } from "../context/ThemeContext.jsx"
import { sekarangMalaysia } from "../biro/waktuSolat.js"
import { Kumpulan } from "./ui/Kumpulan.jsx"
import { BarisPilih } from "./ui/Borang.jsx"
import BorangKataLaluan from "./BorangKataLaluan.jsx"
import { supabase } from "../supabase.js"
import Butang from "./ui/Butang.jsx"
import Helaian from "./ui/Helaian.jsx"

/** Senarai rekod bulan (jadual kuliah / jadual pegawai): tekan untuk buka, ⋮ untuk padam (perlu kata laluan). `onPadam(id)` async.
 *  `jadual` = nama jadual pangkalan data dan `isi(data)` = ringkasan apa yang akan hilang. */
export default function SenaraiBulan({ bulanList, onBuka, onPadam, amaranPadam, jadual, isi }) {
  const { C } = useTheme()
  const [pilih, setPilih] = useState(null)
  const [kandungan, setKandungan] = useState(null) // { id, teks } bulan yang dipilih
  const kini = sekarangMalaysia().iso.slice(0, 7)

  async function bukaPilih(b) {
    setPilih(b); setKandungan(null)
    const { data, error } = await supabase.from(jadual).select("data").eq("id", b.id).maybeSingle()
    setKandungan({ id: b.id, teks: error || !data ? "Isi bulan ini tidak dapat disemak. Semak sambungan internet." : isi(data.data) })
  }
  async function padam() {
    try { await onPadam(pilih.id) } finally { setPilih(null) }
  }

  return (
    <>
      {bulanList.length > 0 && <Kumpulan>{bulanList.map(b => (
        <div key={b.id} style={{ display: "flex", alignItems: "center", borderTop: `1px solid ${C.border}` }}>
          <div className="kumpulan" style={{ flex: 1, minWidth: 0, marginTop: -1 }}>
            <BarisPilih tajuk={b.label} sub={`Dikemas ${new Date(b.dikemas_pada).toLocaleDateString("ms-MY", { day: "numeric", month: "long" })}`} onClick={() => onBuka(b)}
              kanan={b.bulan === kini ? <span style={{ fontSize: 13, fontWeight: "700", padding: "4px 10px", borderRadius: 12, background: C.primaryLt, color: C.navyTxt, flexShrink: 0 }}>Bulan ini</span> : undefined} />
          </div>
          <button type="button" aria-label={`Tindakan ${b.label}`} onClick={() => bukaPilih(b)} style={{ width: 48, height: 48, marginRight: -14, border: "none", background: "none", color: C.txtMuted, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}><MoreVertical size={20} aria-hidden="true" /></button>
        </div>
      ))}</Kumpulan>}
      {pilih && (
        <Helaian tajuk={`Padam ${pilih.label}?`} sub={amaranPadam} onTutup={() => setPilih(null)}>
          <p role="status" style={{ margin: 0, padding: "12px 14px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 16, fontWeight: "700", lineHeight: 1.45 }}>{kandungan?.id === pilih.id ? kandungan.teks : "Menyemak isi bulan ini…"}</p>
          <BorangKataLaluan label="Padam bulan ini" sibuk="Memadam…" varian="bahaya" ikon={Trash2} onSah={padam} />
          <Butang varian="sekunder" onClick={() => setPilih(null)}>Batal</Butang>
        </Helaian>
      )}
    </>
  )
}
