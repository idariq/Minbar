import { useTheme } from "../../context/ThemeContext.jsx"
import FotoBulat from "../../components/ui/FotoBulat.jsx"
import { ronaPoster } from "../../biro/jana/ronaPoster.js"
import { semuaSlot } from "../../biro/pegawai.js"
import { ayatKendali } from "../../biro/programPegawai.js"
import { ikonSlot } from "../../biro/slot.js"

/** Program yang dikendalikan imam (atau imam dan bilal) Maghrib pada hari itu, cth. Majlis Yasin dan Tahlil. `data.program` daripada useJadualSaya. Diletakkan di atas papan supaya nampak tanpa menatal. */
export default function NotaProgram({ tarikh, nama, data, latar }) {
  const { C } = useTheme()
  const program = (data?.program || []).filter(x => x.tarikh === tarikh && !x.tangguh)
  const maghrib = semuaSlot(data).find(s => s.tarikh === tarikh && s.waktu === "Maghrib")
  return program.map(x => {
    const slot = { waktu: x.waktu, penceramah: "Pegawai Bertugas", jenisProgram: x.program }, ikon = ikonSlot(slot), ayat = ayatKendali(x.kendali, maghrib, nama)
    return (
      <div key={x.slot} role="note" style={{ margin: "0 0 14px", padding: "11px 14px", borderRadius: 16, display: "flex", alignItems: "center", gap: 12, background: latar || C.bg, border: `1px solid ${C.border}`, color: C.txt }}>
        {ikon && <FotoBulat ikon={ikon} rona={ronaPoster(slot)} saiz={42} />}
        <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, overflowWrap: "anywhere" }}>
          <strong style={{ display: "block", fontWeight: "700" }}>{x.waktu}: {x.program}</strong>
          {ayat}
        </span>
      </div>
    )
  })
}
