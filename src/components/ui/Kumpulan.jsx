import { Check } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { gayaLabel } from "../../biro/magnet.js"
import { WAKTU_RONA } from "../../constants/theme.js"

/** Kad kumpulan baris (garis atas baris pertama disembunyikan oleh .kumpulan). `tonjol` = kumpulan hari ini. */
export function Kumpulan({ tonjol = false, style, children }) {
  const { C } = useTheme()
  return <div className="kumpulan" style={{ margin: "0 -6px", padding: "0 14px", borderRadius: 20, background: C.card, border: `1px solid ${C.border}`, boxShadow: tonjol ? `0 0 0 2px ${C.gold}` : C.shadow, ...style }}>{children}</div>
}

/** Tajuk satu hari dalam senarai; hari ini diberi lencana. */
export function TajukHari({ children, hariIni = false }) {
  const { C } = useTheme()
  return (
    <h2 style={{ fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, marginBottom: 8, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
      <span>{children}</span>
      {hariIni && <span style={{ fontSize: 14, fontWeight: "700", lineHeight: "20px", padding: "3px 11px", borderRadius: 13, background: C.navy, color: "white" }}>Hari ini</span>}
    </h2>
  )
}

/** Waktu dengan warnanya sendiri (sepadan dengan jadual cetak). `papan` = label papan imam dan bilal. */
export function LencanaWaktu({ waktu, besar, papan }) {
  const { C } = useTheme()
  if (papan) return <span style={{ ...gayaLabel("waktu", 32), width: 74, flexShrink: 0, fontSize: 15 }}>{waktu || "—"}</span>
  const [latar, teks] = C.rona[WAKTU_RONA[waktu] || "biru"]
  return <span style={{ width: besar ? 80 : 72, flexShrink: 0, padding: "5px 0", borderRadius: 11, textAlign: "center", fontSize: besar ? 16 : 14, lineHeight: "20px", fontWeight: "700", background: latar, color: teks }}>{waktu || "—"}</span>
}

/** Status kuliah: Hadir = tanda hijau; Ganti = biru; Tangguh = kuning; Batal = kelabu. `selesai` = pengganti sudah hadir (✓ Ganti). */
export function LencanaStatus({ status, label = status, selesai }) {
  const { C } = useTheme()
  if (status === "Hadir") return <span role="img" aria-label="Hadir" style={{ width: 30, height: 30, borderRadius: 15, flexShrink: 0, display: "grid", placeItems: "center", background: C.rona.hijau[0], color: C.rona.hijau[1] }}><Check size={20} strokeWidth={3} aria-hidden="true" /></span>
  const [latar, teks] = status === "Ganti" ? C.rona.biru : status === "Batal" ? [C.bg, C.txtMuted] : [C.warningLt, C.warningTxt]
  const tanda = selesai && status === "Ganti"
  return <span role={tanda ? "img" : undefined} aria-label={tanda ? "Ganti, sudah berlangsung" : undefined} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 14, lineHeight: "20px", fontWeight: "700", padding: tanda ? "4px 10px 4px 7px" : "4px 10px", borderRadius: 12, background: latar, color: teks, flexShrink: 0 }}>{tanda && <Check size={16} strokeWidth={3} aria-hidden="true" />}{label}</span>
}

/** Petak ikon berwarna di kiri baris. `rona={null}` = kelabu neutral. */
export function PetakIkon({ ikon: Ikon, rona = "biru", saiz = 42 }) {
  const { C } = useTheme()
  const [latar, teks] = rona ? C.rona[rona] : [C.bg, C.txtMuted]
  return <span aria-hidden="true" style={{ width: saiz, height: saiz, borderRadius: saiz * 0.31, flexShrink: 0, display: "grid", placeItems: "center", background: latar, color: teks }}><Ikon size={saiz > 36 ? 22 : 19} /></span>
}
