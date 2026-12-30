import { useTheme } from "../../context/ThemeContext.jsx"
import { jenisIkon } from "../../biro/ikonPegawai.js"
import { gayaMagnet } from "../../biro/magnet.js"
import { warnaMagnet } from "../../biro/pegawai.js"
import { ayatRakan, ayatTugas, ayatWaktu } from "../../biro/tugasSaya.js"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"

/** Satu tugas: warna dan ikon magnet, waktunya (yang sama digabungkan oleh `ikutHari`), dan rakan bertugas. */
export default function BarisTugas({ t, nama, tim }) {
  const { C } = useTheme()
  // Waktu yang diganti orang lain bukan magnet pegawai ini, jadi kekal kelabu
  const rupa = t.jenis === "diganti" ? { background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8 } : gayaMagnet(warnaMagnet(nama, t.peranan, tim), t.jenis === "ganti")
  return (
    <div style={{ padding: "13px 0", borderTop: `1px solid ${C.border}`, color: C.txt, overflowWrap: "anywhere" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", ...rupa, fontSize: 18, lineHeight: 1.35, fontWeight: "700" }}>{t.jenis !== "diganti" && <IkonPegawai jenis={jenisIkon(tim, nama, t.peranan) || t.peranan} saiz={26} />}<span>{ayatTugas(t)}</span></span>
      <span style={{ display: "block", marginTop: 6, fontSize: 17, fontWeight: "700", lineHeight: 1.4 }}>{ayatWaktu(t.waktu)}</span>
      {ayatRakan(t) && <span style={{ display: "block", marginTop: 2, fontSize: 16, lineHeight: 1.4, color: C.txtMuted }}>{ayatRakan(t)}</span>}
    </div>
  )
}
