import { useEffect, useId, useRef } from "react"
import { X } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { lapisKertas } from "../../constants/langit.js"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"

/** Helaian bawah: satu tempat untuk semua tindakan sesuatu item. Tutup dengan X, latar, Escape atau butang kembali sistem. */
export default function Helaian({ atas, tajuk, sub, onTutup, children }) {
  const { C, langit, resolvedTheme } = useTheme()
  const idTajuk = useId()
  const refAkar = useRef(null)
  const refTutup = useRef(null)
  const refOnTutup = useRef(onTutup)
  useEffect(() => { refOnTutup.current = onTutup })
  useKembaliSistem(true, onTutup)
  useEffect(() => {
    const asal = document.activeElement
    refTutup.current?.focus({ preventScroll: true })
    // Escape menutup dialog paling atas dahulu (cth. Lungsur atau helaian di atasnya)
    const tekan = e => { if (e.key === "Escape" && [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].pop() === refAkar.current) refOnTutup.current() }
    document.addEventListener("keydown", tekan)
    return () => { document.removeEventListener("keydown", tekan); asal?.focus?.({ preventScroll: true }) }
  }, [])
  return (
    <div ref={refAkar} role="dialog" aria-modal="true" aria-labelledby={idTajuk} onClick={onTutup}
      style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(8,18,32,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 600, maxHeight: "89dvh", overflowY: "auto", background: C.card, color: C.txt, borderRadius: "26px 26px 0 0",
        padding: "22px 20px calc(24px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: 16,
        boxShadow: `0 -7px 0 ${lapisKertas(langit, resolvedTheme === "dark")}, 0 -14px 28px rgba(0,0,0,0.35)`,
      }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {atas && <div style={{ fontSize: 15, fontWeight: "700", color: C.navyTxt, marginBottom: 4 }}>{atas}</div>}
            <h2 id={idTajuk} style={{ fontSize: 22, fontWeight: "800", lineHeight: 1.25, overflowWrap: "anywhere" }}>{tajuk}</h2>
            {sub && <div style={{ fontSize: 16, lineHeight: 1.4, color: C.txtMuted, marginTop: 4 }}>{sub}</div>}
          </div>
          <button ref={refTutup} type="button" onClick={onTutup} aria-label="Tutup"
            style={{ width: 44, height: 44, borderRadius: 22, border: "none", background: C.bg, color: C.txt, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
