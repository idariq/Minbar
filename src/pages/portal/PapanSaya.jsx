import { useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { ronaPegawai } from "../../biro/magnet.js"
import { PERANAN, semuaSlot } from "../../biro/pegawai.js"
import { tarikhPenuh, hariDari } from "../../biro/tarikh.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { tugasBelumNampak } from "../../biro/paparanAwal.js"
import { ikutHari } from "../../biro/tugasSaya.js"
import { HelaianHari } from "./HelaianHari.jsx"

const SEHARI = 5 // waktu solat
/** Bilangan waktu bertugas (bukan yang diganti orang lain) bagi satu peranan dalam sehari. */
const bilang = (kumpulan, peranan) => kumpulan.reduce((n, k) => n + (k.peranan === peranan && k.jenis !== "diganti" ? k.waktu.length : 0), 0)

const HARI = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]

/** Kalendar sebulan untuk seorang pegawai: tugasnya sendiri berwarna, pegawai lain dalam jawatan yang sama sebagai nama kelabu (dua jawatan: imam di atas, bilal di bawah). Susunan harinya seperti papan masjid (Ahad–Sabtu, lima baris; hujung bulan yang berlebihan masuk ke baris pertama),
 *  tetapi warnanya lembut mengikut tema; titik biru gelap = penggantian. Hari ditekan → papan sehari dalam tetingkap. `baris` = hasil tugasSebulan; `ganti` dan `onTukar` diserahkan kepada HelaianHari. */
