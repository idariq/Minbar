import { ChevronRight } from "lucide-react"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { PetakIkon } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"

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

/** "Untuk bulan mana?": `senarai` = duaBulan(…); `menjana` = id bulan yang sedang dibuka atau dijana. */
export function TanyaBulan({ tajuk, senarai, menjana, onPilih, onTutup }) {
  return (
    <Helaian atas={tajuk} tajuk="Untuk bulan mana?" onTutup={onTutup}>
      <div>
        {senarai.map((b, i) => <BarisPilih key={b.id} disabled={!!menjana} tajuk={b.label} sub={menjana === b.id ? "Sedang dibuka…" : i ? "Bulan depan" : "Bulan ini"} onClick={() => onPilih(b)} />)}
      </div>
    </Helaian>
  )
}
