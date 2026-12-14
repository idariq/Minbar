import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import Butang from "../../components/ui/Butang.jsx"
import PilihBulan from "./PilihBulan.jsx"
import { useBulanPortal } from "./useBulanPortal.js"
import { formatTarikh } from "../../biro/tarikh.js"
import { getNamaProgram } from "../../biro/program.js"
import { isoHariIni } from "../../biro/ringkasan.js"
import { BookOpen } from "lucide-react"

/** Jadual kuliah — baca sahaja (tanpa kadar/agihan; data ditapis di pelayan). */
export default function PortalJadual({ token, pin, nama }) {
  const { C } = useTheme()
  const { senarai, id, setId, bulan, ralat, cuba } = useBulanPortal("portal_jadual", token, pin)
  const hari = isoHariIni()
  const warna = { Subuh: C.blueLt, Duha: C.warningLt, Asar: C.orangeLt, Jumaat: C.greenLt, Maghrib: C.dangerLt, Isyak: C.purpleLt }
  const teks = { Subuh: C.primaryDk, Duha: C.warning, Asar: C.orange, Jumaat: C.green, Maghrib: C.danger, Isyak: C.purple }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      <BarTajuk tajuk="Jadual Kuliah" sub={`Masjid Parit Setongkat · ${nama}`} />
      <div style={{ padding: 16 }}>
        {ralat && (
          <div role="alert" style={{ padding: 12, borderRadius: 12, background: C.dangerLt, color: C.danger, fontSize: 13, marginBottom: 12 }}>
            {ralat}<div style={{ marginTop: 8 }}><Butang saiz="sm" varian="bahayaHalus" penuh={false} onClick={cuba}>Cuba lagi</Butang></div>
          </div>
        )}
        {!senarai && !ralat && <SkeSenarai />}
        {senarai && !senarai.length && <KeadaanKosong ikon={BookOpen} mesej="Belum ada jadual" petunjuk="Jadual akan dipaparkan di sini apabila disediakan." />}
        {senarai?.length > 0 && <div style={{ marginBottom: 14 }}><PilihBulan senarai={senarai} nilai={id} onUbah={setId} /></div>}
        {senarai?.length > 0 && !bulan && !ralat && <SkeSenarai />}
        {bulan && (bulan.data.minggu || []).map((minggu, mi) => {
          const slots = (minggu.slots || []).filter(s => !s.ditangguhJadual)
          if (!slots.length) return null
          return (
            <div key={minggu.id || mi} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, marginBottom: 12, overflow: "hidden", boxShadow: C.shadow }}>
              <div style={{ background: C.navy, color: "white", fontWeight: "700", fontSize: 13, padding: "9px 14px" }}>{minggu.label || `Minggu ${mi + 1}`}</div>
              <div style={{ padding: "4px 14px" }}>
                {slots.map((s, i) => {
                  const iso = /^\d{4}-\d{2}-\d{2}$/.test(s.tarikh) ? s.tarikh : ""
                  const ini = iso && iso === hari
                  const lencana = s.muslimat ? "Muslimat" : s.status === "Tangguh" ? "Ditangguh" : s.status === "Ganti" ? "Ganti" : ""
                  return (
                    <div key={s.id || i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: i ? `1px solid ${C.border}` : "none", borderLeft: ini ? `3px solid ${C.gold}` : "none", paddingLeft: ini ? 8 : 0 }}>
                      <div style={{ minWidth: 44, flexShrink: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: "700", color: C.navyTxt }}>{formatTarikh(s.tarikh) || "—"}</div>
                        <div style={{ fontSize: 12, color: C.txtMuted }}>{s.hari}</div>
                      </div>
                      <span style={{ fontSize: 12, fontWeight: "700", padding: "2px 7px", borderRadius: 6, background: warna[s.waktu] || C.bg, color: teks[s.waktu] || C.txt, flexShrink: 0 }}>{s.waktu}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: "700", color: C.txt }}>{s.programRasmi ? getNamaProgram(s) : (s.penceramah || "—")}</div>
                        <div style={{ fontSize: 12, color: C.txtMuted, overflowWrap: "anywhere" }}>{s.programRasmi ? (s.notaProgram || "") : (typeof s.pengisian === "string" ? s.pengisian : "")}</div>
                      </div>
                      {lencana && <span style={{ fontSize: 12, fontWeight: "700", color: s.status === "Tangguh" ? C.warning : C.primaryDk, flexShrink: 0 }}>{lencana}</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
