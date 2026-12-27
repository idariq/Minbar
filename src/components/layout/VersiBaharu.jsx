import { useState } from "react"
import { X } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useVersiBaharu } from "../../hooks/useVersiBaharu.js"
import { RUANG_NAV } from "../../constants/layout.js"

/** Bar "Versi baharu sudah sedia" di atas bar navigasi; dimuat semula hanya apabila pengguna menekan butang. */
export default function VersiBaharu() {
  const { C } = useTheme()
  const baharu = useVersiBaharu()
  const [tutup, setTutup] = useState(false)
  if (!baharu || tutup) return null
  return (
    <div role="status" style={{ position: "fixed", left: 12, right: 12, bottom: `calc(max(${RUANG_NAV}, var(--ruang-notis, 0px)) + 10px)`, zIndex: 90, maxWidth: 520, margin: "0 auto", display: "flex", alignItems: "center", gap: 8, padding: "8px 6px 8px 16px", borderRadius: 18, background: C.card, color: C.txt, border: `1px solid ${C.border}`, boxShadow: "0 6px 18px rgba(0,0,0,0.3)" }}>
      <span style={{ flex: 1, fontSize: 15, fontWeight: "600", lineHeight: 1.35 }}>Versi baharu sudah sedia.</span>
      <button type="button" onClick={() => window.location.reload()} style={{ minHeight: 46, padding: "0 16px", border: "none", borderRadius: 14, background: C.hijauPadat, color: "white", fontSize: 15, fontWeight: "700", fontFamily: "inherit", cursor: "pointer" }}>Kemas kini</button>
      <button type="button" aria-label="Nanti" onClick={() => setTutup(true)} style={{ width: 46, height: 46, border: "none", background: "none", color: C.txtMuted, display: "grid", placeItems: "center", cursor: "pointer" }}><X size={20} aria-hidden="true" /></button>
    </div>
  )
}
