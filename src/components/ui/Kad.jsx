import { useTheme } from "../../context/ThemeContext.jsx"

/** Kad seragam. `tajuk` (opsyenal) = label seksyen kecil di atas. Jika `onClick` diberi, kad jadi butang (boleh difokus). */
export default function Kad({ tajuk, children, style, onClick, padding = 16, marginBottom = 14 }) {
  const { C } = useTheme()
  const gaya = {
    background: C.card, borderRadius: 16, padding, marginBottom, boxShadow: C.shadow,
    border: `1px solid ${C.border}`, textAlign: "left", width: "100%", color: C.txt, ...style,
  }
  const kandungan = (
    <>
      {tajuk && <div style={{ fontSize: 12, fontWeight: "700", color: C.primary, marginBottom: 12, letterSpacing: "0.02em" }}>{tajuk}</div>}
      {children}
    </>
  )
  if (onClick) return <button type="button" onClick={onClick} style={{ ...gaya, cursor: "pointer", display: "block" }}>{kandungan}</button>
  return <div style={gaya}>{kandungan}</div>
}
