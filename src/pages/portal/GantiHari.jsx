import { useEffect, useRef, useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { keadaanWaktu, slotHari } from "../../biro/gantiSendiri.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { useKini } from "../../hooks/useKini.js"
import { TajukHari } from "../../components/ui/Kumpulan.jsx"
import KadGanti from "./KadGanti.jsx"
import PapanHari from "./PapanHari.jsx"

/** Papan sehari yang setiap namanya boleh ditekan: kad di bawahnya menawarkan "Saya ganti" (atau "Saya akan ganti" bagi waktu yang belum tiba), atau menerangkan sebab tidak boleh.
 *  Hari ini: waktu semasa terus dipilih jika orang lain yang bertugas. Imam yang sedang bertugas perlu menekan nama bilalnya sendiri (jarang berlaku). Jadual yang belum dikunci = papan sahaja. */
export default function GantiHari({ tarikh, nama, data, asalnya, isi, onTanda, onUrus }) {
  const { C } = useTheme()
  const kini = useKini(), [pilih, setPilih] = useState(null), bekas = useRef(null)
  const bulan = Object.values(isi).find(b => b.bulan === tarikh.slice(0, 7) && b.data.dikunci), sehari = slotHari(bulan, tarikh, kini)
  const semasa = tarikh === kini.iso ? sehari.filter(y => !y.depan).pop() : undefined
  // Nama yang dipilih tidak boleh tertinggal apabila waktu semasa bertukar
  const dipilih = pilih?.semasa === semasa?.slot.id ? pilih : null
  const turutan = giliran(timData(data), "imam").includes(nama) ? ["imam", "bilal"] : ["bilal", "imam"]
  const keadaan = semasa ? keadaanWaktu(semasa, nama) : [], lalai = ["saya", "boleh"].flatMap(j => turutan.filter(p => keadaan.some(k => k.peranan === p && k.jenis === j && !(j === "boleh" && p === "bilal" && semasa.slot.imam === nama))))[0]
  const x = dipilih ? sehari.find(y => y.slot.id === dipilih.id) : lalai && semasa, peranan = dipilih ? dipilih.peranan : lalai
  const tetap = (id, p) => setPilih({ id, peranan: p, semasa: semasa?.slot.id, kali: Date.now() })
  useEffect(() => { if (pilih) bekas.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }) }, [pilih])
  if (!sehari.length) return <PapanHari tarikh={tarikh} nama={nama} data={data} asalnya={asalnya} />
  return <>
    <PapanHari tarikh={tarikh} nama={nama} data={data} asalnya={asalnya} dipilih={x && `${x.slot.id}|${peranan}`} onPilih={(slot, p) => tetap(slot.id, p)} />
    <section ref={bekas} aria-label="Saya ganti">
      <TajukHari>Ganti pegawai lain</TajukHari>
      {x && <div style={{ padding: "12px 14px 14px", borderRadius: 18, border: `1px solid ${C.border}`, background: C.bg, color: C.txt }}><KadGanti key={`${x.slot.id}|${peranan}`} x={x} hanya={peranan} sehari={sehari} nama={nama} onTanda={onTanda} onUrus={onUrus} onSiap={() => tetap(x.slot.id, peranan)} /></div>}
      <p style={{ margin: x ? "8px 2px 0" : "0 2px", fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>{x ? "Waktu lain: tekan namanya pada jadual." : "Tekan nama yang anda gantikan pada jadual."}</p>
    </section>
  </>
}
