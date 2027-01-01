import { useTheme } from "../../context/ThemeContext.jsx"
import { ronaPegawai } from "../../biro/magnet.js"
import { semuaSlot } from "../../biro/pegawai.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"

const SINGKAT = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]

/** Kalendar kecil sebulan: hanya hari dalam `senarai` (hasil hariBoleh bagi `nama`) berwarna dan boleh ditekan. `tanda` = tarikh yang dibingkai sebagai rujukan. */
export default function KalendarHari({ data, peranan, nama, senarai, tanda, label, onPilih }) {
  const { C } = useTheme()
  const tim = timData(data), sebulan = [...new Set(semuaSlot(data).map(s => s.tarikh))].sort(), kosong = new Date(`${sebulan[0]}T00:00:00`).getDay()
  return (
    <div role="group" aria-label={label} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", margin: "0 -6px", textAlign: "center" }}>
      {SINGKAT.map(h => <span key={h} aria-hidden="true" style={{ fontSize: 14, fontWeight: "600", color: C.txtMuted, paddingBottom: 2 }}>{h}</span>)}
      {Array.from({ length: kosong }, (_, i) => <span key={i} />)}
      {sebulan.map(t => {
        const h = senarai.find(x => x.tarikh === t), sama = { display: "flex", alignItems: "center", justifyContent: "center", height: 38, borderRadius: 11, fontSize: 16 }
        if (!h) return <span key={t} aria-hidden="true" style={{ padding: 3 }}><span style={{ ...sama, color: C.txtMuted, ...(t === tanda && { boxShadow: `inset 0 0 0 2px ${C.navyTxt}`, color: C.txt, fontWeight: "700" }) }}>{+t.slice(8)}</span></span>
        return (
          <button key={t} type="button" aria-label={`${h.hari}, ${tarikhPenuh(t)}: ${nama} ${h.slots.length} waktu`} onClick={() => onPilih(h)} style={{ padding: 3, border: "none", background: "none", fontFamily: "inherit", cursor: "pointer" }}>
            <span style={{ ...sama, ...ronaPegawai(nama, peranan, tim), fontWeight: "800" }}>{+t.slice(8)}</span>
          </button>
        )
      })}
    </div>
  )
}
