import { useEffect, useId, useRef } from "react"
import { X } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { lapisKertas } from "../../constants/langit.js"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"

/** Helaian di tengah skrin (corak sama Idariq): satu tempat untuk semua tindakan sesuatu item.
 *  Tajuk dan X sentiasa nampak; hanya isinya yang ditatal. Tutup dengan X, latar, Escape atau butang kembali sistem. */
export default function Helaian({ atas, tajuk, sub, onTutup, children }) {
  const { C, langit } = useTheme()
  const idTajuk = useId()
  const refAkar = useRef(null)
  const refTutup = useRef(null)
  const refOnTutup = useRef(onTutup)
  useEffect(() => { refOnTutup.current = onTutup })
  useKembaliSistem(true, onTutup)
  useEffect(() => {
    const asal = document.activeElement
    refTutup.current?.focus({ preventScroll: true })
    // Escape menutup dialog paling atas dahulu (cth. Lungsur atau helaian di atasnya); kekunci yang sama tidak menutup soalan "Buang perubahan?" yang baru dibuka
    const tekan = e => { if (e.key === "Escape" && [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].pop() === refAkar.current) { e.stopPropagation(); refOnTutup.current() } }
    document.addEventListener("keydown", tekan)
    return () => { document.removeEventListener("keydown", tekan); asal?.focus?.({ preventScroll: true }) }
  }, [])
  return (
    <div ref={refAkar} role="dialog" aria-modal="true" aria-labelledby={idTajuk} onClick={onTutup}
      style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(8,18,32,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: "calc(16px + var(--jalur-atas, 0px) + env(safe-area-inset-top)) 20px calc(16px + env(safe-area-inset-bottom))" }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 460, maxHeight: "100%", boxSizing: "border-box", background: C.card, color: C.txt, borderRadius: 26, display: "flex", flexDirection: "column",
        boxShadow: `0 0 0 6px ${lapisKertas(langit)}, 0 16px 40px rgba(0,0,0,0.35)`,
      }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "20px 20px 14px", flexShrink: 0 }}>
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
        <div style={{ minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: "2px 20px 22px", display: "flex", flexDirection: "column", gap: 16 }}>{children}</div>
      </div>
    </div>
  )
}
