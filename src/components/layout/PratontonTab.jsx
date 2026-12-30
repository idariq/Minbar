import { useTheme } from "../../context/ThemeContext.jsx"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import KepalaHariIni from "../ui/KepalaHariIni.jsx"
import { Ske, SkeSenarai } from "../ui/Ske.jsx"
import BarTajuk from "./BarTajuk.jsx"

/** Rupa tab sebelah semasa dileret: sama dengan rupa tab itu semasa memuat. `utama` = halaman Hari ini, `nama` = pemilik pautan pegawai. */
export default function PratontonTab({ tajuk, sub, utama, nama, gaya }) {
  const { C } = useTheme()
  const iso = sekarangMalaysia().iso
  return (
    <div inert aria-hidden="true" style={{ ...gaya, overflow: "hidden", display: "flex", flexDirection: "column", background: C.bg }}>
      {utama ? <>
        <KepalaHariIni pratonton iso={iso} sub={nama} />
        <div style={{ padding: "0 20px", marginTop: -14, position: "relative" }}><Ske tinggi={190} jejari={24} style={{ marginBottom: 22 }} /><Ske tinggi={84} jejari={16} style={{ marginBottom: 14 }} /><Ske tinggi={84} jejari={16} /></div>
      </> : <><BarTajuk tajuk={tajuk} sub={sub} /><SkeSenarai /></>}
    </div>
  )
}
