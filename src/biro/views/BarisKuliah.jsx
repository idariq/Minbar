import { ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useKini } from "../../hooks/useKini.js"
import { gantiSelesai } from "../slot.js"
import { LencanaStatus, LencanaWaktu } from "../../components/ui/Kumpulan.jsx"

/** Satu baris kuliah: waktu, nama, pengisian dan status. `atas` = tarikh (bila senarai tidak dikumpulkan ikut hari). */
export default function BarisKuliah({ slot, iso, atas, tajuk, sub, onClick }) {
  const { C } = useTheme()
  const kini = useKini()
  const status = slot.ditangguhJadual ? "Tangguh" : slot.status
  return (
    <button type="button" onClick={onClick} style={{ width: "100%", minHeight: 68, padding: "12px 0", display: "flex", alignItems: "center", gap: 12, border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
      <LencanaWaktu waktu={slot.waktu} />
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        {atas && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted }}>{atas}</span>}
        <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3, color: tajuk === "Belum ada penceramah" ? C.warningTxt : C.txt }}>{tajuk}</span>
        {sub && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</span>}
        {slot.muslimat && <span style={{ display: "block", fontSize: 14, fontWeight: "600", color: C.rona.ungu[1], marginTop: 2 }}>Kuliah Muslimat</span>}
      </span>
      {status ? <LencanaStatus status={status} selesai={gantiSelesai(slot, iso, kini)} />
          : <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />}
    </button>
  )
}
