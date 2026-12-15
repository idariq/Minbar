import { ArrowLeft } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

/** Bar tajuk seragam (navy + garis emas — identiti Minbar), corak sama BarTajuk Idariq.
 *  `onKembali` (opsyenal) → butang kembali bulat 44px berlabel. `sub` = baris emas kecil di bawah tajuk.
 *  `kanan` = slot tindakan/status di hujung kanan. */
export default function BarTajuk({ tajuk, sub, onKembali, kanan, tarasKembali = "Kembali" }) {
  const { C } = useTheme()
  return (
    <header style={{
      background: `linear-gradient(135deg, ${C.navy} 0%, ${C.navyDk} 100%)`, borderBottom: `2.5px solid ${C.gold}`,
      minHeight: 60, padding: "6px 8px 6px 6px", display: "flex", alignItems: "center", gap: 4, flexShrink: 0,
      position: "sticky", top: 0, zIndex: 40,
    }}>
      {onKembali && (
        <button type="button" onClick={onKembali} aria-label={tarasKembali} style={{
          width: 44, height: 44, borderRadius: "50%", border: "none", background: "none", color: "white", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}><ArrowLeft size={22} aria-hidden="true" /></button>
      )}
      <div style={{ flex: 1, minWidth: 0, padding: onKembali ? "0 4px" : "0 10px" }}>
        <h1 style={{ fontWeight: "700", fontSize: 16, lineHeight: 1.25, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tajuk}</h1>
        {sub && <div style={{ fontSize: 12, color: C.gold, letterSpacing: 0.5, marginTop: 1 }}>{sub}</div>}
      </div>
      {kanan}
    </header>
  )
}
