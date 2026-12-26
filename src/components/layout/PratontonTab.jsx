import { useTheme } from "../../context/ThemeContext.jsx"
import { tarikhPanjang } from "../../biro/ringkasan.js"
import { hariDari } from "../../biro/tarikh.js"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import Pemandangan from "../ui/Pemandangan.jsx"
import { Ske, SkeSenarai } from "../ui/Ske.jsx"
import BarTajuk from "./BarTajuk.jsx"

/** Rupa tab sebelah semasa dileret: sama dengan rupa tab itu semasa memuat. `utama` = halaman Hari ini. */
export default function PratontonTab({ tajuk, sub, utama, gaya }) {
  const { C } = useTheme()
  const iso = sekarangMalaysia().iso
  return (
    <div inert aria-hidden="true" style={{ ...gaya, overflow: "hidden", display: "flex", flexDirection: "column", background: C.bg }}>
      {utama ? <>
        <Pemandangan>
          <div style={{ position: "absolute", left: 20, top: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, lineHeight: 1.25, fontWeight: "600" }}>
              <img src="/logo-masjid.jpg" alt="" style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover" }} />Masjid Parit Setongkat
            </div>
            <div style={{ fontSize: "min(28px, 7.2vw)", fontWeight: "800", lineHeight: 1.15, letterSpacing: "-0.02em", marginTop: 10 }}>{hariDari(iso)},<br />{tarikhPanjang(iso).split(" ").slice(0, 2).join(" ")}</div>
          </div>
        </Pemandangan>
        <div style={{ padding: "0 20px", marginTop: -14, position: "relative" }}><Ske tinggi={190} jejari={24} style={{ marginBottom: 22 }} /><Ske tinggi={84} jejari={16} style={{ marginBottom: 14 }} /><Ske tinggi={84} jejari={16} /></div>
      </> : <><BarTajuk tajuk={tajuk} sub={sub} /><SkeSenarai /></>}
    </div>
  )
}
