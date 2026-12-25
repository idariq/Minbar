import { Kumpulan, LencanaWaktu, TajukHari } from "../../components/ui/Kumpulan.jsx"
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

// Buka terus pada hari ini (kepala skrin melekat di atas)
const keHariIni = el => { if (el) { el.style.scrollMarginTop = "100px"; el.scrollIntoView({ block: "start" }) } }

/** Jadual pegawai bertugas (imam/bilal) — baca sahaja, dikumpul mengikut hari. */
export default function PortalPegawai({ token, pin }) {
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
      <BarTajuk tajuk="Imam dan bilal" sub="Masjid Parit Setongkat" />
      <div style={{ padding: "8px 20px 32px" }}>
        {ralat && (
          <div role="alert" style={{ padding: 16, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45, marginBottom: 14 }}>
            {ralat}<div style={{ marginTop: 10 }}><Butang saiz="sm" varian="bahayaHalus" penuh={false} onClick={cuba}>Cuba lagi</Butang></div>
          </div>
        )}
        {!senarai && !ralat && <SkeSenarai />}
        {senarai && !senarai.length && <KeadaanKosong ikon={Users2} mesej="Belum ada jadual pegawai" petunjuk="Jadual akan dipaparkan di sini apabila disediakan." />}
        {senarai?.length > 0 && <div style={{ marginBottom: 14 }}><PilihBulan senarai={senarai} nilai={id} onUbah={setId} /></div>}
        {senarai?.length > 0 && !bulan && !ralat && <SkeSenarai />}
        {harian.map(h => (
          <section key={h.tarikh} ref={h.tarikh === hari ? keHariIni : undefined} style={{ marginTop: 20 }}>
            <TajukHari hariIni={h.tarikh === hari}>{[h.hari, formatTarikh(h.tarikh)].filter(Boolean).join(", ")}</TajukHari>
            <div aria-hidden="true" style={{ display: "flex", gap: 12, fontSize: 14, color: C.txtMuted, padding: "0 8px 4px 9px" }}><span style={{ width: 72, flexShrink: 0 }} /><span style={{ flex: 1 }}>Imam</span><span style={{ flex: 1 }}>Bilal</span></div>
            <Kumpulan tonjol={h.tarikh === hari}>{h.slots.map((s, i) => (
              <div key={s.id || i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: `1px solid ${C.border}`, fontSize: 15, lineHeight: 1.35, color: C.txt }}>
                <LencanaWaktu waktu={s.waktu} />
                <span style={{ flex: 1, minWidth: 0, fontWeight: "600", overflowWrap: "anywhere" }}><span className="sr-only">Imam </span>{s.imam || "—"}</span>
                <span style={{ flex: 1, minWidth: 0, color: C.txtMuted, overflowWrap: "anywhere" }}><span className="sr-only">Bilal </span>{s.bilal || "—"}</span>
              </div>
            ))}</Kumpulan>
          </section>
        ))}
      </div>
    </div>
  )
}
