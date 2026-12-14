import { useTheme } from "../../context/ThemeContext.jsx"

/** Kad statistik besar: ikon + nombor + label, jalur warna di atas. `ikon` = komponen ikon lucide. */
export default function StatKad({ ikon: Ikon, nilai, label, warna }) {
  const { C } = useTheme()
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: "14px 10px", textAlign: "center", boxShadow: C.shadow, borderTop: `3px solid ${warna}` }}>
      {Ikon && <Ikon size={18} color={warna} aria-hidden="true" style={{ marginBottom: 4 }} />}
      <div style={{ fontSize: 22, fontWeight: "800", color: warna, lineHeight: 1.1 }}>{nilai}</div>
      <div style={{ fontSize: 12, color: C.txtMuted, marginTop: 4, fontWeight: "600" }}>{label}</div>
    </div>
  )
}
