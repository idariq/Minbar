import { useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { ayatBaki, bakiGanti, bolehUrus } from "../../biro/urusGanti.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { PilihSatu } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import { RALAT_URUS } from "./ralatUrus.js"

/** Dimaklumkan awal atau tidak, dan cara ia diselesaikan (`penuh`; jika sudah selesai atau sentiasa dibayar, makluman sahaja). `x` = satu penggantian (gantiBerkira). `onSimpan(cara)` memulangkan "ok" atau sebab gagal. */
export default function UrusGanti({ x, onSimpan, onTutup }) {
  const { C } = useTheme()
  const [awal, setAwal] = useState(x.cara ? (x.cara === "tiba" ? "tidak" : "ya") : ""), [cara, setCara] = useState(["balik", "bayar"].includes(x.cara) ? x.cara : "awal")
  const [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState("")
  const penuh = bolehUrus(x), baharu = awal === "ya" ? (penuh ? cara : ["awal", "balik"].includes(x.cara) ? x.cara : x.urusan === "selesai" ? "balik" : "awal") : awal ? "tiba" : ""
  async function simpan() {
    setSibuk(true); setRalat("")
    const s = await onSimpan(baharu)
    if (s === "ok") return onTutup()
    setSibuk(false); setRalat(RALAT_URUS[s] || RALAT_URUS.gagal)
  }
  return (
    <Helaian atas={`${x.hari}, ${tarikhPenuh(x.tarikh)}, ${x.waktu}`} tajuk={`${x.pengganti} ganti ${x.peranan} ${x.asal}`} onTutup={onTutup}>
      <PilihSatu label={`Adakah ${x.asal} maklumkan awal?`} pilihan={[["ya", "Ya, awal"], ["tidak", "Tidak"]]} nilai={awal} onUbah={setAwal} />
      {penuh && awal === "ya" && <PilihSatu label="Diselesaikan dengan" pilihan={[["awal", "Belum putus"], ["balik", "Ganti balik"], ["bayar", "Bayar"]]} nilai={cara} onUbah={setCara} />}
      {!penuh && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>Untuk rekod sahaja. Peratus hadir, bayaran dan ganti balik tidak berubah.</p>}
      {penuh && awal && <p role="status" style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txt }}>{{
        tiba: `${x.asal} wajib ganti balik satu waktu ${x.pengganti} dalam bulan ini.`,
        awal: "Pilih ganti balik atau bayar selepas kedua-duanya berbincang.",
        balik: `${x.asal} akan ganti balik satu waktu ${x.pengganti} dalam bulan ini.`,
        bayar: `${x.asal} bayar ${x.pengganti} sendiri: elaun sebulan ÷ 50 bagi satu waktu. Waktu ini kekal dikira tidak hadir bagi ${x.asal}.`,
      }[baharu]}</p>}
      {ralat && <p role="alert" style={{ margin: 0, padding: "10px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>{ralat}</p>}
      <Butang disabled={!baharu || baharu === x.cara || sibuk} onClick={simpan}>{sibuk ? "Menyimpan…" : "Simpan"}</Butang>
    </Helaian>
  )
}

/** Siapa perlu ganti balik atau bayar kepada siapa. `nama` = pembaca di pautan peribadi (hanya yang melibatkannya). */
export function BakiGanti({ senarai, nama }) {
  const { C } = useTheme()
  // Pengganti tidak diberi tuntutan saguhati
  const baki = bakiGanti(senarai).filter(b => !nama || b.asal === nama || (b.pengganti === nama && !b.saguhati))
  if (!baki.length) return null
  return (
    <section aria-label="Ganti balik dan bayaran">
      <h2 style={{ fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "20px 0 8px" }}>Ganti balik dan bayaran</h2>
      <Kumpulan>{baki.map(b => (
        <div key={b.id} style={{ padding: "11px 0", borderTop: `1px solid ${C.border}`, color: C.txt, fontSize: 16, lineHeight: 1.45, overflowWrap: "anywhere" }}>
          <strong style={{ display: "block" }}>{b.asal === nama ? "Anda" : b.asal} kepada {b.pengganti === nama ? "anda" : b.pengganti} ({b.peranan.toLowerCase()})</strong>
          {ayatBaki(b).replace(/^./, h => h.toUpperCase())}
        </div>
      ))}</Kumpulan>
    </section>
  )
}
