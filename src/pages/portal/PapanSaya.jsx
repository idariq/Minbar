import { useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { jenisIkon } from "../../biro/ikonPegawai.js"
import { gayaLabel, gayaMagnet, pudar } from "../../biro/magnet.js"
import { PERANAN, WARNA_PAPAN, warnaMagnet } from "../../biro/pegawai.js"
import { formatTarikh, hariDari } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"
import { tugasBelumNampak } from "../../biro/paparanAwal.js"
import { ikutHari } from "../../biro/tugasSaya.js"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"
import { HelaianHari } from "./PapanHari.jsx"

const SEHARI = 5 // waktu solat
/** Bilangan waktu bertugas (bukan yang diganti orang lain) bagi satu peranan dalam sehari. */
const bilang = (kumpulan, peranan) => kumpulan.reduce((n, k) => n + (k.peranan === peranan && k.jenis !== "diganti" ? k.waktu.length : 0), 0)

const HARI = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]

/** Papan sebulan untuk seorang pegawai: susunan, warna dan bentuk papan masjid (Ahad–Sabtu, lima baris; hujung bulan yang berlebihan masuk ke baris pertama),
 *  tetapi hanya tugasnya sendiri. Hari ditekan → papan sehari dalam tetingkap. `baris` = hasil tugasSebulan. */
export default function PapanSaya({ nama, bulan, baris, kini, onTukar }) {
  const { C } = useTheme()
  const tim = timData(bulan.data), hari = new Map(ikutHari(baris).map(h => [h.tarikh, h]))
  const [thn, bln] = bulan.bulan.split("-").map(Number), mula = new Date(thn, bln - 1, 1).getDay()
  const tarikh = Array.from({ length: new Date(thn, bln, 0).getDate() }, (_, i) => `${bulan.bulan}-${String(i + 1).padStart(2, "0")}`)
  const belum = tugasBelumNampak(bulan.data, nama).length > 0 // sebahagian tugasnya belum boleh dilihat
  const [pilih, setPilih] = useState(null) // tarikh yang dibuka
  // Hari pertama yang bertugas sebahagian waktu sahaja, untuk contoh dalam penerangan
  const separa = [...hari.values()].map(h => PERANAN.map(([p]) => bilang(h.kumpulan, p)).filter(Boolean)).find(n => n.length === 1 && n[0] < SEHARI)?.[0]
  const nota = { display: "flex", alignItems: "center", gap: 8, margin: "10px 2px 0", fontSize: 16, lineHeight: 1.4, color: C.txtMuted }
  const adaGanti = baris.some(t => t.jenis !== "tugas")

  return <>
    <div role="group" aria-label={`Tugas ${bulan.label}`} style={{ margin: "0 -12px", padding: "8px 6px 7px", borderRadius: 16, background: C.card, border: `1px solid ${C.border}`, boxShadow: C.shadow, display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: "6px 4px" }}>
      {HARI.map((h, i) => <span key={h} aria-hidden="true" style={{ ...gayaLabel("hari", 24), gridColumn: i + 1, gridRow: 1, fontSize: 14 }}>{h}</span>)}
      {tarikh.map((t, i) => {
        const petak = (mula + i) % 35, tugas = hari.get(t)?.kumpulan || [], kiniHari = t === kini.iso
        const peranan = PERANAN.map(([p, l]) => [p, l, bilang(tugas, p)]).filter(x => x[2]), dua = peranan.length > 1
        const ganti = tugas.some(k => k.jenis !== "tugas")
        return (
          <button key={t} type="button" aria-haspopup="dialog" aria-current={kiniHari ? "date" : undefined} onClick={() => setPilih(t)}
            aria-label={`${hariDari(t)}, ${formatTarikh(t)}: ${peranan.map(([, l, n]) => (n < SEHARI ? `${l} ${n} waktu` : l)).join(" dan ") || (belum ? "tugas belum diketahui" : "tiada tugas")}${ganti ? ", ada penggantian" : ""}`}
            style={{ gridColumn: petak % 7 + 1, gridRow: Math.floor(petak / 7) + 2, minWidth: 0, height: 66, padding: 0, border: "none", background: "none", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", gap: 2, boxShadow: kiniHari ? `0 0 0 2.5px ${C.gold}` : "none" }}>
            <span style={{ ...gayaLabel(kiniHari ? "kini" : "tarikh", 20), width: "100%", fontSize: 15, fontWeight: "800" }}>{i + 1}</span>
            <span style={{ flex: 1, width: "100%", display: "flex", gap: 1 }}>
              {!peranan.length && <span style={{ flex: 1, boxSizing: "border-box", borderRadius: 8, border: ganti ? `3px solid ${WARNA_PAPAN.garis}` : `1px dashed ${C.border}` }} />}
              {peranan.map(([p, l, n]) => {
                const warna = warnaMagnet(nama, p, tim), berganti = tugas.some(k => k.peranan === p && k.jenis !== "tugas")
                return (
                  <span key={p} style={{ ...gayaMagnet(!dua && n < SEHARI ? pudar(warna) : warna, berganti, dua ? 2 : 3), flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: 14, lineHeight: "15px", fontWeight: "800" }}>
                    <IkonPegawai jenis={jenisIkon(tim, nama, p) || p} saiz={dua ? 18 : 24} />{dua ? n : n < SEHARI ? `${n}/${SEHARI}` : l}
                  </span>
                )
              })}
            </span>
          </button>
        )
      })}
    </div>
    <p style={{ ...nota, color: C.txt }}>Tekan satu hari untuk melihat waktunya.</p>
    {(separa || adaGanti) && <p style={{ ...nota, marginTop: 6, flexWrap: "wrap", gap: "4px 20px" }}>
      {separa && <span><strong style={{ color: C.txt }}>{separa}/{SEHARI}</strong> = {separa} waktu sahaja</span>}
      {adaGanti && <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><span aria-hidden="true" style={{ ...gayaMagnet("white", true), width: 26, height: 20, borderRadius: 6 }} />Penggantian</span>}
    </p>}
    {pilih && <HelaianHari tarikh={pilih} nama={nama} data={bulan.data} hariIni={pilih === kini.iso} onTukar={onTukar} onTutup={() => setPilih(null)} />}
  </>
}
