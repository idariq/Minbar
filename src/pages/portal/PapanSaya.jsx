import { useRef, useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { jenisIkon } from "../../biro/ikonPegawai.js"
import { PERANAN, diganti, ronaPegawai, semuaSlot } from "../../biro/pegawai.js"
import { formatTarikh, hariDari } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"
import { ikutHari } from "../../biro/tugasSaya.js"
import { Kumpulan, LencanaWaktu, TajukHari } from "../../components/ui/Kumpulan.jsx"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"
import { PilNama } from "../pegawai/NamaPegawai.jsx"

const SEHARI = 5 // waktu solat
/** Bilangan waktu bertugas (bukan yang diganti orang lain) bagi satu peranan dalam sehari. */
const bilang = (kumpulan, peranan) => kumpulan.reduce((n, k) => n + (k.peranan === peranan && k.jenis !== "diganti" ? k.waktu.length : 0), 0)

/** Warna "#rrggbb" dipudarkan 60% ke arah putih (dikira di sini kerana color-mix tiada pada telefon lama). */
const pudar = hex => `#${[1, 3, 5].map(i => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * 0.4).toString(16).padStart(2, "0")).join("")}`

const HARI = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]

/** Papan sehari: lima waktu dengan imam dan bilalnya. Nama pegawai pautan ini sahaja yang berwarna supaya tugasnya terus nampak. */
function PapanHari({ slot, nama, tim, hariIni }) {
  const { C } = useTheme()
  const lain = { background: "transparent", color: C.txt, border: `1px solid ${C.border}`, fontWeight: "500" }
  return (
    <Kumpulan tonjol={hariIni} style={{ padding: "8px 10px 4px", margin: "0 -12px" }}>
      <div aria-hidden="true" style={{ display: "flex", gap: 8, paddingBottom: 6, fontSize: 16, lineHeight: 1.3, fontWeight: "700", color: C.txtMuted, textAlign: "center" }}><span style={{ width: 80, flexShrink: 0 }} />{PERANAN.map(([p, l]) => <span key={p} style={{ flex: 1 }}>{l}</span>)}</div>
      {slot.map(s => (
        <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderTop: `1px solid ${C.border}` }}>
          <LencanaWaktu besar waktu={s.waktu} />
          {PERANAN.map(([p, l]) => {
            const asal = s[`${p}Asal`]
            return <PilNama key={p} nama={s[p]} peranan={l} tim={tim} nota={diganti(s, p) && <span style={{ fontSize: 15 }}>ganti {asal === nama ? "anda" : asal}</span>} style={{ padding: "8px 9px", fontSize: 17, ...(s[p] === nama ? { boxShadow: `0 0 0 2px ${C.navyTxt}` } : lain) }} />
          })}
        </div>
      ))}
    </Kumpulan>
  )
}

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
  // Hari pertama yang bertugas sebahagian waktu sahaja, untuk contoh dalam penerangan
  const separa = [...hari.values()].map(h => PERANAN.map(([p]) => bilang(h.kumpulan, p)).filter(Boolean)).find(n => n.length === 1 && n[0] < SEHARI)?.[0]
  const nota = { display: "flex", alignItems: "center", gap: 8, margin: "10px 2px 0", fontSize: 16, lineHeight: 1.4, color: C.txtMuted }
  const bertugas = hari.get(pilih)?.kumpulan.some(k => k.jenis !== "diganti"), adaGanti = baris.some(t => t.jenis !== "tugas")
  const titik = <span aria-hidden="true" style={{ display: "block", width: 11, height: 11, borderRadius: 5, boxSizing: "border-box", background: C.danger, border: `1.5px solid ${C.card}`, flexShrink: 0 }} />

  return <>
    <div role="group" aria-label={`Tugas ${bulan.label}`} style={{ margin: "0 -12px", padding: "8px 6px 7px", borderRadius: 20, background: C.card, border: `1px solid ${C.border}`, boxShadow: C.shadow, display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
      {HARI.map((h, i) => <span key={h} aria-hidden="true" style={{ gridColumn: i + 1, gridRow: 1, textAlign: "center", fontSize: 14, lineHeight: "20px", fontWeight: "700", color: C.txtMuted }}>{h}</span>)}
      {tarikh.map((t, i) => {
        const petak = (mula + i) % 35, tugas = hari.get(t)?.kumpulan || []
        const peranan = PERANAN.map(([p, l]) => [p, l, bilang(tugas, p)]).filter(x => x[2]), ganti = tugas.some(k => k.jenis !== "tugas")
        const warna = peranan.map(([p]) => C.rona[ronaPegawai(nama, p, tim)] || [C.bg, C.txt]), dua = peranan.length > 1, sebahagian = peranan.length === 1 && peranan[0][2] < SEHARI
        const garis = [t === kini.iso && `inset 0 0 0 3px ${C.gold}`, t === pilih && `0 0 0 2.5px ${C.navyTxt}`].filter(Boolean).join(", ")
        return (
          <button key={t} type="button" aria-pressed={t === pilih} aria-current={t === kini.iso ? "date" : undefined} onClick={() => buka(t)}
            aria-label={`${hariDari(t)}, ${formatTarikh(t)}: ${peranan.map(([, l, n]) => (n < SEHARI ? `${l} ${n} waktu` : l)).join(" dan ") || "tiada tugas"}${ganti ? ", ada penggantian" : ""}`}
            style={{
              gridColumn: petak % 7 + 1, gridRow: Math.floor(petak / 7) + 2, position: "relative", minWidth: 0, height: 64, padding: 0, borderRadius: 12, cursor: "pointer", fontFamily: "inherit",
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: peranan.length ? "center" : "flex-start", paddingTop: peranan.length ? 0 : 4,
              border: sebahagian ? `1.5px solid ${warna[0][1]}` : `1px solid ${peranan.length && ronaPegawai(nama, peranan[0][0], tim) ? "transparent" : C.border}`, boxShadow: garis || "none",
              background: sebahagian ? pudar(warna[0][0]) : dua ? `linear-gradient(90deg, ${warna[0][0]} 50%, ${warna[1][0]} 50%)` : warna[0]?.[0] || "transparent", color: warna[0]?.[1] || C.txtMuted,
            }}>
            <span style={{ fontSize: 15, lineHeight: "18px", fontWeight: peranan.length ? "800" : "500", color: dua ? C.txt : "inherit", marginRight: ganti && i > 8 ? 8 : 0 }}>{i + 1}</span>
            {peranan.length > 0 && <span style={{ display: "flex", width: "100%" }}>{peranan.map(([p, l, n], i) => (
              <span key={p} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", color: warna[i][1], fontSize: 14, lineHeight: "16px", fontWeight: "700" }}>
                <IkonPegawai jenis={jenisIkon(tim, nama, p) || p} saiz={dua ? 21 : 24} />{dua ? n : sebahagian ? `${n}/${SEHARI}` : l}
              </span>
            ))}</span>}
            {ganti && <span style={{ position: "absolute", top: 3, right: 3 }}>{titik}</span>}
          </button>
        )
      })}
    </div>
    {separa && <p style={nota}><strong style={{ color: C.txt }}>{separa}/{SEHARI}</strong>{separa} daripada {SEHARI} waktu sahaja</p>}
    {adaGanti && <p style={{ ...nota, marginTop: separa ? 4 : 10 }}>{titik}Ada penggantian pada hari itu</p>}
    <section ref={butiran} aria-live="polite" aria-label="Butiran hari" style={{ marginTop: 18, scrollMarginBottom: 90 }}>
      <TajukHari hariIni={pilih === kini.iso}>{hariDari(pilih)}, {formatTarikh(pilih)}</TajukHari>
      {!bertugas && <p style={{ margin: "0 2px 10px", fontSize: 17, lineHeight: 1.45, color: C.txt }}>Anda tidak bertugas pada hari ini.</p>}
      <PapanHari slot={semuaSlot(bulan.data).filter(s => s.tarikh === pilih)} nama={nama} tim={tim} hariIni={pilih === kini.iso} />
    </section>
  </>
}