export default function PapanSaya({ nama, bulan, baris, kini, ganti, onTukar }) {
  const { C } = useTheme()
  const tim = timData(bulan.data), hari = new Map(ikutHari(baris).map(h => [h.tarikh, h]))
  const [thn, bln] = bulan.bulan.split("-").map(Number), mula = new Date(thn, bln - 1, 1).getDay()
  const tarikh = Array.from({ length: new Date(thn, bln, 0).getDate() }, (_, i) => `${bulan.bulan}-${String(i + 1).padStart(2, "0")}`)
  const belum = tugasBelumNampak(bulan.data, nama).length > 0 // sebahagian tugasnya belum boleh dilihat
  const [pilih, setPilih] = useState(null) // tarikh yang dibuka
  const slot = semuaSlot(bulan.data)
  // Nama orang lain dipaparkan bagi jawatan sendiri sahaja (noja: bilal); peranan lain hanya pada hari dia sendiri memegangnya
  const jawatan = PERANAN.map(([p]) => p).filter(p => giliran(tim, p).includes(nama) || (p === "bilal" && nama === tim.noja)), bergiliran = jawatan.length > 0 && nama !== tim.noja
  const papar = PERANAN.filter(([p]) => jawatan.includes(p) || baris.some(t => t.peranan === p && t.jenis !== "diganti")), dua = papar.length > 1
  /** Pegawai lain yang bertugas pada hari itu; yang paling banyak waktunya jika lebih daripada seorang. */
  const lain = (t, p) => {
    if (!jawatan.includes(p)) return ""
    const kira = new Map()
    for (const s of slot) if (s.tarikh === t && s[p] && s[p] !== nama) kira.set(s[p], (kira.get(s[p]) || 0) + 1)
    return [...kira].sort((a, b) => b[1] - a[1])[0]?.[0] || ""
  }
  // Hari pertama yang bertugas sebahagian waktu sahaja, untuk contoh dalam penerangan
  const separa = [...hari.values()].map(h => PERANAN.map(([p]) => bilang(h.kumpulan, p)).filter(Boolean)).find(n => n.length === 1 && n[0] < SEHARI)?.[0]
  const nota = { display: "flex", alignItems: "center", gap: 8, margin: "10px 2px 0", fontSize: 16, lineHeight: 1.4, color: C.txtMuted }
  const titik = { boxSizing: "border-box", width: 13, height: 13, borderRadius: "50%", background: C.navyTxt, border: "2px solid white" }
  const adaGanti = baris.some(t => t.jenis !== "tugas")

  return <>
    <div role="group" aria-label={`Tugas ${bulan.label}`} style={{ margin: "0 -12px", padding: "8px 6px 7px", borderRadius: 16, background: C.card, border: `1px solid ${C.border}`, boxShadow: C.shadow, display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: "6px 4px" }}>
      {HARI.map((h, i) => <span key={h} aria-hidden="true" style={{ gridColumn: i + 1, gridRow: 1, textAlign: "center", fontSize: 14, lineHeight: "22px", fontWeight: "600", color: C.txtMuted }}>{h}</span>)}
      {tarikh.map((t, i) => {
        const petak = (mula + i) % 35, tugas = hari.get(t)?.kumpulan || [], kiniHari = t === kini.iso
        const peranan = PERANAN.map(([p, l]) => [p, l, bilang(tugas, p)]).filter(x => x[2])
        const adaTanda = tugas.some(k => k.jenis !== "tugas")
        return (
          <button key={t} type="button" aria-haspopup="dialog" aria-current={kiniHari ? "date" : undefined} onClick={() => setPilih(t)}
            aria-label={`${hariDari(t)}, ${tarikhPenuh(t)}: ${peranan.map(([, l, n]) => (n < SEHARI ? `${l} ${n} waktu` : l)).join(" dan ") || (belum ? "tugas belum diketahui" : "tiada tugas")}${papar.map(([p, l]) => (bilang(tugas, p) ? "" : lain(t, p) && `, ${l} ${lain(t, p)}`)).join("")}${adaTanda ? ", ada penggantian" : ""}`}
            style={{ position: "relative", gridColumn: petak % 7 + 1, gridRow: Math.floor(petak / 7) + 2, minWidth: 0, height: dua ? 72 : 56, padding: 0, border: "none", background: "none", borderRadius: 12, cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", gap: 2, boxShadow: kiniHari ? `0 0 0 2.5px ${C.gold}` : "none" }}>
            <span style={{ width: "100%", borderRadius: "10px 10px 4px 4px", textAlign: "center", fontSize: 15, lineHeight: "20px", fontWeight: kiniHari || peranan.length ? "800" : "500", background: kiniHari ? C.navy : "none", color: kiniHari ? "white" : peranan.length ? C.txt : C.txtMuted }}>{i + 1}</span>
            <span className="kotak-papan" style={{ flex: 1, width: "100%", minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 2 }}>
              {papar.map(([p, l]) => {
                const n = bilang(tugas, p)
                if (n) return (
                  <span key={p} style={{ height: 24, borderRadius: 9, ...ronaPegawai(nama, p, tim), textAlign: "center", fontSize: 14, lineHeight: "24px", fontWeight: "800" }}>
                    {n < SEHARI ? `${n}/${SEHARI}` : l}
                  </span>
                )
                const x = lain(t, p)
                return x && <span key={p} style={{ fontSize: "clamp(12px, 3.35vw, 14px)", lineHeight: "18px", fontWeight: "500", letterSpacing: "-0.03em", color: C.txtMuted, whiteSpace: "nowrap", textAlign: "center" }}>{x}</span>
              })}
            </span>
            {adaTanda && <span aria-hidden="true" style={{ ...titik, position: "absolute", top: 16, right: -1 }} />}
          </button>
        )
      })}
    </div>
    <p style={{ ...nota, color: C.txt }}>{ganti && onTukar && bulan.data.dikunci ? (bergiliran ? "Tekan hari untuk ganti atau tukar tugas." : "Tekan hari untuk ganti.") : "Tekan satu hari untuk melihat waktunya."}</p>
    {dua && papar.every(([p]) => slot.some(x => x[p])) && <p style={{ ...nota, marginTop: 4 }}>Petak atas imam, petak bawah bilal.</p>}
    {(separa || adaGanti) && <p style={{ ...nota, marginTop: 6, flexWrap: "wrap", gap: "4px 20px" }}>
      {separa && <span><strong style={{ color: C.txt }}>{separa}/{SEHARI}</strong> = {separa} waktu sahaja</span>}
      {adaGanti && <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><span aria-hidden="true" style={titik} />Penggantian</span>}
    </p>}
    {pilih && <HelaianHari tarikh={pilih} nama={nama} data={bulan.data} hariIni={pilih === kini.iso} ganti={ganti} onTukar={onTukar} onTutup={() => setPilih(null)} />}
  </>
}
