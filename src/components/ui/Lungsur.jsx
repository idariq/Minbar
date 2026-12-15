import { useEffect, useId, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

/** Pilihan lungsur seragam (corak sama Idariq) — GANTIKAN <select> asli yang ikut gaya pelayar/OS.
 *  Pemicu = butang gaya medan; pilihan dibuka dalam modal tengah (bukan bottom-sheet) dengan baris
 *  besar (>=48px) & tanda semak pada nilai terpilih.
 *  `pilihan`: [{ nilai, label }] ATAU senarai string. `onUbah(nilai)` dipanggil bila pilihan BERUBAH.
 *  `kosong`: teks bila nilai tiada dalam senarai. `tajuk`: tajuk modal (lalai = `label`). */
export default function Lungsur({ nilai, onUbah, pilihan, kosong = "Sila pilih…", label, tajuk, disabled = false, cari = false, style, ...sifat }) {
  const { C } = useTheme()
  const [buka, setBuka] = useState(false)
  const [q, setQ] = useState("")
  const idTajuk = useId()
  const senarai = pilihan.map(p => (typeof p === "object" && p !== null ? p : { nilai: p, label: String(p) }))
  const dilihat = cari && q.trim() ? senarai.filter(p => p.label.toLowerCase().includes(q.trim().toLowerCase())) : senarai
  const terpilih = senarai.find(p => String(p.nilai) === String(nilai ?? ""))

  useEffect(() => {
    if (!buka) return undefined
    const tekan = e => { if (e.key === "Escape") setBuka(false) }
    document.addEventListener("keydown", tekan)
    return () => document.removeEventListener("keydown", tekan)
  }, [buka])

  function pilih(n) {
    setBuka(false)
    if (String(n) !== String(nilai ?? "")) onUbah(n)
  }

  return (
    <>
      <button type="button" disabled={disabled} onClick={() => { setQ(""); setBuka(true) }} aria-haspopup="dialog" aria-expanded={buka} aria-label={label}
        {...sifat}
        style={{
          width: "100%", minHeight: 40, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, textAlign: "left",
          padding: "8px 12px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, color: terpilih ? C.txt : C.txtMuted,
          fontSize: 13, fontFamily: "inherit", boxSizing: "border-box", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.6 : 1, ...style,
        }}>
        <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{terpilih ? terpilih.label : kosong}</span>
        <ChevronDown size={16} color={C.txtMuted} style={{ flexShrink: 0 }} aria-hidden="true" />
      </button>
      {buka && (
        <div role="dialog" aria-modal="true" aria-labelledby={idTajuk} onClick={() => setBuka(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 20200, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px" }}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: C.card, borderRadius: 20, width: "100%", maxWidth: 360, maxHeight: "72vh", display: "flex", flexDirection: "column", boxShadow: "0 8px 32px rgba(0,0,0,0.2)", overflow: "hidden" }}>
            <div id={idTajuk} style={{ fontSize: 16, fontWeight: "800", color: C.txt, padding: "18px 18px 10px" }}>{tajuk || label || "Pilih"}</div>
            {cari && <div style={{ padding: "0 14px 8px" }}><input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari…" aria-label="Cari" style={{ width: "100%", boxSizing: "border-box", minHeight: 40, padding: "8px 12px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.bg, color: C.txt, fontSize: 14, fontFamily: "inherit" }} /></div>}
            <div role="listbox" style={{ overflowY: "auto", padding: "0 8px 10px" }}>
              {dilihat.map(p => {
                const aktif = String(p.nilai) === String(nilai ?? "")
                return (
                  <button key={String(p.nilai)} type="button" role="option" aria-selected={aktif} onClick={() => pilih(p.nilai)}
                    style={{ width: "100%", minHeight: 48, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 12px", border: "none", borderRadius: 12,
                      background: aktif ? C.primaryLt : "transparent", color: aktif ? C.navyTxt : C.txt, fontSize: 14, fontWeight: aktif ? "700" : "500", fontFamily: "inherit", textAlign: "left", cursor: "pointer", lineHeight: 1.4 }}>
                    <span>{p.label}</span>
                    {aktif && <Check size={18} style={{ flexShrink: 0 }} aria-hidden="true" />}
                  </button>
                )
              })}
              {dilihat.length === 0 && <div style={{ padding: "14px 12px", fontSize: 13, color: C.txtMuted }}>Tiada padanan.</div>}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
