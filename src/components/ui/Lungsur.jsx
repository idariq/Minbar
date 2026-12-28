import { lapisKertas } from "../../constants/langit.js"
import { useEffect, useId, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

/** Pilihan lungsur seragam (corak sama Idariq) — GANTIKAN <select> asli yang ikut gaya pelayar/OS.
 *  Pemicu = butang gaya medan; pilihan dibuka dalam modal tengah (bukan bottom-sheet) dengan baris
 *  besar (>=48px) & tanda semak pada nilai terpilih.
 *  `pilihan`: [{ nilai, label }] ATAU senarai string. `onUbah(nilai)` dipanggil bila pilihan BERUBAH.
 *  `kosong`: teks bila nilai tiada dalam senarai. `tajuk`: tajuk modal (lalai = `label`).
 *  `bebas`: benarkan teks sendiri (gantikan <input list=…>/<datalist> asli) — kotak cari sentiasa ada & terus fokus,
 *  baris "Guna “teks”" ditawarkan bila tiada padanan tepat, dan "Kosongkan" bila ada nilai.
 *  `penuh`: nilai panjang dibalut ke baris berikutnya, bukan dipotong. */
export default function Lungsur({ nilai, onUbah, pilihan, kosong = "Sila pilih…", label, tajuk, disabled = false, cari = false, bebas = false, penuh = false, style, ...sifat }) {
  const { C, langit } = useTheme()
  const [buka, setBuka] = useState(false)
  const [q, setQ] = useState("")
  const idTajuk = useId()
  const senarai = pilihan.map(p => (typeof p === "object" && p !== null ? p : { nilai: p, label: String(p) }))
  const adaCari = cari || bebas
  const qBersih = q.trim()
  const adaPadananTepat = senarai.some(p => p.label.toLowerCase() === qBersih.toLowerCase())
  const dilihat = adaCari && qBersih ? senarai.filter(p => p.label.toLowerCase().includes(q.trim().toLowerCase())) : senarai
  const terpilih = senarai.find(p => String(p.nilai) === String(nilai ?? "")) || (bebas && String(nilai ?? "").trim() ? { nilai, label: String(nilai) } : null)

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
          width: "100%", minHeight: 50, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, textAlign: "left",
          padding: "10px 14px", borderRadius: 14, border: `1px solid ${C.medanTepi}`, background: C.medan, color: terpilih ? C.txt : C.txtMuted,
          fontSize: 16, fontFamily: "inherit", boxSizing: "border-box", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.6 : 1, ...style,
        }}>
        <span style={{ flex: 1, minWidth: 0, ...(penuh ? { lineHeight: 1.35, overflowWrap: "anywhere" } : { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) }}>{terpilih ? terpilih.label : kosong}</span>
        <ChevronDown size={16} color={C.txtMuted} style={{ flexShrink: 0 }} aria-hidden="true" />
      </button>
      {buka && (
        <div role="dialog" aria-modal="true" aria-labelledby={idTajuk} onClick={() => setBuka(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 20200, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px" }}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: C.card, borderRadius: 24, width: "100%", maxWidth: 360, maxHeight: "72vh", display: "flex", flexDirection: "column", boxShadow: `0 0 0 6px ${lapisKertas(langit)}, 0 14px 30px rgba(0,0,0,0.4)`, overflow: "hidden" }}>
            <div id={idTajuk} style={{ fontSize: 19, lineHeight: 1.3, fontWeight: "800", color: C.txt, padding: "20px 20px 12px" }}>{tajuk || label || "Pilih"}</div>
            {adaCari && <div style={{ padding: "0 14px 8px" }}><input value={q} onChange={e => setQ(e.target.value)} autoFocus={bebas} onKeyDown={e => { if (bebas && e.key === "Enter" && qBersih) { e.preventDefault(); pilih(dilihat.find(p => p.label.toLowerCase() === qBersih.toLowerCase())?.nilai ?? qBersih) } }} placeholder={bebas ? "Cari atau taip sendiri…" : "Cari…"} aria-label="Cari" style={{ width: "100%", boxSizing: "border-box", minHeight: 48, padding: "8px 12px", borderRadius: 10, border: `1px solid ${C.medanTepi}`, background: C.medan, color: C.txt, fontSize: 16, fontFamily: "inherit" }} /></div>}
            <div role="listbox" style={{ overflowY: "auto", padding: "0 8px 10px" }}>
              {bebas && qBersih && !adaPadananTepat && (
                <button type="button" role="option" aria-selected="false" onClick={() => pilih(qBersih)}
                  style={{ width: "100%", minHeight: 52, display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: `1px dashed ${C.navyTxt}60`, borderRadius: 12, marginBottom: 4, background: "transparent", color: C.navyTxt, fontSize: 16, fontWeight: "700", fontFamily: "inherit", textAlign: "left", cursor: "pointer", lineHeight: 1.4 }}>
                  Guna “{qBersih}”
                </button>
              )}
              {dilihat.map(p => {
                const aktif = String(p.nilai) === String(nilai ?? "")
                return (
                  <button key={String(p.nilai)} type="button" role="option" aria-selected={aktif} onClick={() => pilih(p.nilai)}
                    style={{ width: "100%", minHeight: 52, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 12px", border: "none", borderRadius: 12,
                      background: aktif ? C.primaryLt : "transparent", color: aktif ? C.navyTxt : C.txt, fontSize: 16, fontWeight: aktif ? "700" : "500", fontFamily: "inherit", textAlign: "left", cursor: "pointer", lineHeight: 1.4 }}>
                    <span>{p.label}</span>
                    {aktif && <Check size={18} style={{ flexShrink: 0 }} aria-hidden="true" />}
                  </button>
                )
              })}
              {bebas && !qBersih && String(nilai ?? "").trim() && (
                <button type="button" onClick={() => pilih("")} style={{ width: "100%", minHeight: 44, padding: "8px 12px", border: "none", borderRadius: 12, background: "transparent", color: C.danger, fontSize: 15, fontWeight: "600", fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>Kosongkan</button>
              )}
              {dilihat.length === 0 && !bebas && <div style={{ padding: "14px 12px", fontSize: 15, color: C.txtMuted }}>Tiada padanan.</div>}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
