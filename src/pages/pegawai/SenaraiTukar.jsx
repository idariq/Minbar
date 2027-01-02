import { useTheme } from "../../context/ThemeContext.jsx"
import { PERANAN } from "../../biro/pegawai.js"
import { masaSah } from "../../biro/serahan.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { bolehBatalTukar, senaraiTukar } from "../../biro/tukarTugas.js"
import { ayatWaktu } from "../../biro/tugasSaya.js"
import Butang from "../../components/ui/Butang.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import { PilNama } from "./NamaPegawai.jsx"

/** Dua belah satu tukaran: tarikh, waktu, pegawai asal dan siapa yang mengambil tugasnya. `bahagian` = [{ asal, kini, tarikh, hari, waktu }]. */
export function BahagianTukar({ bahagian, peranan, tim }) {
  const { C } = useTheme()
  return bahagian.map((x, i) => (
    <div key={x.asal} style={{ padding: "11px 0", borderTop: i ? `1px solid ${C.border}` : "none", color: C.txt }}>
      <div style={{ fontSize: 16, lineHeight: 1.4, fontWeight: "700" }}>{x.hari}, {tarikhPenuh(x.tarikh)}</div>
      <div style={{ fontSize: 16, lineHeight: 1.4, color: C.txtMuted }}>{ayatWaktu(x.waktu)}</div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", marginTop: 6, fontSize: 16 }}>
        <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>Asalnya {x.asal}, ditukar kepada</span>
        <PilNama nama={x.kini} peranan={peranan} tim={tim} style={{ flex: "0 0 auto" }} />
      </div>
    </div>
  ))
}

/** Senarai tukaran sebulan. `nama` = yang melibatkan orang itu sahaja; `tarikh` = yang melibatkan hari itu sahaja. `onBatal(tukaran)` = papar butang Batal jika masih boleh (`kini` = had waktu pegawai). */
export default function SenaraiTukar({ data, nama, tarikh, kini, sibuk, onBatal }) {
  const { C } = useTheme()
  const senarai = senaraiTukar(data).filter(t => (!nama || t.a === nama || t.b === nama) && (!tarikh || t.bahagian.some(x => x.tarikh === tarikh)))
  return senarai.map(t => {
    const label = Object.fromEntries(PERANAN)[t.peranan]
    return (
      <Kumpulan key={t.id} style={{ marginTop: 10, padding: "0 14px 12px" }}>
        <BahagianTukar bahagian={t.bahagian} peranan={label} tim={data.tim} />
        <div style={{ display: "flex", alignItems: "center", gap: 10, borderTop: `1px solid ${C.border}`, paddingTop: 10 }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, color: C.txtMuted, overflowWrap: "anywhere" }}>Ditukar oleh {t.oleh}, {masaSah(t.pada, tarikhPenuh)}</span>
          {onBatal && bolehBatalTukar(data, t.rekod, kini) && <Butang varian="sekunder" saiz="sm" penuh={false} disabled={!!sibuk} aria-label={`Batal tukaran ${t.a} dan ${t.b}, ${tarikhPenuh(t.bahagian[0].tarikh)}`} onClick={() => onBatal(t.rekod)} style={{ fontSize: 16 }}>Batal</Butang>}
        </div>
      </Kumpulan>
    )
  })
}
