import { useTheme } from "../../context/ThemeContext.jsx"
import { LANGIT } from "../../constants/langit.js"
import { Awan } from "./Langit.jsx"

/** Keadaan kosong seragam: ikon di atas keratan langit + mesej + petunjuk + tindakan (opsyenal). */
export default function KeadaanKosong({ ikon: Ikon, mesej, petunjuk, aksi, style }) {
  const { C, langit } = useTheme()
  return (
    <div style={{ textAlign: "center", padding: "36px 20px", background: C.card, border: `1px solid ${C.border}`, borderRadius: 24, ...style }}>
      {Ikon && (
        <div aria-hidden="true" style={{ position: "relative", width: 112, height: 76, margin: "0 auto 14px", borderRadius: 22, overflow: "hidden", background: LANGIT[langit].latar, color: "white", display: "grid", placeItems: "center" }}>
          <svg width="112" height="76" viewBox="0 0 112 76" style={{ position: "absolute", inset: 0 }}><Awan x={14} y={72} z={0.5} warna={LANGIT[langit].awan[0]} /><Awan x={98} y={76} z={0.6} warna={LANGIT[langit].awan[1]} /></svg>
          <Ikon size={34} style={{ position: "relative", marginBottom: 12 }} />
        </div>
      )}
      <div style={{ fontSize: 17, fontWeight: "700", color: C.txt }}>{mesej}</div>
      {petunjuk && <div style={{ fontSize: 15, color: C.txtMuted, marginTop: 4, lineHeight: 1.5 }}>{petunjuk}</div>}
      {aksi && <div style={{ marginTop: 14 }}>{aksi}</div>}
    </div>
  )
}
