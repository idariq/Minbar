import { useTheme } from "../../context/ThemeContext.jsx"
import { SASARAN_SENTUH } from "../../constants/theme.js"

const SAIZ = {
  md: { padding: "11px 16px", fontSize: 14, borderRadius: 12, gap: 8, minHeight: SASARAN_SENTUH },
  sm: { padding: "7px 12px", fontSize: 12, borderRadius: 10, gap: 6, minHeight: 36 },
}

function gayaVarian(varian, C, gelap) {
  switch (varian) {
    case "sekunder": return { background: "transparent", border: `1.5px solid ${C.border}`, color: C.txt }
    case "hantu": return { background: "transparent", border: "none", color: C.primary }
    case "bahaya": return { background: C.danger, border: "none", color: gelap ? "#2a0a0a" : "white" } // teks gelap di atas merah cerah (kontras mod gelap)
    case "bahayaHalus": return { background: C.dangerLt, border: `1.5px solid ${C.danger}55`, color: C.danger }
    default: return { background: C.navy, border: "none", color: "white" } // "utama" — navy jenama Minbar
  }
}

/** Butang seragam. `varian`: utama | sekunder | hantu | bahaya | bahayaHalus. `saiz`: md | sm.
 *  `ikon`: komponen ikon Lucide (opsyenal). `penuh` (lalai true) = lebar penuh. */
export default function Butang({ varian = "utama", saiz = "md", ikon: Ikon, penuh = true, disabled, children, style, ...rest }) {
  const { C, resolvedTheme } = useTheme()
  const s = SAIZ[saiz] || SAIZ.md
  return (
    <button
      type="button"
      disabled={disabled}
      style={{
        display: "flex", alignItems: "center", justifyContent: "center", gap: s.gap,
        width: penuh ? "100%" : "auto", padding: s.padding, fontSize: s.fontSize,
        borderRadius: s.borderRadius, minHeight: s.minHeight, fontWeight: "700",
        cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.55 : 1,
        ...gayaVarian(varian, C, resolvedTheme === "dark"), ...style,
      }}
      {...rest}>
      {Ikon && <Ikon size={s.fontSize + 3} aria-hidden="true" />}
      {children}
    </button>
  )
}
