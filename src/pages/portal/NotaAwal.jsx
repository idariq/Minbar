import { useTheme } from "../../context/ThemeContext.jsx"
import { notaAwal } from "../../biro/paparanAwal.js"

/** Nota "belum dikunci" bagi jadual yang dipaparkan awal; tiada apa-apa jika sudah dikunci. */
export default function NotaAwal({ data, style }) {
  const { C } = useTheme()
  const ayat = notaAwal(data)
  return ayat && <p role="note" style={{ margin: "0 0 14px", padding: "11px 14px", borderRadius: 14, background: C.warningLt, color: C.warningTxt, fontSize: 16, lineHeight: 1.45, ...style }}>{ayat}</p>
}
