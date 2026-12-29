import { Sun, CalendarDays, Users2, Wallet } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

const TAB_UTAMA = [
  { kunci: "utama", label: "Hari ini", ikon: Sun },
  { kunci: "kuliah", label: "Kuliah", ikon: CalendarDays },
  { kunci: "pegawai", label: "Pegawai", ikon: Users2 },
  { kunci: "wang", label: "Bendahari", ikon: Wallet },
]

/** Bar navigasi bawah (corak Idariq): 4 tab, ikon tab aktif dalam pil navy. `besar` = label lebih besar (pautan pegawai). */
export default function BottomNav({ aktif, onTukar, senarai = TAB_UTAMA, besar, label: labelNav = "Navigasi utama" }) {
  const { C } = useTheme()
  return (
    <nav aria-label={labelNav} style={{
      position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 600, zIndex: 50,
      background: C.card, borderTop: `1px solid ${C.border}`, boxShadow: "0 -2px 12px rgba(15,23,42,0.06)",
      display: "flex", paddingBottom: "env(safe-area-inset-bottom)",
    }}>
      {senarai.map(({ kunci, label, ikon: Ikon }) => {
        const on = aktif === kunci
        return (
          <button key={kunci} type="button" onClick={() => onTukar(kunci)} aria-current={on ? "page" : undefined}
            style={{
              flex: 1, minHeight: 66, border: "none", background: "none", cursor: "pointer", position: "relative",
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2,
              color: on ? C.navyTxt : C.txtMuted, fontSize: besar ? 16 : 14, lineHeight: besar ? "20px" : "18px", fontWeight: on ? "800" : "600",
            }}>
            <span aria-hidden="true" style={{ width: 58, height: 30, borderRadius: 15, display: "grid", placeItems: "center", background: on ? C.navy : "transparent", color: on ? "white" : "inherit" }}><Ikon size={22} strokeWidth={on ? 2.4 : 2} /></span>
            {label}
          </button>
        )
      })}
    </nav>
  )
}
