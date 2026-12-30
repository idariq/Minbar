import { lapisKertas } from "../constants/langit.js"
import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react"
import { useTheme } from "./ThemeContext.jsx"
import Butang from "../components/ui/Butang.jsx"

const UiContext = createContext(null)

/** Ganti `window.confirm()` dan `alert()`:
 *    const { sahkan, notis } = useUi()
 *    if (await sahkan({ tajuk, mesej, labelYa: "Padam", bahaya: true })) ...
 *    notis("Gagal simpan: ...")            // ralat (lalai)
 *    notis("Disalin", "ok")                // berjaya
 *    notis("Ini paparan sahaja.", "info")  // makluman */
export function UiProvider({ children }) {
  const { C, langit } = useTheme()
  const [dlg, setDlg] = useState(null)
  const [toast, setToast] = useState(null)
  const dlgRef = useRef(null)
  useEffect(() => { dlgRef.current = dlg }, [dlg])

  const sahkan = useCallback((opsyen) => new Promise((resolve) => {
    dlgRef.current?.resolve(false) // dialog terdahulu (jika ada) dibatalkan
    setDlg({ ...opsyen, resolve })
  }), [])
  const notis = useCallback((mesej, jenis = "ralat") => setToast({ id: Math.random(), mesej, jenis }), [])

  function tutupDlg(jawapan) {
    dlg?.resolve(jawapan)
    setDlg(null)
  }

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.jenis === "ralat" ? 7000 : 3000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (!dlg) return
    const h = (e) => { if (e.key === "Escape") { dlg.resolve(false); setDlg(null) } }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [dlg])

  return (
    <UiContext.Provider value={{ sahkan, notis }}>
      {children}
      {dlg && (
        <div onClick={() => tutupDlg(false)} style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="ui-dlg-tajuk" aria-describedby="ui-dlg-mesej"
            onClick={e => e.stopPropagation()}
            style={{ background: C.card, color: C.txt, borderRadius: 22, padding: 20, width: "100%", maxWidth: 340, boxShadow: `0 0 0 6px ${lapisKertas(langit)}, 0 14px 30px rgba(0,0,0,0.4)` }}>
            <div id="ui-dlg-tajuk" style={{ fontSize: 19, lineHeight: 1.3, fontWeight: "800", marginBottom: 6 }}>{dlg.tajuk || "Pasti?"}</div>
            {dlg.mesej && <div id="ui-dlg-mesej" style={{ fontSize: 16, color: C.txtMuted, lineHeight: 1.5, marginBottom: 16 }}>{dlg.mesej}</div>}
            <div style={{ display: "flex", gap: 10, marginTop: dlg.mesej ? 0 : 14 }}>
              <Butang varian="sekunder" autoFocus onClick={() => tutupDlg(false)}>{dlg.labelBatal || "Batal"}</Butang>
              <Butang varian={dlg.bahaya ? "bahaya" : "utama"} onClick={() => tutupDlg(true)}>{dlg.labelYa || "Ya"}</Butang>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div role={toast.jenis === "ok" ? "status" : "alert"} onClick={() => setToast(null)} style={{
          position: "fixed", left: 12, right: 12, bottom: "calc(16px + var(--ruang-notis, 0px))", zIndex: 10001, maxWidth: 576, margin: "0 auto",
          background: toast.jenis === "ok" ? C.hijauPadat : toast.jenis === "info" ? C.navy : C.danger, color: "white", padding: "14px 18px", borderRadius: 16,
          fontSize: 15, lineHeight: 1.4, fontWeight: "600", boxShadow: C.shadowMd, cursor: "pointer",
        }}>{toast.mesej}</div>
      )}
    </UiContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components -- hook & provider sefail (corak sama ThemeContext)
export function useUi() {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error("useUi mesti digunakan dalam UiProvider")
  return ctx
}
