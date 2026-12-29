import { useRef, useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { jenisIkon } from "../../biro/ikonPegawai.js"
import { PERANAN, ronaPegawai } from "../../biro/pegawai.js"
import { formatTarikh, hariDari } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"
import { ikutHari } from "../../biro/tugasSaya.js"
import { Kumpulan, TajukHari } from "../../components/ui/Kumpulan.jsx"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"
import BarisTugas from "./BarisTugas.jsx"

const HARI = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]

/** Papan sebulan untuk seorang pegawai: susunan papan masjid (Ahad–Sabtu, lima baris; hujung bulan yang berlebihan masuk ke baris pertama),
 *  tetapi hanya tugasnya sendiri. Hari ditekan → butirannya di bawah. `baris` = hasil tugasSebulan. */
export default function PapanSaya({ nama, bulan, baris, kini }) {
  const { C } = useTheme()
  const tim = timData(bulan.data), hari = new Map(ikutHari(baris).map(h => [h.tarikh, h]))
  const [thn, bln] = bulan.bulan.split("-").map(Number), mula = new Date(thn, bln - 1, 1).getDay()
  const tarikh = Array.from({ length: new Date(thn, bln, 0).getDate() }, (_, i) => `${bulan.bulan}-${String(i + 1).padStart(2, "0")}`)
  const [pilih, setPilih] = useState(() => (tarikh.includes(kini.iso) ? kini.iso : hari.keys().next().value))
  const butiran = useRef(null)
  const buka = t => {
    setPilih(t)
    requestAnimationFrame(() => butiran.current?.scrollIntoView({ block: "nearest" }))
  }
  const dipilih = hari.get(pilih), adaGanti = baris.some(t => t.jenis !== "tugas")
  const titik = <span aria-hidden="true" style={{ display: "block", width: 11, height: 11, borderRadius: 5, boxSizing: "border-box", background: C.danger, border: `1.5px solid ${C.card}`, flexShrink: 0 }} />

  return <>
    <div role="group" aria-label={`Tugas ${bulan.label}`} style={{ margin: "0 -12px", padding: "8px 6px 7px", borderRadius: 20, background: C.card, border: `1px solid ${C.border}`, boxShadow: C.shadow, display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
      {HARI.map((h, i) => <span key={h} aria-hidden="true" style={{ gridColumn: i + 1, gridRow: 1, textAlign: "center", fontSize: 14, lineHeight: "20px", fontWeight: "700", color: C.txtMuted }}>{h}</span>)}
      {tarikh.map((t, i) => {
        const petak = (mula + i) % 35, tugas = hari.get(t)?.kumpulan || []
        const peranan = PERANAN.filter(([p]) => tugas.some(k => k.peranan === p && k.jenis !== "diganti")), ganti = tugas.some(k => k.jenis !== "tugas")
        const warna = peranan.map(([p]) => C.rona[ronaPegawai(nama, p, tim)] || [C.bg, C.txt]), dua = peranan.length > 1
        const garis = [t === kini.iso && `inset 0 0 0 3px ${C.gold}`, t === pilih && `0 0 0 2.5px ${C.navyTxt}`].filter(Boolean).join(", ")
        return (
          <button key={t} type="button" aria-pressed={t === pilih} aria-current={t === kini.iso ? "date" : undefined} onClick={() => buka(t)}
            aria-label={`${hariDari(t)}, ${formatTarikh(t)}: ${peranan.map(x => x[1]).join(" dan ") || "tiada tugas"}${ganti ? ", ada penggantian" : ""}`}
            style={{
              gridColumn: petak % 7 + 1, gridRow: Math.floor(petak / 7) + 2, position: "relative", minWidth: 0, height: 64, padding: 0, borderRadius: 12, cursor: "pointer", fontFamily: "inherit",
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: peranan.length ? "center" : "flex-start", paddingTop: peranan.length ? 0 : 4,
              border: `1px solid ${peranan.length && ronaPegawai(nama, peranan[0][0], tim) ? "transparent" : C.border}`, boxShadow: garis || "none",
              background: dua ? `linear-gradient(90deg, ${warna[0][0]} 50%, ${warna[1][0]} 50%)` : warna[0]?.[0] || "transparent", color: warna[0]?.[1] || C.txtMuted,
            }}>
            <span style={{ fontSize: 15, lineHeight: "18px", fontWeight: peranan.length ? "800" : "500", color: dua ? C.txt : "inherit" }}>{i + 1}</span>
            {peranan.length > 0 && <span style={{ display: "flex", gap: 1 }}>{peranan.map(([p], n) => <IkonPegawai key={p} jenis={jenisIkon(tim, nama, p) || p} saiz={dua ? 20 : 24} style={{ color: warna[n][1] }} />)}</span>}
            {peranan.length > 0 && !dua && <span style={{ fontSize: 14, lineHeight: "16px", fontWeight: "700" }}>{peranan[0][1]}</span>}
            {ganti && <span style={{ position: "absolute", top: 3, right: 3 }}>{titik}</span>}
          </button>
        )
      })}
    </div>
    {adaGanti && <p style={{ display: "flex", alignItems: "center", gap: 8, margin: "10px 2px 0", fontSize: 16, lineHeight: 1.4, color: C.txtMuted }}>{titik}Ada penggantian pada hari itu</p>}
    <section ref={butiran} aria-live="polite" aria-label="Butiran hari" style={{ marginTop: 18, scrollMarginBottom: 90 }}>
      <TajukHari hariIni={pilih === kini.iso}>{hariDari(pilih)}, {formatTarikh(pilih)}</TajukHari>
      {dipilih ? <Kumpulan tonjol={pilih === kini.iso}>{dipilih.kumpulan.map(k => <BarisTugas key={k.id} t={k} nama={nama} tim={tim} />)}</Kumpulan>
        : <p style={{ margin: "0 2px", fontSize: 17, lineHeight: 1.45, color: C.txt }}>Anda tidak bertugas pada hari ini.</p>}
    </section>
  </>
}
