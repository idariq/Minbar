import { useTheme } from "../../context/ThemeContext.jsx"
import { ronaPegawai, SEMUA_PEGAWAI } from "../../biro/pegawai.js"
import Lungsur from "../../components/ui/Lungsur.jsx"

/** Nama dalam warna magnet papan masjid. */
export function PilNama({ nama, peranan, nota, style }) {
  const { C } = useTheme()
  const rona = ronaPegawai(nama, peranan?.toLowerCase())
  const [latar, teks] = nama && rona ? C.rona[rona] : [C.bg, nama ? C.txt : C.txtMuted]
  return (
    <span style={{ flex: 1, minWidth: 0, padding: "6px 10px", borderRadius: 11, background: latar, color: teks, border: rona ? "1px solid transparent" : `1px solid ${C.border}`, fontSize: 16, lineHeight: 1.3, fontWeight: "700", overflowWrap: "anywhere", textAlign: "left", ...style }}>
      <span className="sr-only">{peranan} </span>{nama || "Belum diisi"}
      {nota && <span style={{ display: "block", fontSize: 14, fontWeight: "500" }}>{nota}</span>}
    </span>
  )
}

/** Butang nama untuk dipilih, diikuti "Nama lain". `nota(nama)` = baris kecil di bawah nama. */
export function PilihNama({ label, peranan, senarai, nilai, nota, onPilih }) {
  const { C } = useTheme()
  const lain = nilai && !senarai.includes(nilai) ? nilai : ""
  return (
    <div role="group" aria-label={label}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
        {senarai.map(n => {
          const [latar, teks] = ronaPegawai(n, peranan) ? C.rona[ronaPegawai(n, peranan)] : [C.bg, C.txt], pilih = n === nilai, kecil = nota?.(n)
          return (
            <button key={n} type="button" aria-pressed={pilih} onClick={() => onPilih(n)} style={{
              minHeight: 58, minWidth: 0, padding: "6px 4px", borderRadius: 14, border: `1px solid ${pilih ? C.navyTxt : C.border}`, boxShadow: pilih ? `0 0 0 2px ${C.navyTxt}` : "none",
              background: latar, color: teks, fontFamily: "inherit", fontSize: 16, lineHeight: 1.25, fontWeight: "700", cursor: "pointer", overflowWrap: "anywhere",
            }}>{n}{kecil && <span style={{ display: "block", fontSize: 14, fontWeight: "500" }}>{kecil}</span>}</button>
          )
        })}
      </div>
      <Lungsur bebas label={`${label}, nama lain`} tajuk={label} nilai={lain} onUbah={onPilih} kosong="Nama lain" pilihan={SEMUA_PEGAWAI.filter(n => !senarai.includes(n))} style={{ marginTop: 8 }} />
    </div>
  )
}
