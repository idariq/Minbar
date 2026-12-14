import { useTheme } from "../../context/ThemeContext.jsx"

/** Petak ringkas label + nilai (cth. ringkasan kewangan 3×2). */
export default function StatMini({ label, nilai, warna }) {
  const { C } = useTheme()
  return (
    <div style={{ background: C.card, border: `1.5px solid ${warna}20`, borderRadius: 9, padding: "7px 9px" }}>
      <div style={{ fontSize: 12, color: C.txtMuted, fontWeight: "600", marginBottom: 1 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: "700", color: warna }}>{nilai}</div>
    </div>
  )
}
