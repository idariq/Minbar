import { useEffect, useRef } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useSkrinLebar } from "../../hooks/useSkrinLebar.js"
import { gayaLabel } from "../../biro/magnet.js"
import { NAMA_WAKTU, PERANAN, WARNA_PAPAN, diganti, mingguPaparan, warnaMagnet } from "../../biro/pegawai.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"
import GelungMinggu from "./GelungMinggu.jsx"
import IkonPegawai from "./IkonPegawai.jsx"

const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"]
const SINGKAT = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]
// Jarak antara waktu membesar sedikit pada telefon yang tinggi
const JARAK = "clamp(1px, calc((var(--tinggi-minggu) - 386px) / 40), 3px) 1.5px"

/** Papan yang sudah dikunci, untuk diubah: tekan satu nama atau satu tarikh, `onPilih({ tarikh, peranan, id })` membuka ruang kerjanya (UbahTugas).
 *  Tiada apa-apa berubah pada papan ini sendiri. Telefon: seminggu, imam di atas bilal dalam satu kotak berkembar. Skrin lebar: sebulan, bersebelahan. */
export default function PapanUbah({ data, mingguKe, onMinggu, hariIni, tabMinggu, onPilih }) {
  const { C } = useTheme()
  const lebar = useSkrinLebar(), tim = timData(data), minggu = mingguPaparan(data)
  const luar = { borderRadius: 8, margin: 1.5, background: `${C.border}80` }

  // Skrin lebar: sebulan ditatal, bermula pada minggu yang sedang dilihat
  const refMinggu = useRef(null)
  useEffect(() => { const el = refMinggu.current; if (lebar && el) el.parentElement.scrollTop = el.offsetTop - el.parentElement.offsetTop }, [lebar])

  const papan = minggu.map((m, i) => {
    const hari = HARI.map((_, h) => m.slots.filter(s => new Date(`${s.tarikh}T00:00:00`).getDay() === h))
    return (
      <section key={m.ke} ref={i === mingguKe ? refMinggu : undefined} inert={!lebar && i !== mingguKe} aria-label={m.label} style={{ display: "grid", gridTemplateColumns: "54px repeat(7, minmax(0, 1fr))", color: C.txt, ...(lebar ? { padding: "4px 14px 14px" } : { padding: "2px 3px 0", height: "var(--tinggi-minggu)", boxSizing: "border-box", scrollSnapAlign: "start", scrollSnapStop: "always", gridTemplateRows: "44px repeat(5, minmax(68px, 1fr))" }) }}>
        {lebar ? <h2 aria-label={m.label} style={{ alignSelf: "center", textAlign: "center", fontSize: 17, fontWeight: "800" }}>M{m.ke}</h2> : <span />}
        {hari.map(([s], h) => s ? (
          <button key={h} type="button" onClick={() => onPilih({ tarikh: s.tarikh })} aria-label={`Ubah sehari: ${s.hari}, ${tarikhPenuh(s.tarikh)}${s.tarikh === hariIni ? " (hari ini)" : ""}`} style={{ minWidth: 0, minHeight: lebar ? 50 : 44, padding: 1.5, border: "none", background: "none", color: "inherit", cursor: "pointer" }}>
            <span style={{ height: "100%", ...gayaLabel(s.tarikh === hariIni ? "kini" : "tarikh", "100%"), display: "flex", flexDirection: lebar ? "row" : "column", alignItems: "center", justifyContent: "center", gap: lebar ? 6 : 0, lineHeight: 1.15 }}>
              <span style={{ fontSize: 13, fontWeight: "600" }}>{lebar ? s.hari : SINGKAT[h]}</span><span style={{ fontSize: 17, fontWeight: "800" }}>{+s.tarikh.slice(8)}</span>
            </span>
          </button>
        ) : <span key={h} aria-hidden="true" className="petak-luar" style={{ ...luar, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: "600", color: C.txtMuted }}>{lebar ? HARI[h] : SINGKAT[h]}</span>)}
        {NAMA_WAKTU.map(w => [
          <span key={w} style={{ ...gayaLabel("waktu", 30), alignSelf: "center", margin: "0 2px 0 1px", fontSize: 13, letterSpacing: "-0.06em", whiteSpace: "nowrap" }}>{w}</span>,
          ...hari.map((slots, h) => {
            const s = slots.find(x => x.waktu === w)
            if (!s) return <span key={w + h} aria-hidden="true" className="petak-luar" style={{ ...luar, marginInline: lebar ? 2.5 : 1.5 }} />
            return (
              <span key={w + h} style={{ position: "relative", minWidth: 0, display: "flex", flexDirection: lebar ? "row" : "column", margin: lebar ? "2px 3px" : JARAK, borderRadius: 9, overflow: "hidden" }}>
                {PERANAN.map(([p, l], i) => {
                  const nama = s[p] || "", ganti = diganti(s, p)
                  return (
                    <button key={p} type="button" className="kotak-papan" onClick={() => onPilih({ tarikh: s.tarikh, peranan: p, id: s.id })}
                      aria-label={`${s.hari}, ${tarikhPenuh(s.tarikh)}, ${w}, ${l.toLowerCase()}: ${nama}${ganti ? `, ganti ${s[`${p}Asal`]}` : ""}`}
                      style={{ flex: 1, minWidth: 0, minHeight: 0, padding: 0, border: "none", background: "none", cursor: "pointer" }}>
                      <span style={{ height: "100%", boxSizing: "border-box", background: warnaMagnet(nama, p, tim), color: WARNA_PAPAN.tinta, borderRadius: lebar ? (i ? "0 9px 9px 0" : "9px 0 0 9px") : i ? "0 0 9px 9px" : "9px 9px 0 0", ...(i && { [lebar ? "borderLeft" : "borderTop"]: `1px solid ${WARNA_PAPAN.garis}59` }), ...(ganti && { boxShadow: `inset 0 0 0 2.5px ${WARNA_PAPAN.garis}` }), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden", whiteSpace: nama.length > 7 && !lebar ? "normal" : "nowrap", overflowWrap: "anywhere", textAlign: "center", lineHeight: 1.05, fontSize: nama.length > 7 && !lebar ? 11.5 : nama.length > 6 ? "clamp(11.5px, 3.05vw, 14px)" : "clamp(11.5px, 3.4vw, 14px)", fontWeight: "700", letterSpacing: nama.length > 6 && !lebar ? (ganti ? "-0.09em" : "-0.06em") : "-0.05em" }}>
                        {(lebar || nama.length <= 7) && <IkonPegawai className="ikon-kotak" nama={nama} peranan={p} tim={tim} saiz={15} />}{nama}
                      </span>
                    </button>
                  )
                })}
                <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: 9, border: `1px solid ${WARNA_PAPAN.garis}`, pointerEvents: "none" }} />
              </span>
            )
          }),
        ])}
      </section>
    )
  })

  if (lebar) return <div className="papan-lebar" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "clip" }}>{papan}</div>
  return <GelungMinggu ke={mingguKe} onKe={onMinggu} jumlah={minggu.length} min={386} maks={600} kepala={tabMinggu}>{papan}</GelungMinggu>
}
