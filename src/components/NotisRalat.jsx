import { useEffect } from "react"
import { useTheme } from "../context/ThemeContext.jsx"

/** Notis ralat ringkas di bawah skrin (hilang sendiri). Ganti `alert()` untuk laluan baharu. */
export default function NotisRalat({ mesej, onTutup, ms = 6000 }) {
  const { C } = useTheme()
  useEffect(() => {
    if (!mesej) return
    const t = setTimeout(onTutup, ms)
    return () => clearTimeout(t)
  }, [mesej, onTutup, ms])
  if (!mesej) return null
  return (
    <div role="alert" onClick={onTutup} style={{
      position: "fixed", left: 12, right: 12, bottom: 16, zIndex: 9999, maxWidth: 576, margin: "0 auto",
      background: C.danger, color: "white", padding: "12px 14px", borderRadius: 12, fontSize: 13, fontWeight: "600",
      boxShadow: C.shadowMd, cursor: "pointer",
    }}>{mesej}</div>
  )
}
