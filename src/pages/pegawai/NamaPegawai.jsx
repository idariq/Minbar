import { useTheme } from "../../context/ThemeContext.jsx"
import { gayaMagnet } from "../../biro/magnet.js"
import { semuaPegawai, warnaMagnet } from "../../biro/pegawai.js"
import IkonPegawai from "./IkonPegawai.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"

/** Nama sebagai magnet papan masjid. `nota` = penggantian, cth. "ganti Haziq" (garis tebal). */
export function PilNama({ nama, peranan, tim, nota, kosong = "Belum diisi", style }) {
  const { C } = useTheme()
  const rupa = nama ? gayaMagnet(warnaMagnet(nama, peranan?.toLowerCase(), tim), !!nota) : { borderRadius: 8, border: `1px dashed ${C.medanTepi}`, color: C.txtMuted }
  return (
    <span style={{ flex: 1, minWidth: 0, padding: "6px 8px", ...rupa, fontSize: 16, lineHeight: 1.3, fontWeight: "700", overflowWrap: "anywhere", textAlign: "left", ...style }}>
      <span className="sr-only">{peranan} </span><IkonPegawai nama={nama} peranan={peranan?.toLowerCase()} tim={tim} saiz={20} style={{ display: "inline-block", verticalAlign: "-4px", marginRight: 4 }} />{nama || kosong}
      {nota && <span style={{ display: "block", fontSize: 14, fontWeight: "500" }}>{nota}</span>}
    </span>
  )
}

/** Butang nama untuk dipilih, diikuti "Nama lain" (kecuali `tanpaLain`). */
export function PilihNama({ label, peranan, tim, senarai, nilai, onPilih, tanpaLain }) {
  const { C } = useTheme()
  const lain = nilai && !senarai.includes(nilai) ? nilai : ""
  return (
    <div role="group" aria-label={label}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
        {senarai.map(n => {
          const pilih = n === nilai
          return (
            <button key={n} type="button" aria-pressed={pilih} onClick={() => onPilih(n)} style={{
              minHeight: 58, minWidth: 0, padding: "6px 4px", boxShadow: pilih ? `0 0 0 2px ${C.card}, 0 0 0 5px ${C.navyTxt}` : "none",
              ...gayaMagnet(warnaMagnet(n, peranan, tim)), fontFamily: "inherit", fontSize: 16, lineHeight: 1.25, fontWeight: "700", cursor: "pointer", overflowWrap: "anywhere",
            }}><IkonPegawai nama={n} peranan={peranan} tim={tim} saiz={26} style={{ margin: "0 auto 2px" }} />{n}</button>
          )
        })}
      </div>
      {!tanpaLain && <Lungsur bebas label={`${label}, nama lain`} tajuk={label} nilai={lain} onUbah={onPilih} kosong="Nama lain" pilihan={semuaPegawai(tim).filter(n => !senarai.includes(n))} style={{ marginTop: 8 }} />}
    </div>
  )
}
