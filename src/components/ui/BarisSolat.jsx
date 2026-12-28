import { useEffect, useState } from "react"
import { ChevronRight, Clock } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { hariDari } from "../../biro/tarikh.js"
import { tarikhPanjang } from "../../biro/ringkasan.js"
import { tarikhHijri } from "../../biro/hijri.js"
import { jam12, sekarangMalaysia, solatSeterusnya, tempohLagi, waktuSehari } from "../../biro/waktuSolat.js"
import { useKini } from "../../hooks/useKini.js"
import Helaian from "./Helaian.jsx"

/** Waktu solat sehari penuh. Selepas Isyak, waktu esok yang dipaparkan. */
function SehariPenuh({ kini, onTutup }) {
  const { C } = useTheme()
  const { waktu, jenis, iso, rasmi } = solatSeterusnya(kini), hijri = tarikhHijri(kini)
  return (
    <Helaian tajuk={iso === kini.iso ? "Waktu solat hari ini" : "Waktu solat esok"} sub={<>{hariDari(iso)}, {tarikhPanjang(iso)}{hijri && <strong style={{ display: "block", fontWeight: "700", color: C.txt }}>{hijri}</strong>}</>} onTutup={onTutup}>
      <ul style={{ margin: "0 -8px", padding: 0, listStyle: "none" }}>
        {waktuSehari(iso).map((x, i, semua) => {
          const ini = x.waktu === waktu, tonjol = ini && jenis !== "azan"
          return (
            <li key={x.waktu} aria-current={ini || undefined} style={{ minHeight: 58, padding: "8px 12px", display: "flex", alignItems: "center", gap: 12, borderRadius: ini ? 14 : 0, background: tonjol ? C.warningLt : ini ? C.rona.biru[0] : "none", color: tonjol ? C.warningTxt : ini ? C.rona.biru[1] : C.txt, borderTop: `1px solid ${i && !ini && semua[i - 1].waktu !== waktu ? C.border : "transparent"}` }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 18, fontWeight: "700", lineHeight: 1.3 }}>{x.waktu}</span>
                {ini && <span style={{ display: "block", fontSize: 14, fontWeight: "600", lineHeight: 1.4 }}>{jenis === "azan" ? "Seterusnya" : "Sekarang"}</span>}
              </span>
              <span style={{ textAlign: "right" }}>
                <span style={{ display: "block", fontSize: 18, fontWeight: "700", lineHeight: 1.3 }}>{jam12(x.minit)}</span>
                {x.iqamah !== null && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: ini ? "inherit" : C.txtMuted }}>Iqamah {jam12(x.iqamah).split(" ")[0]}</span>}
              </span>
            </li>
          )
        })}
      </ul>
      {!rasmi && <p style={{ fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Waktu ini lebih kurang, kerana takwim tahun ini belum dimasukkan.</p>}
    </Helaian>
  )
}

/** Kiraan saat pada minit terakhir. `minit` = minit semasa yang sedang dipaparkan; selepas ia berlalu, kekal 0 sehingga baris bertukar. */
function SaatLagi({ minit }) {
  const kira = () => (sekarangMalaysia().minit === minit ? 60 - (Math.floor(Date.now() / 1000) % 60) : 0)
  const [saat, setSaat] = useState(kira)
  useEffect(() => {
    const t = setInterval(() => setSaat(kira()), 200)
    return () => clearInterval(t)
  })
  return <span style={{ fontVariantNumeric: "tabular-nums" }}><span style={{ display: "inline-block", minWidth: "2ch", textAlign: "right" }}>{saat}</span> saat lagi</span>
}

/** Waktu solat: azan seterusnya → "Sudah masuk waktu" semasa azan → kiraan ke iqamah → "Sekarang".
 *  Syuruk turut dipaparkan sebagai penanda waktu Subuh tamat. Minit terakhir dikira dalam saat. Ditekan → waktu sehari penuh. */
export default function BarisSolat({ style }) {
  const { C } = useTheme()
  const kini = useKini()
  const [buka, setBuka] = useState(false)
  const { waktu, jenis, minit, lagi, rasmi } = solatSeterusnya(kini)
  const tonjol = jenis !== "azan"
  return (
    <section aria-label="Waktu solat" style={{ margin: "0 -6px", ...style }}>
      <button type="button" aria-haspopup="dialog" onClick={() => setBuka(true)} style={{ width: "100%", minHeight: 48, padding: "11px 10px 11px 14px", borderRadius: 18, display: "flex", alignItems: "center", gap: 10, fontFamily: "inherit", fontSize: 17, lineHeight: 1.35, textAlign: "left", cursor: "pointer", background: tonjol ? C.warningLt : C.card, color: tonjol ? C.warningTxt : C.txt, border: `1px solid ${tonjol ? "transparent" : C.border}`, boxShadow: C.shadow }}>
        <Clock size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
        <span key={jenis} className="ayat-masuk" style={{ flex: 1, minWidth: 0, display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10 }}>
          <strong style={{ fontWeight: "700" }}>{jenis === "syuruk" ? "Sudah Syuruk" : jenis === "masuk" ? `Sudah masuk waktu ${waktu}` : jenis === "azan" ? `${waktu}${rasmi ? "" : " lebih kurang"} ${jam12(minit)}` : `Iqamah ${waktu}`}</strong>
          {jenis === "syuruk" ? <span>Waktu Subuh tamat</span> : jenis === "masuk" ? <span>{lagi === null ? jam12(minit) : `Iqamah ${tempohLagi(lagi)}`}</span> : jenis === "sekarang" ? <span>Sekarang</span> : rasmi && (lagi === 1 ? <SaatLagi minit={kini.minit} /> : <span>{tempohLagi(lagi)}</span>)}
        </span>
        <ChevronRight size={20} color={tonjol ? "currentColor" : C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
      </button>
      {buka && <SehariPenuh kini={kini} onTutup={() => setBuka(false)} />}
    </section>
  )
}
