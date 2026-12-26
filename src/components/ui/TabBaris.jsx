import { useTheme } from "../../context/ThemeContext.jsx"

/** Pilihan tab atas (pil penuh pada tab aktif). `tab` = [{ kunci, label, ikon }], `aktif` = kunci semasa. */
export default function TabBaris({ tab, aktif, onTukar, label = "Tab", style }) {
  const { C } = useTheme()
  return (
    <div role="tablist" aria-label={label} style={{ display: "flex", gap: 5, margin: "4px 20px 6px", padding: 5, borderRadius: 19, background: C.card, border: `1px solid ${C.border}`, flexShrink: 0, ...style }}>
      {tab.map(({ kunci, label: teks, ikon }) => {
        const pilih = aktif === kunci
        return (
          <button key={kunci} role="tab" aria-selected={pilih} onClick={() => onTukar(kunci)}
            style={{ minHeight: 46, flex: 1, padding: 0, borderRadius: 14, border: "none", background: pilih ? C.navy : "transparent", cursor: "pointer", fontSize: 15, fontWeight: "700", fontFamily: "inherit",
              color: pilih ? "white" : C.txt, display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
            {ikon} {teks}
          </button>
        )
      })}
    </div>
  )
}
