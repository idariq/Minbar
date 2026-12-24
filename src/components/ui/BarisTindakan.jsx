import { useTheme } from "../../context/ThemeContext.jsx"

/** Baris Batal/Simpan melekat di bawah paparan (flex footer — letak sebagai anak terakhir bekas lajur penuh).
 *  `simpanLabel` boleh diubah; `memuat` mematikan butang. */
export default function BarisTindakan({ onBatal, onSimpan, batalLabel = "Batal", simpanLabel = "Simpan", memuat = false }) {
  const { C } = useTheme()
  return (
    <div style={{ flexShrink: 0, display: "flex", gap: 10, padding: "10px 20px", background: C.card, borderTop: `1px solid ${C.border}`, boxShadow: C.shadowMd }}>
      <button type="button" onClick={onBatal} style={{ minHeight: 52, flex: 1, borderRadius: 16, border: `1px solid ${C.border}`, background: "none", color: C.txt, fontSize: 16, fontWeight: "600", cursor: "pointer", fontFamily: "inherit" }}>{batalLabel}</button>
      <button type="button" onClick={onSimpan} disabled={memuat} style={{ minHeight: 52, flex: 2, borderRadius: 16, border: "none", background: C.navy, color: "#fff", fontSize: 16, fontWeight: "700", cursor: "pointer", opacity: memuat ? 0.6 : 1, fontFamily: "inherit" }}>{simpanLabel}</button>
    </div>
  )
}
