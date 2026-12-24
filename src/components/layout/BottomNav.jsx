import { Sun, CalendarDays, Wallet, Users2, Ellipsis } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"

const TAB_UTAMA = [
  { kunci: "utama", label: "Hari ini", ikon: Sun },
  { kunci: "kuliah", label: "Jadual", ikon: CalendarDays },
  { kunci: "wang", label: "Wang", ikon: Wallet },
  { kunci: "pegawai", label: "Pegawai", ikon: Users2 },
  { kunci: "lagi", label: "Lagi", ikon: Ellipsis },
]

/** Bar navigasi bawah (corak Idariq): 5 tab, tab aktif ditanda penunjuk emas + warna navyTxt. */
export default function BottomNav({ aktif, onTukar, senarai = TAB_UTAMA, label: labelNav = "Navigasi utama" }) {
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
              flex: 1, minHeight: 58, border: "none", background: "none", cursor: "pointer", position: "relative",
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3,
              color: on ? C.navyTxt : C.txtMuted, fontSize: 12, fontWeight: on ? "700" : "600",
            }}>
            {on && <span aria-hidden="true" style={{ position: "absolute", top: 0, width: 28, height: 3, borderRadius: "0 0 3px 3px", background: C.gold }} />}
            <Ikon size={22} strokeWidth={on ? 2.4 : 2} aria-hidden="true" />
            {label}
          </button>
        )
      })}
    </nav>
  )
}
