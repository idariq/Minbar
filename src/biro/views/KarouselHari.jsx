import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { formatTarikh, tambahHari } from "../tarikh.js"
import PilihHari from "./PilihHari.jsx"

/** Kalendar dua minggu semuka: leret atau tekan anak panah untuk minggu seterusnya, boleh merentas bulan.
 *  `minggu` = senarai ISO Isnin; `tunjuk` = ISO yang mesti kelihatan pada mulanya; `nota` = teks pada muka terakhir. Prop lain diteruskan kepada PilihHari. */
export default function KarouselHari({ minggu, tunjuk, nota, ...p }) {
  const { C } = useTheme()
  const muka = []
  for (let i = 0; i < minggu.length; i += 2) muka.push(minggu.slice(i, i + 2))
  const [awal] = useState(() => Math.max(0, muka.findLastIndex(m => m[0] <= tunjuk)))
  const [kini, setKini] = useState(awal)
  const ref = useRef(null)
  useEffect(() => { ref.current.scrollLeft = awal * ref.current.clientWidth }, [awal])

  const papar = muka[Math.min(kini, muka.length - 1)]
  const ke = i => ref.current.scrollTo({ left: i * ref.current.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  const anak = (arah, label, Ikon) => {
    const mati = !muka[kini + arah]
    return <button type="button" aria-label={label} disabled={mati} onClick={() => ke(kini + arah)} style={{ width: 48, height: 48, flexShrink: 0, borderRadius: "50%", border: `1px solid ${C.border}`, background: C.card, color: C.txt, display: "grid", placeItems: "center", cursor: mati ? "default" : "pointer", opacity: mati ? 0.35 : 1 }}><Ikon size={24} aria-hidden="true" /></button>
  }
  return (<>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px 8px" }}>
      {anak(-1, "Minggu sebelumnya", ChevronLeft)}
      <span aria-live="polite" style={{ fontSize: 17, fontWeight: "800" }}>{formatTarikh(papar[0])} – {formatTarikh(tambahHari(papar.at(-1), 6))}</span>
      {anak(1, "Minggu seterusnya", ChevronRight)}
    </div>
    <div ref={ref} className="tanpa-bar" onScroll={e => setKini(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth || 1)))}
      style={{ display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", overscrollBehaviorX: "contain", scrollbarWidth: "none" }}>
      {muka.map(m => <div key={m[0]} style={{ flex: "0 0 100%", minWidth: 0, scrollSnapAlign: "start", scrollSnapStop: "always" }}><PilihHari minggu={m} {...p} /></div>)}
    </div>
    {nota && kini >= muka.length - 1 && <p style={{ fontSize: 15, lineHeight: 1.4, color: C.txtMuted, padding: "8px 8px 0" }}>{nota}</p>}
  </>)
}
