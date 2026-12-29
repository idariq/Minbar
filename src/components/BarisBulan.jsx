import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { useTheme } from "../context/ThemeContext.jsx"

/** Baris tukar bulan, sama dalam Kuliah, Pegawai dan Bendahari: ‹ bulan sebelum, nama bulan (senarai semua bulan), bulan berikut ›.
 *  `sebelah(arah)` memulangkan rekod bulan di sebelah atau undefined; anak panahnya dimalapkan jika tiada. */
export default function BarisBulan({ label, sebelah, onTukar, onSenarai, style }) {
  const { C } = useTheme()
  const anak = (arah, nama, Ikon) => {
    const b = sebelah(arah)
    return <button type="button" disabled={!b} onClick={() => onTukar(b)} aria-label={nama} style={{ width: 44, height: 44, borderRadius: 22, border: `1px solid ${C.border}`, background: C.card, color: C.txt, cursor: b ? "pointer" : "default", opacity: b ? 1 : 0.35, display: "grid", placeItems: "center", flexShrink: 0 }}><Ikon size={22} aria-hidden="true" /></button>
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", maxWidth: 560, boxSizing: "border-box", flexShrink: 0, ...style }}>
      {anak(-1, "Bulan sebelum", ChevronLeft)}
      <button type="button" onClick={onSenarai} style={{ flex: 1, minWidth: 0, minHeight: 46, border: "none", background: "none", padding: 0, color: C.txt, fontSize: 17, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>{label}<ChevronDown size={18} color={C.txtMuted} aria-label="Pilih bulan" /></button>
      {anak(1, "Bulan berikut", ChevronRight)}
    </div>
  )
}
