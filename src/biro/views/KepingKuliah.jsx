import { ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import FotoBulat from "../../components/ui/FotoBulat.jsx"
import { LencanaStatus } from "../../components/ui/Kumpulan.jsx"
import { useKini } from "../../hooks/useKini.js"
import { getNamaProgram } from "../program.js"
import { digantikan, gantiSelesai, ikonSlot, labelKelas, statusSlot } from "../slot.js"
import { useKeping } from "./keping.js"

/** Satu kuliah sebagai kepingan kertas berwarna ikut program (sama seperti poster), dengan gambar penceramah.
 *  Tanpa `onClick` = baca sahaja. `foto={false}` jika gambar penceramah tidak dibekalkan (portal).
 *  `tindih` = program besar yang bertindih dengan kuliah ini (perluBatal), sebagai ingatan untuk membatalkannya.
 *  `iso` = tarikh kuliah, untuk tanda ✓ pada Ganti yang sudah berlangsung. */
export default function KepingKuliah({ slot, iso, tajuk, sub, gambarUrl, foto = true, labelStatus, tindih, onClick }) {
  const { C } = useTheme()
  const kini = useKini()
  const { rona, kad, jalur, label } = useKeping(slot)
  const Bekas = onClick ? "button" : "div"
  const status = statusSlot(slot), kelas = labelKelas(slot)
  return (
    <Bekas type={onClick && "button"} onClick={onClick} style={{
      width: "100%", minHeight: foto ? 78 : 66, padding: "12px 14px 12px 18px", display: "flex", alignItems: "center", gap: 13,
      ...kad, border: "none", fontFamily: "inherit", textAlign: "left", cursor: onClick && "pointer",
    }}>
      <span aria-hidden="true" style={jalur} />
      {foto && <FotoBulat url={gambarUrl} rona={rona} saiz={54} ikon={ikonSlot(slot)} />}
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <span style={label}>{slot.waktu}{kelas && kelas !== tajuk && `, ${kelas}`}{slot.muslimat ? " (Muslimat)" : ""}</span>
        <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3, color: /^Belum (ada|ditetapkan)/.test(tajuk) ? C.warningTxt : C.txt }}>{tajuk}</span>
        {sub && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</span>}
        {digantikan(slot) && <span style={{ display: "block", fontSize: 14, fontWeight: "600", lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>Menggantikan {digantikan(slot)}</span>}
        {tindih && <span style={{ display: "inline-block", fontSize: 14, fontWeight: "700", lineHeight: 1.4, color: C.warningTxt, background: C.warningLt, borderRadius: 10, padding: "5px 10px", marginTop: 6 }}>Bertindih dengan {getNamaProgram(tindih)}. Batalkan?</span>}
      </span>
      {status ? <LencanaStatus status={status} label={labelStatus} selesai={gantiSelesai(slot, iso, kini)} /> : onClick && <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />}
    </Bekas>
  )
}
