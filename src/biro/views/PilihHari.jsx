import { useTheme } from "../../context/ThemeContext.jsx"
import { formatTarikh, hariDari, tambahHari } from "../tarikh.js"

const SINGKAT = ["Isn", "Sel", "Rab", "Kha", "Jum", "Sab", "Ahd"]

/** Kalendar kecil (Isnin–Ahad) untuk memilih satu hari dengan sekali tekan; hari `mula`–`hingga` ditanda sebagai satu jalur.
 *  `minggu` = senarai ISO Isnin. `kos` = { iso: RM }. `boleh(iso)` = hari itu boleh ditekan. */
export default function PilihHari({ minggu, mula, hingga, kos, boleh, onPilih }) {
  const { C } = useTheme()
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: 6 }}>
      {minggu.flatMap(isnin => SINGKAT.map((h, i) => {
        const iso = tambahHari(isnin, i), aktif = boleh(iso), dalam = !!hingga && iso >= mula && iso <= hingga && iso.slice(0, 7) === mula.slice(0, 7)
        const awal = iso === mula, akhir = iso === hingga, hujung = dalam && (awal || akhir)
        const kiri = awal || i === 0, kanan = akhir || i === 6
        return (
          <div key={iso} style={{ background: dalam ? C.rona.hijau[0] : "none", borderRadius: `${kiri ? 15 : 0}px ${kanan ? 15 : 0}px ${kanan ? 15 : 0}px ${kiri ? 15 : 0}px` }}>
            <button type="button" disabled={!aktif} onClick={() => onPilih(iso)} aria-pressed={dalam} aria-label={`${hariDari(iso)}, ${formatTarikh(iso)}, ${kos[iso] ? `RM ${kos[iso]}` : "tiada saguhati"}`}
              style={{ width: "100%", height: 74, padding: 0, border: "none", borderRadius: 15, fontFamily: "inherit", lineHeight: 1.25, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, cursor: aktif ? "pointer" : "default", opacity: aktif || dalam ? 1 : 0.4, background: hujung ? C.hijauPadat : "none", color: hujung ? "white" : C.txt }}>
              <span style={{ fontSize: 13, fontWeight: "600" }}>{h}</span>
              <span style={{ fontSize: 20, fontWeight: "800" }}>{+iso.slice(8)}</span>
              <span style={{ fontSize: 13, fontWeight: "700", fontVariantNumeric: "tabular-nums", color: hujung ? "white" : dalam ? C.rona.hijau[1] : C.txtMuted }}>{aktif || dalam ? kos[iso] || "–" : "\u00a0"}</span>
            </button>
          </div>
        )
      }))}
    </div>
  )
}
