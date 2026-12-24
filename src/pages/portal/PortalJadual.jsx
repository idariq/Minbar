import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import Butang from "../../components/ui/Butang.jsx"
import PilihBulan from "./PilihBulan.jsx"
import { useBulanPortal } from "./useBulanPortal.js"
import { WAKTU_SORT } from "../../biro/konstanta.js"
import { formatTarikh, tarikhKeISO } from "../../biro/tarikh.js"
import { getNamaProgram } from "../../biro/program.js"
import { isoHariIni } from "../../biro/ringkasan.js"
import { BookOpen } from "lucide-react"

// Buka terus pada hari ini (kepala skrin melekat di atas)
const keHariIni = el => { if (el) { el.style.scrollMarginTop = "96px"; el.scrollIntoView({ block: "start" }) } }

/** Jadual kuliah — baca sahaja (tanpa kadar/agihan; data ditapis di pelayan). */
export default function PortalJadual({ token, pin }) {
  const { C } = useTheme()
  const { senarai, id, setId, bulan, ralat, cuba } = useBulanPortal("portal_jadual", token, pin)
  const hari = isoHariIni()
  // Dikumpul ikut hari, mengikut turutan tarikh (kuliah tanpa tarikh di hujung)
  const hariKuliah = []
  if (bulan) {
    const semua = (bulan.data.minggu || []).flatMap(m => m.slots || []).filter(s => !s.ditangguhJadual).map(s => ({ s, iso: tarikhKeISO(s.tarikh, bulan.bulan) }))
    semua.sort((a, b) => (a.iso || "9").localeCompare(b.iso || "9") || (WAKTU_SORT[a.s.waktu] ?? 9) - (WAKTU_SORT[b.s.waktu] ?? 9))
    for (const { s, iso } of semua) {
      const kunci = iso || `${s.hari}-${s.tarikh}`
      if (hariKuliah[hariKuliah.length - 1]?.kunci !== kunci) hariKuliah.push({ kunci, iso, tarikh: s.tarikh, hari: s.hari, slots: [] })
      hariKuliah[hariKuliah.length - 1].slots.push(s)
    }
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      <BarTajuk tajuk="Jadual kuliah" sub="Masjid Parit Setongkat" />
      <div style={{ padding: "8px 20px 32px" }}>
        {ralat && (
          <div role="alert" style={{ padding: 16, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45, marginBottom: 14 }}>
            {ralat}<div style={{ marginTop: 10 }}><Butang saiz="sm" varian="bahayaHalus" penuh={false} onClick={cuba}>Cuba lagi</Butang></div>
          </div>
        )}
        {!senarai && !ralat && <SkeSenarai />}
        {senarai && !senarai.length && <KeadaanKosong ikon={BookOpen} mesej="Belum ada jadual" petunjuk="Jadual akan dipaparkan di sini apabila disediakan." />}
        {senarai?.length > 0 && <div style={{ marginBottom: 14 }}><PilihBulan senarai={senarai} nilai={id} onUbah={setId} /></div>}
        {senarai?.length > 0 && !bulan && !ralat && <SkeSenarai />}
        {hariKuliah.map(h => (
          <section key={h.kunci} ref={h.iso === hari ? keHariIni : undefined} style={{ marginTop: 20 }}>
            <h2 style={{ fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, marginBottom: 6 }}>{[h.hari, formatTarikh(h.tarikh)].filter(Boolean).join(", ")}{h.iso === hari ? " (hari ini)" : ""}</h2>
            {h.slots.map((s, i) => {
              const status = s.status === "Tangguh" ? "Ditangguh" : s.status === "Ganti" ? "Ganti" : ""
              const sub = s.programRasmi ? s.notaProgram : typeof s.pengisian === "string" ? s.pengisian : ""
              return (
                <div key={s.id || i} style={{ minHeight: 60, display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
                  <span style={{ width: 66, flexShrink: 0, fontSize: 15, fontWeight: "700", color: C.navyTxt }}>{s.waktu}</span>
                  <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                    <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3 }}>{s.programRasmi ? getNamaProgram(s) : (s.penceramah || "Belum ditetapkan")}</span>
                    {sub && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</span>}
                    {s.muslimat && <span style={{ display: "block", fontSize: 14, fontWeight: "600", color: C.purple, marginTop: 2 }}>Kuliah Muslimat</span>}
                  </span>
                  {status && <span style={{ fontSize: 13, fontWeight: "700", padding: "4px 10px", borderRadius: 12, background: C.warningLt, color: C.warningTxt, flexShrink: 0 }}>{status}</span>}
                </div>
              )
            })}
          </section>
        ))}
      </div>
    </div>
  )
}
