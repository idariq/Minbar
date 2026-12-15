import { useState } from "react"
import { ChevronDown, ChevronRight, FileText } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

/** Kad ringkasan kewangan bulan (dikongsi tab Laporan admin & paparan bendahari).
 *  `pdf`: { onClick, loading } (pilihan) — papar butang Laporan PDF dalam kad. */
export default function RingkasanKewangan({ baki, bakiLaluTotal, totalAgihan, totalDibayar, totalGanjak, dilapor, jumlah, pdf }) {
  const { C } = useTheme()
  const [kiraBuka, setKiraBuka] = useState(false)
  const tersedia = bakiLaluTotal + totalAgihan
  const peratus = tersedia > 0 ? Math.max(0, Math.min(100, Math.round(totalDibayar / tersedia * 100))) : 0
  const belum = jumlah - dilapor
  return (
          <div style={{ background: `linear-gradient(135deg, ${C.navyDk}, ${C.navy})`, borderRadius: 12, padding: "14px 16px", marginBottom: 12, color: "white" }}>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)" }}>Baki akhir</div>
            <div style={{ fontSize: 28, fontWeight: "800", lineHeight: 1.2, color: baki >= 0 ? "white" : C.dangerLt }}>RM {baki}</div>
            <div role="progressbar" aria-label="Dibayar berbanding tersedia" aria-valuenow={peratus} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,0.2)", margin: "10px 0 6px", overflow: "hidden" }}>
              <div style={{ width: `${peratus}%`, height: "100%", background: C.gold, borderRadius: 4 }} />
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.85)" }}>Dibayar RM {totalDibayar} daripada RM {tersedia} tersedia</div>
            <div style={{ fontSize: 13, fontWeight: "700", marginTop: 8 }}>{dilapor}/{jumlah} slot dilaporkan{belum > 0 ? ` · ${belum} belum` : " ✓"}</div>
            {pdf && (
            <button onClick={pdf.onClick} disabled={pdf.loading} style={{ minHeight: 44, width: "100%", marginTop: 10, borderRadius: 10, border: "1px solid rgba(255,255,255,0.45)", background: "rgba(255,255,255,0.12)", color: "white", cursor: pdf.loading ? "wait" : "pointer", fontSize: 13, fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "inherit" }}>
              <FileText size={16} /> {pdf.loading ? "Menjana..." : "Laporan PDF"}
            </button>
            )}
            <button onClick={() => setKiraBuka(v => !v)} aria-expanded={kiraBuka} style={{ minHeight: 40, marginTop: 6, padding: 0, background: "none", border: "none", color: C.gold, cursor: "pointer", fontSize: 12, fontWeight: "700", display: "flex", alignItems: "center", gap: 4 }}>
              {kiraBuka ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Lihat pengiraan
            </button>
            {kiraBuka && (
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.25)", paddingTop: 8, fontSize: 12, display: "grid", gridTemplateColumns: "1fr auto", rowGap: 4, columnGap: 12 }}>
                <span>Baki anjakan bulan lalu</span><span style={{ textAlign: "right" }}>+ RM {bakiLaluTotal}</span>
                <span>Agihan bendahari</span><span style={{ textAlign: "right" }}>+ RM {totalAgihan}</span>
                <b>Tersedia</b><b style={{ textAlign: "right" }}>RM {tersedia}</b>
                <span>Dibayar</span><span style={{ textAlign: "right" }}>− RM {totalDibayar}</span>
                <b>Baki akhir</b><b style={{ textAlign: "right" }}>RM {baki}</b>
                <span style={{ color: "rgba(255,255,255,0.7)" }}>Ditangguh (akan dianjak)</span><span style={{ textAlign: "right", color: "rgba(255,255,255,0.7)" }}>RM {totalGanjak}</span>
              </div>
            )}
          </div>

  )
}
