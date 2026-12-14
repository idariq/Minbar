import { useTheme } from "../../context/ThemeContext.jsx"

export default function PilihBulan({ senarai, nilai, onUbah, label = "Pilih bulan" }) {
  const { C } = useTheme()
  return (
    <select aria-label={label} value={nilai || ""} onChange={e => onUbah(e.target.value)} style={{
      width: "100%", minHeight: 44, padding: "0 12px", borderRadius: 12, fontSize: 14, fontWeight: "700",
      border: `1.5px solid ${C.border}`, background: C.card, color: C.txt,
    }}>
      {senarai.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}
    </select>
  )
}
