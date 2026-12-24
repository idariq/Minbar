import { ArrowLeft } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

/** Kepala skrin seragam: tajuk besar, butang kembali bulat (opsyenal) dan `sub` (satu baris kecil, cth. status simpan). */
export default function BarTajuk({ tajuk, sub, onKembali }) {
  const { C } = useTheme()
  return (
    <header style={{ background: C.bg, padding: "18px 20px 10px", display: "flex", alignItems: "center", gap: 14, flexShrink: 0, position: "sticky", top: 0, zIndex: 40 }}>
      {onKembali && (
        <button type="button" onClick={onKembali} aria-label="Kembali" style={{
          width: 48, height: 48, borderRadius: 24, border: `1px solid ${C.border}`, background: C.card, color: C.txt, cursor: "pointer",
          display: "grid", placeItems: "center", flexShrink: 0,
        }}><ArrowLeft size={22} aria-hidden="true" /></button>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 style={{ fontWeight: "800", fontSize: 25, lineHeight: 1.2, letterSpacing: "-0.02em", color: C.txt, overflowWrap: "anywhere" }}>{tajuk}</h1>
        {sub && <div role="status" style={{ fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</div>}
      </div>
    </header>
  )
}
