import { useId } from "react"
import { ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

/** Medan berlabel untuk kawalan yang bukan <input> biasa (cth. Lungsur). */
export function Baris({ label, petunjuk, children }) {
  const { C } = useTheme()
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 14, fontWeight: "700", color: C.txt, marginBottom: 5 }}>{label}</div>
      {children}
      {petunjuk && <div style={{ fontSize: 13, color: C.txtMuted, marginTop: 4, lineHeight: 1.4 }}>{petunjuk}</div>}
    </div>
  )
}

/** Kotak semak berlabel, boleh ditekan pada seluruh baris. */
export function Tanda({ label, nilai, onUbah }) {
  const { C } = useTheme()
  const id = useId()
  return (
    <label htmlFor={id} style={{ minHeight: 48, display: "flex", alignItems: "center", gap: 12, fontSize: 15, lineHeight: 1.35, color: C.txt, cursor: "pointer" }}>
      <input id={id} type="checkbox" checked={!!nilai} onChange={e => onUbah(e.target.checked)} style={{ width: 24, height: 24, flexShrink: 0, accentColor: C.navy }} />
      {label}
    </label>
  )
}

/** Baris senarai yang boleh ditekan: `kiri` (pilihan), tajuk, `sub`, `kanan` (lalai: anak panah). */
export function BarisPilih({ kiri, tajuk, sub, kanan, onClick, ...sifat }) {
  const { C } = useTheme()
  return (
    <button type="button" onClick={onClick} {...sifat} style={{ width: "100%", minHeight: 64, display: "flex", alignItems: "center", gap: 12, padding: "11px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
      {kiri}
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3 }}>{tajuk}</span>
        {sub && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</span>}
      </span>
      {kanan ?? <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />}
    </button>
  )
}
