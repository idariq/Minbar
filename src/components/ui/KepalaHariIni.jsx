import { tarikhHijri } from "../../biro/hijri.js"
import { tarikhPanjang } from "../../biro/ringkasan.js"
import { hariDari } from "../../biro/tarikh.js"
import { useKini } from "../../hooks/useKini.js"
import Pemandangan from "./Pemandangan.jsx"

/** Hari dan bulan Hijri di bawah tarikh hari ini (tahunnya dalam tetingkap waktu solat); bertukar sebaik masuk waktu Maghrib. */
function TarikhHijri() {
  const hijri = tarikhHijri(useKini()).replace(/ \d+H$/, "")
  return hijri && <div key={hijri} className="ayat-masuk" style={{ fontSize: 16, fontWeight: "700", lineHeight: 1.3, marginTop: 5 }}>{hijri}</div>
}

/** Kepala tinggi tab Hari ini: masjid, tarikh hari ini dan tarikh Hijrah. `sub` = pemilik pautan pegawai (cth. "Haziq · Imam 2");
 *  `children` = butang di kanan (biro). `pratonton` = salinan semasa dileret, tanpa tajuk h1. */
export default function KepalaHariIni({ iso, sub, pratonton, children }) {
  const Tajuk = pratonton ? "div" : "h1", logo = sub ? 40 : 26
  return (
    <Pemandangan>
      <div style={{ position: "absolute", left: 20, top: sub ? 9 : 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: sub ? 10 : 8, fontSize: sub ? 16 : 14, lineHeight: 1.25, fontWeight: "600", maxWidth: `calc(100vw - ${children ? 166 : 40}px)` }}>
          <img src="/logo-masjid.jpg" alt="" style={{ width: logo, height: logo, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} onError={e => { e.target.style.display = "none" }} />
          <span style={{ minWidth: 0 }}>Masjid Parit Setongkat{sub && <span style={{ display: "block", fontWeight: "800", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub}</span>}</span>
        </div>
        <Tajuk style={{ fontSize: "min(28px, 7.2vw)", fontWeight: "800", lineHeight: 1.15, letterSpacing: "-0.02em", marginTop: sub ? 5 : 10 }}>{hariDari(iso)},<br />{tarikhPanjang(iso).split(" ").slice(0, 2).join(" ")}</Tajuk>
        <TarikhHijri />
      </div>
      {children}
    </Pemandangan>
  )
}
