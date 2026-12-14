import { useTheme } from "../../context/ThemeContext.jsx"

/** Blok skeleton berdenyut (hormati prefers-reduced-motion melalui index.css). */
export function Ske({ tinggi = 16, lebar = "100%", jejari = 10, style }) {
  const { C } = useTheme()
  return <div aria-hidden="true" className="minbar-pulse" style={{ height: tinggi, width: lebar, borderRadius: jejari, background: C.border, ...style }} />
}

/** Senarai kad skeleton — ganti pemintal skrin penuh semasa memuat senarai bulan. */
export function SkeSenarai({ bilangan = 3 }) {
  const { C } = useTheme()
  return (
    <div role="status" aria-label="Memuatkan" style={{ padding: 16 }}>
      {Array.from({ length: bilangan }, (_, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px", marginBottom: 8 }}>
          <Ske tinggi={40} lebar={40} jejari={10} />
          <div style={{ flex: 1 }}>
            <Ske tinggi={14} lebar="55%" style={{ marginBottom: 8 }} />
            <Ske tinggi={10} lebar="35%" />
          </div>
        </div>
      ))}
    </div>
  )
}
