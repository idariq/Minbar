import { CalendarDays, ChevronRight } from "lucide-react"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { PetakIkon } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { julatMinggu, mingguJadual } from "../jana/jadualWa.js"

/** Satu pilihan dalam helaian Kongsi. `menjana` = kunci hasil yang sedang dijana (semua pilihan ditutup sementara). */
export function BarisKongsi({ kunci, ikon, rona, tajuk, huraian, menjana, onClick }) {
  const { C } = useTheme()
  return (
    <button type="button" onClick={onClick} disabled={!!menjana} style={{ width: "100%", minHeight: 68, display: "flex", alignItems: "center", gap: 14, padding: "10px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer", opacity: menjana && menjana !== kunci ? 0.45 : 1 }}>
      <PetakIkon ikon={ikon} rona={rona} />
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 16, fontWeight: "700" }}>{tajuk}</span><span style={{ display: "block", fontSize: 14, color: C.txtMuted }}>{menjana === kunci ? "Sedang dijana…" : huraian}</span></span>
      <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
    </button>
  )
}

/** Pilih minggu untuk jadual WhatsApp: minggu ini di atas sekali, kemudian minggu lain ikut turutan. `onPilih(kunci, minggu)`. */
export function PilihMingguWa({ data, bulan, hariIni, menjana, onPilih, onTutup }) {
  const kiniDalam = m => hariIni >= m.dari && hariIni <= m.hingga
  const minggu = mingguJadual(data, bulan).sort((a, b) => kiniDalam(b) - kiniDalam(a) || a.ke - b.ke)
  return (
    <Helaian tajuk="Jadual untuk WhatsApp" sub="Pilih minggu" onTutup={onTutup}>
      <div>
        {minggu.map(m => (
          <BarisPilih key={m.ke} disabled={!!menjana} tajuk={`Minggu ${m.ke}, ${julatMinggu(m)}`}
            sub={menjana === `wa${m.ke}` ? "Sedang dijana…" : `${kiniDalam(m) ? "Minggu ini, " : ""}${m.slots.length} kuliah`} onClick={() => onPilih(`wa${m.ke}`, m)} />
        ))}
        {!minggu.length && <KeadaanKosong ikon={CalendarDays} mesej="Belum ada kuliah bulan ini" petunjuk="Isi penceramah dalam jadual dahulu." />}
      </div>
    </Helaian>
  )
}
