import { useState } from "react"
import { ChevronDown, ChevronUp, FileText } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { rm } from "../../biro/ringkasan.js"

/** Kad jumlah utama + "Cara dikira", sama dalam aplikasi dan pautan: hijau, atau kuning jika `kurang` (tuntutan atau baki negatif).
 *  `kira` = [[label, RM, tebal?]]. `notaAmaran` = nota berwarna amaran; `butir` = ayat kecil di bawah nota. `dilapor`/`jumlah` dan `pdf` pilihan. */
export default function KadRingkasan({ label, nilai, kurang, nota, butir, notaAmaran = kurang, kira, dilapor, jumlah, pdf }) {
  const { C } = useTheme()
  const [buka, setBuka] = useState(false)
  return (
    <section aria-label={label} style={{ background: kurang ? C.warningLt : C.rona.hijau[0], color: C.txt, margin: "0 -6px", border: "4px solid white", borderRadius: 26, padding: "18px 20px 8px", boxShadow: "0 6px 16px rgba(15,35,64,0.22)" }}>
      <div style={{ fontSize: 16, fontWeight: "700" }}>{label}</div>
      <div style={{ fontSize: 44, fontWeight: "800", letterSpacing: "-0.03em", lineHeight: 1.15, fontVariantNumeric: "tabular-nums", color: kurang ? C.warningTxt : C.rona.hijau[1] }}>{rm(nilai)}</div>
      {nota && <p style={{ margin: "8px 0 0", fontSize: 16, lineHeight: 1.45, fontWeight: "600", color: notaAmaran ? C.warningTxt : C.txt }}>{nota}</p>}
      {butir && <p style={{ margin: "6px 0 0", fontSize: 15, lineHeight: 1.45 }}>{butir}</p>}
      {jumlah != null && <p style={{ marginTop: 6, fontSize: 15, lineHeight: 1.45 }}>{dilapor} daripada {jumlah} kuliah sudah dilaporkan</p>}
      {pdf && <button type="button" onClick={pdf.onClick} disabled={pdf.loading} style={{ width: "100%", minHeight: 52, marginTop: 14, borderRadius: 16, border: "none", background: C.navy, color: "white", fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: pdf.loading ? "wait" : "pointer", opacity: pdf.loading ? 0.75 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }}><FileText size={20} aria-hidden="true" /> {pdf.loading ? "Menjana…" : "Laporan kewangan"}</button>}
      <button type="button" onClick={() => setBuka(v => !v)} aria-expanded={buka} style={{ minHeight: 48, marginTop: 4, padding: 0, border: "none", background: "none", color: C.txt, fontSize: 15, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>Cara dikira {buka ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}</button>
      {buka && (
        <dl style={{ margin: "0 0 12px", display: "grid", gridTemplateColumns: "1fr auto", gap: "8px 12px", fontSize: 15, lineHeight: 1.4 }}>
          {kira.map(([l, n, tebal]) => [<dt key={l} style={{ fontWeight: tebal ? "800" : "500" }}>{l}</dt>, <dd key={`${l}-n`} style={{ margin: 0, textAlign: "right", fontWeight: tebal ? "800" : "600", fontVariantNumeric: "tabular-nums" }}>{rm(n)}</dd>])}
        </dl>
      )}
    </section>
  )
}
