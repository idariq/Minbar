import { Check, ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

/** Satu baris kuliah: waktu, nama, pengisian dan status. `atas` = tarikh (bila senarai tidak dikumpulkan ikut hari). */
export default function BarisKuliah({ slot, atas, tajuk, sub, onClick }) {
  const { C } = useTheme()
  const status = slot.ditangguhJadual ? "Tangguh" : slot.status
  return (
    <button type="button" onClick={onClick} style={{ width: "100%", minHeight: 68, padding: "12px 0", display: "flex", alignItems: "center", gap: 12, border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
      <span style={{ width: 66, flexShrink: 0, fontSize: 15, fontWeight: "700", color: C.navyTxt }}>{slot.waktu}</span>
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        {atas && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted }}>{atas}</span>}
        <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3 }}>{tajuk}</span>
        {sub && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</span>}
        {slot.muslimat && <span style={{ display: "block", fontSize: 14, fontWeight: "600", color: C.purple, marginTop: 2 }}>Kuliah Muslimat</span>}
      </span>
      {status === "Hadir" ? <Check size={22} strokeWidth={2.6} color={C.greenTxt} role="img" aria-label="Hadir" style={{ flexShrink: 0 }} />
        : status ? <span style={{ fontSize: 13, fontWeight: "700", padding: "4px 10px", borderRadius: 12, background: C.warningLt, color: C.warningTxt, flexShrink: 0 }}>{status}</span>
          : <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />}
    </button>
  )
}
