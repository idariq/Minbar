import { useTheme } from "../../context/ThemeContext.jsx"

/** Keadaan kosong seragam: ikon pudar + mesej + petunjuk + tindakan (opsyenal). */
export default function KeadaanKosong({ ikon: Ikon, mesej, petunjuk, aksi, style }) {
  const { C } = useTheme()
  return (
    <div style={{ textAlign: "center", padding: "36px 20px", background: C.card, border: `1px solid ${C.border}`, borderRadius: 24, ...style }}>
      {Ikon && <Ikon size={36} aria-hidden="true" style={{ display: "block", margin: "0 auto 10px", color: C.txtMuted, opacity: 0.35 }} />}
      <div style={{ fontSize: 17, fontWeight: "700", color: C.txt }}>{mesej}</div>
      {petunjuk && <div style={{ fontSize: 15, color: C.txtMuted, marginTop: 4, lineHeight: 1.5 }}>{petunjuk}</div>}
      {aksi && <div style={{ marginTop: 14 }}>{aksi}</div>}
    </div>
  )
}
