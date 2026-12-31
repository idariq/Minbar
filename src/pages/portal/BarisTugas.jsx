import { useTheme } from "../../context/ThemeContext.jsx"
import { jenisIkon } from "../../biro/ikonPegawai.js"
import { ronaPegawai } from "../../biro/magnet.js"
import { ayatRakan, ayatTugas, ayatWaktu } from "../../biro/tugasSaya.js"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"

/** Satu tugas: ikon dan warna jawatan, waktunya (yang sama digabungkan oleh `ikutHari`), dan rakan bertugas. */
export default function BarisTugas({ t, nama, tim }) {
  const { C } = useTheme()
  return (
    <div style={{ padding: "13px 0", borderTop: `1px solid ${C.border}`, color: C.txt, overflowWrap: "anywhere" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 12, ...(t.jenis === "diganti" ? { background: C.bg, color: C.txtMuted } : ronaPegawai(nama, t.peranan, tim)), fontSize: 18, lineHeight: 1.35, fontWeight: "700" }}>{t.jenis !== "diganti" && <IkonPegawai jenis={jenisIkon(tim, nama, t.peranan) || t.peranan} saiz={26} />}<span>{ayatTugas(t)}</span></span>
      <span style={{ display: "block", marginTop: 6, fontSize: 17, fontWeight: "700", lineHeight: 1.4 }}>{ayatWaktu(t.waktu)}</span>
      {ayatRakan(t) && <span style={{ display: "block", marginTop: 2, fontSize: 16, lineHeight: 1.4, color: C.txtMuted }}>{ayatRakan(t)}</span>}
    </div>
  )
}
