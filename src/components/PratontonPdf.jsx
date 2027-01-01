import { useState } from "react"
import { Download, ExternalLink, X } from "lucide-react"
import { LatarLangit } from "./ui/Langit.jsx"
import { namaUnik } from "../muatTurun.js"
import { useTheme } from "../context/ThemeContext.jsx"

/** Pratonton PDF skrin penuh dengan zum dan muat turun. `dok` = { url, namaFail, pages, ralatPratonton? }. */
export default function PratontonPdf({ dok, tajuk = "Pratonton", onTutup }) {
  const { C } = useTheme()
  const [zum, setZum] = useState(1)
  const tutup = () => { URL.revokeObjectURL(dok.url); onTutup() }
  const bulat = { width: 48, height: 48, borderRadius: 24, border: "none", background: "rgba(10,24,48,0.88)", color: "white", fontSize: 24, fontWeight: "700", lineHeight: 1, cursor: "pointer" }
  const ralat = dok.ralatPratonton || !dok.pages?.length
  return (
    <div role="dialog" aria-modal="true" aria-label={tajuk} style={{ position: "fixed", inset: 0, zIndex: 20000, background: C.navyDk, color: "white", display: "flex", flexDirection: "column" }}>
      <LatarLangit nipis />
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, padding: "10px 12px 10px 20px", flexShrink: 0 }}>
        <h2 style={{ flex: 1, fontSize: 19, fontWeight: "800", lineHeight: 1.3 }}>{tajuk}</h2>
        <button type="button" aria-label="Tutup pratonton" onClick={tutup} style={{ width: 48, height: 48, border: "none", background: "none", color: "white", cursor: "pointer", display: "grid", placeItems: "center" }}><X size={24} aria-hidden="true" /></button>
      </div>
      <div style={{ flex: 1, position: "relative", minHeight: 0, display: "flex" }}>
        <div style={{ flex: 1, overflow: "auto", background: C.netral, padding: 8 }}>
          {ralat ? <div style={{ padding: "48px 24px", textAlign: "center", fontSize: 16, lineHeight: 1.5, color: "#0f172a" }}>
            <p style={{ margin: 0 }}>Pratonton tidak dapat dipaparkan di sini, tetapi dokumen sudah sedia.</p>
            <a href={dok.url} target="_blank" rel="noopener" style={{ minHeight: 52, marginTop: 20, padding: "0 22px", borderRadius: 16, background: "white", color: C.navy, fontWeight: "700", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 9 }}><ExternalLink size={20} aria-hidden="true" /> Buka dokumen</a>
          </div> : (
            <div style={{ width: `${zum * 100}%`, display: "flex", flexDirection: "column", gap: 10 }}>
              {dok.pages.map((src, i) => <img key={i} src={src} alt={`Halaman ${i + 1}`} style={{ width: "100%", height: "auto", display: "block", background: "#fff" }} />)}
            </div>
          )}
        </div>
        {!ralat && (
          <div style={{ position: "absolute", right: 14, bottom: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <button type="button" aria-label="Zum masuk" onClick={() => setZum(z => Math.min(4, z + 0.5))} style={bulat}>+</button>
            <button type="button" aria-label="Zum keluar" onClick={() => setZum(z => Math.max(1, z - 0.5))} style={bulat}>−</button>
          </div>
        )}
      </div>
      <div style={{ position: "relative", padding: "12px 20px calc(12px + env(safe-area-inset-bottom))", flexShrink: 0 }}>
        <a href={dok.url} download={dok.namaFail} onClick={e => { e.currentTarget.download = namaUnik(dok.namaFail) }} style={{ minHeight: 52, borderRadius: 16, background: "white", color: C.navy, fontSize: 16, fontWeight: "700", textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }}><Download size={20} aria-hidden="true" /> Muat turun</a>
      </div>
    </div>
  )
}
