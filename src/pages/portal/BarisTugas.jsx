import { useTheme } from "../../context/ThemeContext.jsx"
import { jenisIkon } from "../../biro/ikonPegawai.js"
import { gayaMagnet } from "../../biro/magnet.js"
import { warnaMagnet } from "../../biro/pegawai.js"
import { ayatRakan, ayatTugas } from "../../biro/tugasSaya.js"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"

/** Satu tugas: waktunya (yang sama digabungkan oleh `ikutHari`), tugas dalam warna dan ikon magnet, dan rakan bertugas. */
export default function BarisTugas({ t, nama, tim }) {
  const { C } = useTheme()
  // Waktu yang diganti orang lain bukan magnet pegawai ini, jadi kekal kelabu
  const rupa = t.jenis === "diganti" ? { background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8 } : gayaMagnet(warnaMagnet(nama, t.peranan, tim), t.jenis === "ganti")
  return (
    <div style={{ padding: "13px 0", borderTop: `1px solid ${C.border}`, color: C.txt, overflowWrap: "anywhere" }}>
      <span style={{ display: "block", fontSize: 17, fontWeight: "700", lineHeight: 1.4, marginBottom: 6 }}>{t.waktu.length === 5 ? "Semua waktu" : t.waktu.join(", ")}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", ...rupa, fontSize: 18, lineHeight: 1.35, fontWeight: "700" }}>{t.jenis !== "diganti" && <IkonPegawai jenis={jenisIkon(tim, nama, t.peranan) || t.peranan} saiz={26} />}<span>{ayatTugas(t)}</span></span>
      {ayatRakan(t) && <span style={{ display: "block", marginTop: 5, fontSize: 16, lineHeight: 1.4, color: C.txtMuted }}>{ayatRakan(t)}</span>}
    </div>
  )
}
