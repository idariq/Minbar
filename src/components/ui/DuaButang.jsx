import { useTheme } from "../../context/ThemeContext.jsx"
import Butang from "./Butang.jsx"

/** Dua butang sekunder sebaris yang sama lebar. `senarai` = [{ label, ikon, klik }]. */
export default function DuaButang({ senarai, style }) {
  const { C } = useTheme()
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, ...style }}>
      {senarai.map(({ label, ikon, klik }) => <Butang key={label} varian="sekunder" ikon={ikon} onClick={klik} style={{ minHeight: 52, padding: "8px 6px", fontSize: 15, lineHeight: 1.25, background: C.card, color: C.navyTxt }}>{label}</Butang>)}
    </div>
  )
}
