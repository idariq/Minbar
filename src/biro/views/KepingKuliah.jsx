import { ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import FotoBulat from "../../components/ui/FotoBulat.jsx"
import { LencanaStatus } from "../../components/ui/Kumpulan.jsx"
import { campur } from "../jana/kertas.js"
import { ronaPoster } from "../jana/ronaPoster.js"
import { kelasPegawai } from "../waktuSolat.js"

/** Satu kuliah sebagai kepingan kertas berwarna ikut program (sama seperti poster), dengan gambar penceramah.
 *  Tanpa `onClick` = baca sahaja. `foto={false}` jika gambar penceramah tidak dibekalkan (portal). */
export default function KepingKuliah({ slot, tajuk, sub, gambarUrl, foto = true, labelStatus, onClick }) {
  const { C, resolvedTheme } = useTheme()
  const gelap = resolvedTheme === "dark", rona = ronaPoster(slot)
  const Bekas = onClick ? "button" : "div"
  const status = slot.ditangguhJadual ? "Tangguh" : slot.status
  return (
    <Bekas type={onClick && "button"} onClick={onClick} style={{
      width: "100%", minHeight: foto ? 78 : 66, padding: "12px 14px 12px 18px", display: "flex", alignItems: "center", gap: 13, position: "relative", overflow: "hidden",
      border: "none", borderRadius: 18, background: gelap ? campur(C.card, rona.utama, 0.28) : campur("#ffffff", rona.utama, 0.1), boxShadow: gelap ? "0 2px 6px rgba(0,0,0,0.4)" : "0 2px 6px rgba(15,35,64,0.16)",
      color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: onClick && "pointer",
    }}>
      <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 7, background: rona.utama }} />
      {foto && <FotoBulat url={gambarUrl} rona={rona} saiz={54} logo={kelasPegawai(slot)} />}
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <span style={{ display: "block", fontSize: 14, fontWeight: "700", lineHeight: 1.4, color: gelap ? rona.cerah : campur(rona.utama, rona.gelap, 0.4) }}>{slot.waktu}{slot.muslimat ? " (Muslimat)" : ""}</span>
        <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3, color: /^Belum (ada|ditetapkan)/.test(tajuk) ? C.warningTxt : C.txt }}>{tajuk}</span>
        {sub && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</span>}
      </span>
      {status ? <LencanaStatus status={status} label={labelStatus} /> : onClick && <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />}
    </Bekas>
  )
}
