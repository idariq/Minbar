import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import Butang from "../../components/ui/Butang.jsx"
import PilihBulan from "./PilihBulan.jsx"
import { useBulanPortal } from "./useBulanPortal.js"
import { formatTarikh } from "../../biro/tarikh.js"
import { isoHariIni } from "../../biro/ringkasan.js"
import { Users2 } from "lucide-react"

/** Jadual pegawai bertugas (imam/bilal) — baca sahaja, dikumpul mengikut hari. */
export default function PortalPegawai({ token, pin, nama }) {
  const { C } = useTheme()
  const { senarai, id, setId, bulan, ralat, cuba } = useBulanPortal("portal_pegawai", token, pin)
  const hari = isoHariIni()

  const harian = []
  if (bulan) {
    const peta = new Map()
    for (const m of bulan.data?.minggu || []) for (const s of m.slots || []) {
      const kunci = s.tarikh || ""
      if (!peta.has(kunci)) { const baris = { tarikh: kunci, hari: s.hari, slots: [] }; peta.set(kunci, baris); harian.push(baris) }
      peta.get(kunci).slots.push(s)
    }
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      <BarTajuk tajuk="Jadual Pegawai" sub={`Masjid Parit Setongkat · ${nama}`} />
      <div style={{ padding: 16 }}>
        {ralat && (
          <div role="alert" style={{ padding: 12, borderRadius: 12, background: C.dangerLt, color: C.danger, fontSize: 13, marginBottom: 12 }}>
            {ralat}<div style={{ marginTop: 8 }}><Butang saiz="sm" varian="bahayaHalus" penuh={false} onClick={cuba}>Cuba lagi</Butang></div>
          </div>
        )}
        {!senarai && !ralat && <SkeSenarai />}
        {senarai && !senarai.length && <KeadaanKosong ikon={Users2} mesej="Belum ada jadual pegawai" petunjuk="Jadual akan dipaparkan di sini apabila disediakan." />}
        {senarai?.length > 0 && <div style={{ marginBottom: 14 }}><PilihBulan senarai={senarai} nilai={id} onUbah={setId} /></div>}
        {senarai?.length > 0 && !bulan && !ralat && <SkeSenarai />}
        {harian.map(h => {
          const ini = h.tarikh === hari
          return (
            <div key={h.tarikh} style={{ background: C.card, border: `1px solid ${ini ? C.gold : C.border}`, borderRadius: 14, marginBottom: 10, overflow: "hidden", boxShadow: C.shadow }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", background: ini ? C.gold : C.navy, color: ini ? "#1a1400" : "white", fontWeight: "700", fontSize: 13 }}>
                <span>{formatTarikh(h.tarikh) || "—"} · {h.hari}</span>{ini && <span>Hari ini</span>}
              </div>
              <div style={{ padding: "2px 14px" }}>
                {h.slots.map((s, i) => (
                  <div key={s.id || i} style={{ display: "flex", gap: 10, padding: "8px 0", borderTop: i ? `1px solid ${C.border}` : "none", fontSize: 13 }}>
                    <span style={{ width: 62, fontWeight: "700", color: C.navyTxt }}>{s.waktu}</span>
                    <span style={{ flex: 1, color: C.txt }}>Imam <b>{s.imam || "—"}</b></span>
                    <span style={{ flex: 1, color: C.txtMuted, textAlign: "right" }}>Bilal <b style={{ color: C.txt }}>{s.bilal || "—"}</b></span>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
