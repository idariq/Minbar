import { useState } from "react"
import { ChevronDown, ChevronRight, FileText } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { formatTarikh } from "../../biro/tarikh.js"

/** Kad ringkasan lejar tunai (tab Laporan admin & paparan bendahari).
 *  `lejar` = hasil kiraLejar; `ramalan` (pilihan, admin sahaja) = hasil ramalLejar; `pdf` = { onClick, loading } (pilihan). */
export default function RingkasanLejar({ lejar, ramalan, dilapor, jumlah, pdf }) {
  const { C } = useTheme()
  const [kiraBuka, setKiraBuka] = useState(false)
  const belum = jumlah - dilapor
  const berhutang = lejar.tuntutanAkhir > 0
  const ramalTeks = (() => {
    if (!ramalan || !ramalan.ada) return null
    if (berhutang) return null
    if (ramalan.semua) return "Wang mencukupi untuk semua slot yang belum dilaporkan."
    if (!ramalan.cukupSehingga) return "Wang tidak cukup untuk slot seterusnya."
    const s = ramalan.cukupSehingga
    return `Wang cukup sehingga ${s.hari} ${formatTarikh(s.tarikh)} (${s.waktu}).`
  })()
  return (
    <div style={{ background: `linear-gradient(135deg, ${C.navyDk}, ${C.navy})`, borderRadius: 12, padding: "14px 16px", marginBottom: 12, color: "white" }}>
      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)" }}>Duit di tangan</div>
      <div style={{ fontSize: 28, fontWeight: "800", lineHeight: 1.2 }}>RM {lejar.bakiAkhir}</div>
      {berhutang && (
        <div style={{ marginTop: 8, padding: "8px 10px", borderRadius: 8, background: "rgba(251,191,36,0.18)", border: "1px solid rgba(251,191,36,0.55)" }}>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.85)" }}>Tuntutan kepada bendahari (bayar dahulu)</div>
          <div style={{ fontSize: 20, fontWeight: "800", color: "#fcd34d" }}>RM {lejar.tuntutanAkhir}</div>
        </div>
      )}
      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.85)", marginTop: 8 }}>Diterima RM {lejar.totalTerima} · Dibayar RM {lejar.totalDibayar}</div>
      {ramalTeks && <div style={{ fontSize: 12, color: C.gold, fontWeight: "700", marginTop: 6 }}>{ramalTeks}</div>}
      {ramalan?.ada && ramalan.perluSehinggaAhad > 0 && (
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.85)", marginTop: 2 }}>
          Untuk cukup sehingga Ahad {formatTarikh(ramalan.ahad)} perlu RM {ramalan.perluSehinggaAhad} lagi{berhutang ? " (termasuk tuntutan)" : ""}.
        </div>
      )}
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
          <span>{lejar.bukaan < 0 ? "Tuntutan dibawa dari bulan lalu" : "Baki dibawa dari bulan lalu"}</span><span style={{ textAlign: "right" }}>{lejar.bukaan < 0 ? "−" : "+"} RM {Math.abs(lejar.bukaan)}</span>
          <span>Diterima daripada bendahari</span><span style={{ textAlign: "right" }}>+ RM {lejar.totalTerima}</span>
          <span>Dibayar (Hadir/Ganti)</span><span style={{ textAlign: "right" }}>− RM {lejar.totalDibayar}</span>
          <b>Bersih (duit di tangan − tuntutan)</b><b style={{ textAlign: "right" }}>RM {lejar.bersih}</b>
          {lejar.totalDahulu > 0 && <><span style={{ color: "rgba(255,255,255,0.7)" }}>Pernah dibayar dahulu (wang sendiri)</span><span style={{ textAlign: "right", color: "rgba(255,255,255,0.7)" }}>RM {lejar.totalDahulu}</span></>}
          {lejar.totalGanti > 0 && <><span style={{ color: "rgba(255,255,255,0.7)" }}>Sudah diganti bendahari</span><span style={{ textAlign: "right", color: "rgba(255,255,255,0.7)" }}>RM {lejar.totalGanti}</span></>}
        </div>
      )}
    </div>
  )
}
