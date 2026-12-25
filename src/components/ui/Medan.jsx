import { useId } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"

/** Medan borang seragam: <label> terikat (htmlFor) + input/textarea + petunjuk + ralat (role="alert").
 *  `textarea` = kawasan teks. Prop lain disalur ke input (type, value, onChange, autoComplete…). */
export default function Medan({ label, petunjuk, ralat, textarea = false, jarak = 12, style, ...sifat }) {
  const { C } = useTheme()
  const id = useId()
  const Kawalan = textarea ? "textarea" : "input"
  return (
    <div style={{ marginBottom: jarak }}>
      {label && <label htmlFor={id} style={{ display: "block", fontSize: 14, lineHeight: "20px", fontWeight: "700", color: C.txt, marginBottom: 5 }}>{label}</label>}
      <Kawalan
        id={id}
        aria-invalid={ralat ? true : undefined}
        aria-describedby={ralat ? `${id}-r` : petunjuk ? `${id}-p` : undefined}
        {...sifat}
        style={{
          width: "100%", padding: "11px 14px", minHeight: textarea ? 84 : 50, borderRadius: 14, fontSize: 16,
          border: `1px solid ${ralat ? C.danger : C.medanTepi}`, background: C.medan, color: C.txt, fontFamily: "inherit",
          ...(textarea ? { resize: "vertical" } : {}), ...style,
        }}
      />
      {petunjuk && !ralat && <div id={`${id}-p`} style={{ fontSize: 14, color: C.txtMuted, marginTop: 4, lineHeight: 1.5 }}>{petunjuk}</div>}
      {ralat && <div id={`${id}-r`} role="alert" style={{ fontSize: 14, color: C.danger, marginTop: 4, fontWeight: "600" }}>{ralat}</div>}
    </div>
  )
}
