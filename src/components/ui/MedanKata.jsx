import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Medan from "./Medan.jsx"

/** Medan kata laluan dengan butang tunjuk/sembunyi. Prop lain sama seperti Medan. */
export default function MedanKata({ label = "Kata laluan", ...sifat }) {
  const { C } = useTheme()
  const [tunjuk, setTunjuk] = useState(false)
  return (
    <div style={{ position: "relative" }}>
      <Medan label={label} type={tunjuk ? "text" : "password"} autoComplete="current-password" jarak={16} {...sifat} style={{ paddingRight: 54, minHeight: 52, fontSize: 16, borderRadius: 14 }} />
      <button type="button" onClick={() => setTunjuk(v => !v)} aria-label={`${tunjuk ? "Sembunyikan" : "Tunjukkan"} ${label.toLowerCase()}`}
        style={{ position: "absolute", right: 4, top: 25, width: 48, height: 52, background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "grid", placeItems: "center" }}>
        {tunjuk ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </div>
  )
}
