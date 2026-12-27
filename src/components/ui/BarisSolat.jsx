import { Clock } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { jam12, solatSeterusnya, tempohLagi } from "../../biro/waktuSolat.js"
import { useKini } from "../../hooks/useKini.js"

/** Satu baris waktu solat: azan seterusnya, atau kiraan ke iqamah selepas masuk waktu. */
export default function BarisSolat({ style }) {
  const { C } = useTheme()
  const { waktu, jenis, minit, lagi, rasmi } = solatSeterusnya(useKini())
  const iqamah = jenis === "iqamah", tonjol = jenis !== "azan"
  return (
    <section aria-label="Waktu solat" style={{ margin: "0 -6px", padding: "11px 14px", borderRadius: 18, display: "flex", alignItems: "center", gap: 10, fontSize: 17, lineHeight: 1.35, background: tonjol ? C.warningLt : C.card, color: tonjol ? C.warningTxt : C.txt, border: `1px solid ${tonjol ? "transparent" : C.border}`, boxShadow: C.shadow, ...style }}>
      <Clock size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10 }}>
        <strong style={{ fontWeight: "700" }}>{iqamah ? `Iqamah ${waktu}` : `${waktu}${rasmi ? "" : " lebih kurang"} ${jam12(minit)}`}</strong>
        {jenis === "masuk" ? <span>Sudah masuk waktu</span> : rasmi && <span>{tempohLagi(lagi)}</span>}
      </span>
    </section>
  )
}
