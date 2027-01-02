import { useState } from "react"
import { semakKata } from "../semakKata.js"
import Butang from "./ui/Butang.jsx"
import MedanKata from "./ui/MedanKata.jsx"

/** Pengesahan kata laluan sebelum tindakan besar (log keluar, padam sebulan rekod).
 *  `onSah` dipanggil hanya selepas kata laluan betul; `sibuk` = teks butang semasa `onSah` berjalan. */
export default function BorangKataLaluan({ label, sibuk = "Menyemak…", varian, ikon, onSah }) {
  const [kata, setKata] = useState("")
  const [ralat, setRalat] = useState("")
  const [tahap, setTahap] = useState("") // "semak" | "buat"

  async function hantar(e) {
    e.preventDefault()
    if (tahap) return
    if (!kata) return setRalat("Sila masuk kata laluan.")
    setTahap("semak"); setRalat("")
    const sebab = await semakKata(kata)
    if (sebab) { setTahap(""); return setRalat(sebab) }
    setTahap("buat")
    try { await onSah() } finally { setTahap("") }
  }
  return (
    <form onSubmit={hantar}>
      <MedanKata value={kata} ralat={ralat} onChange={e => { setKata(e.target.value); setRalat("") }} />
      <Butang type="submit" varian={varian} ikon={ikon} disabled={!!tahap} style={{ minHeight: 52, borderRadius: 16, fontSize: 16 }}>{tahap === "semak" ? "Menyemak…" : tahap ? sibuk : label}</Butang>
    </form>
  )
}
