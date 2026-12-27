import { Clock } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { jam12, solatSeterusnya, tempohLagi } from "../../biro/waktuSolat.js"
import { useKini } from "../../hooks/useKini.js"

/** Waktu solat: azan seterusnya → "Sudah masuk waktu" semasa azan → kiraan ke iqamah → "Sekarang".
 *  Syuruk turut dipaparkan sebagai penanda waktu Subuh tamat. */
export default function BarisSolat({ style }) {
  const { C } = useTheme()
  const { waktu, jenis, minit, lagi, rasmi } = solatSeterusnya(useKini())
  const tonjol = jenis !== "azan"
  return (
    <section aria-label="Waktu solat" style={{ margin: "0 -6px", padding: "11px 14px", borderRadius: 18, display: "flex", alignItems: "center", gap: 10, fontSize: 17, lineHeight: 1.35, background: tonjol ? C.warningLt : C.card, color: tonjol ? C.warningTxt : C.txt, border: `1px solid ${tonjol ? "transparent" : C.border}`, boxShadow: C.shadow, ...style }}>
      <Clock size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span key={jenis} className="ayat-masuk" style={{ flex: 1, minWidth: 0, display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10 }}>
        <strong style={{ fontWeight: "700" }}>{jenis === "syuruk" ? "Sudah Syuruk" : jenis === "masuk" ? `Sudah masuk waktu ${waktu}` : jenis === "azan" ? `${waktu}${rasmi ? "" : " lebih kurang"} ${jam12(minit)}` : `Iqamah ${waktu}`}</strong>
        {jenis === "syuruk" ? <span>Waktu Subuh tamat</span> : jenis === "masuk" ? <span>{lagi === null ? jam12(minit) : `Iqamah ${tempohLagi(lagi)}`}</span> : jenis === "sekarang" ? <span>Sekarang</span> : rasmi && <span>{tempohLagi(lagi)}</span>}
      </span>
    </section>
  )
}
