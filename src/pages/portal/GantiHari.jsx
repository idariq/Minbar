import { useEffect, useRef, useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { keadaanWaktu, slotLalu } from "../../biro/gantiSendiri.js"
import { useKini } from "../../hooks/useKini.js"
import { TajukHari } from "../../components/ui/Kumpulan.jsx"
import KadGanti from "./KadGanti.jsx"
import PapanHari from "./PapanHari.jsx"

/** Papan sehari dengan "Saya ganti" bagi imam dan bilal: waktu semasa terus sedia; waktu lain hari ini dan semalam dipilih dengan menekan namanya pada papan. Hari lain = papan sahaja. */
export default function GantiHari({ tarikh, nama, data, isi, onTanda, onUrus }) {
  const { C } = useTheme()
  const kini = useKini(), [pilih, setPilih] = useState(null), bekas = useRef(null)
  const semua = slotLalu(Object.values(isi), kini), semasa = semua[0]
  const bolehTekan = y => keadaanWaktu(y, nama).filter(k => k.jenis === "boleh" || k.batal)
  const lalu = semua.filter(y => y.tarikh === tarikh)
  const x = (pilih?.semasa === semasa?.slot.id && lalu.find(y => y.slot.id === pilih?.id)) || (semasa?.tarikh === tarikh && keadaanWaktu(semasa, nama).some(k => k.jenis !== "tugas") ? semasa : null)
  const lain = lalu.some(y => y !== x && bolehTekan(y).length)
  useEffect(() => { if (pilih) bekas.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }) }, [pilih])
  const ditekan = (slot, p) => lalu.some(y => y.slot.id === slot.id && bolehTekan(y).some(k => k.peranan === p))
  return <>
    <PapanHari tarikh={tarikh} nama={nama} data={data} dipilih={x?.slot.id} bolehPilih={ditekan} onPilih={slot => setPilih({ id: slot.id, semasa: semasa.slot.id })} />
    {(x || lain) && <section ref={bekas} aria-label="Saya ganti">
      <TajukHari>Ganti pegawai lain</TajukHari>
      {x && <div style={{ padding: "12px 14px 14px", borderRadius: 18, border: `1px solid ${C.border}`, background: C.bg, color: C.txt }}><KadGanti key={x.slot.id} x={x} nama={nama} onTanda={onTanda} onUrus={onUrus} onSiap={() => setPilih({ id: x.slot.id, semasa: semasa.slot.id })} /></div>}
      {lain && <p style={{ margin: x ? "8px 2px 0" : "0 2px", fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>{x ? "Waktu lain: tekan" : "Tekan"} nama bergaris putus-putus yang anda gantikan.</p>}
    </section>}
  </>
}
