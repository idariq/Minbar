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
      {label && <label htmlFor={id} style={{ display: "block", fontSize: 13, fontWeight: "700", color: C.txt, marginBottom: 5 }}>{label}</label>}
      <Kawalan
        id={id}
        aria-invalid={ralat ? true : undefined}
        aria-describedby={ralat ? `${id}-r` : petunjuk ? `${id}-p` : undefined}
        {...sifat}
        style={{
          width: "100%", padding: "11px 14px", minHeight: textarea ? 72 : 46, borderRadius: 10, fontSize: 14,
          border: `1px solid ${ralat ? C.danger : C.border}`, background: C.bg, color: C.txt, fontFamily: "inherit",
          ...(textarea ? { resize: "vertical" } : {}), ...style,
        }}
      />
      {petunjuk && !ralat && <div id={`${id}-p`} style={{ fontSize: 11.5, color: C.txtMuted, marginTop: 4, lineHeight: 1.5 }}>{petunjuk}</div>}
      {ralat && <div id={`${id}-r`} role="alert" style={{ fontSize: 12, color: C.danger, marginTop: 4, fontWeight: "600" }}>{ralat}</div>}
    </div>
  )
}
