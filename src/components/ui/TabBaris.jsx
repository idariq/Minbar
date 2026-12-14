import { useTheme } from "../../context/ThemeContext.jsx"

/** Baris tab atas (garis bawah pada tab aktif). `tab` = [{ kunci, label, ikon }], `aktif` = kunci semasa. */
export default function TabBaris({ tab, aktif, onTukar, label = "Tab" }) {
  const { C } = useTheme()
  return (
    <div role="tablist" aria-label={label} style={{ display: "flex", background: C.card, borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
      {tab.map(({ kunci, label: teks, ikon }) => {
        const pilih = aktif === kunci
        return (
          <button key={kunci} role="tab" aria-selected={pilih} onClick={() => onTukar(kunci)}
            style={{ minHeight: 44, flex: 1, padding: "11px 0", border: "none", background: "none", cursor: "pointer", fontSize: 13, fontWeight: "700", fontFamily: "inherit",
              color: pilih ? C.navyTxt : C.txtMuted, borderBottom: pilih ? `3px solid ${C.navyTxt}` : "3px solid transparent", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
            {ikon} {teks}
          </button>
        )
      })}
    </div>
  )
}
