import { TajukHari } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import Butang from "../../components/ui/Butang.jsx"
import PilihBulan from "./PilihBulan.jsx"
import { useBulanPortal } from "./useBulanPortal.js"
import KepingKuliah from "../../biro/views/KepingKuliah.jsx"
import { WAKTU_SORT } from "../../biro/konstanta.js"
import { formatTarikh, tarikhKeISO } from "../../biro/tarikh.js"
import { getNamaProgram } from "../../biro/program.js"
import { namaSebenar, pengisianRekod, programUtama } from "../../biro/slot.js"
import { isoHariIni } from "../../biro/ringkasan.js"
import { BookOpen } from "lucide-react"

// Buka terus pada hari ini (kepala skrin melekat di atas)
const keHariIni = el => { if (el) { el.style.scrollMarginTop = "100px"; el.scrollIntoView({ block: "start" }) } }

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
            <TajukHari hariIni={h.iso === hari}>{[h.hari, formatTarikh(h.tarikh)].filter(Boolean).join(", ")}</TajukHari>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "0 -6px" }}>
              {h.slots.map((s, i) => (
                <KepingKuliah key={s.id || i} slot={["Tangguh", "Ganti"].includes(s.status) ? s : { ...s, status: "" }} foto={false} labelStatus={s.status === "Tangguh" ? "Ditangguh" : undefined}
                  tajuk={s.programRasmi ? getNamaProgram(s) : programUtama(s, pengisianRekod(s)) || namaSebenar(s) || "Belum ditetapkan"} sub={s.programRasmi ? s.notaProgram : programUtama(s, pengisianRekod(s)) ? namaSebenar(s) : pengisianRekod(s)} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
