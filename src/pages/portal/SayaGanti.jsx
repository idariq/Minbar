import { useEffect, useState } from "react"
import { ChevronRight, History, UserCheck } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { keadaanWaktu, slotLalu } from "../../biro/gantiSendiri.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { useKini } from "../../hooks/useKini.js"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { Kumpulan, LencanaWaktu, TajukHari } from "../../components/ui/Kumpulan.jsx"
import KadGanti from "./KadGanti.jsx"

/** Tab "Ganti" bagi noja dan pengerusi (imam dan bilal: tekan hari dalam Tugas saya, GantiHari): waktu semasa dan satu tekan "Saya ganti". Mengganti jarang berlaku, jadi ia tidak diletakkan dalam Hari ini. */
export default function SayaGanti({ nama, isi, onTanda, onUrus }) {
  const { C } = useTheme()
  const kini = useKini()
  const [pilih, setPilih] = useState(null) // { id, semasa } dari "Terlupa tanda?"; tamat apabila waktu semasa bertukar
  const [buka, setBuka] = useState(false)
  const [versi, setVersi] = useState(0) // kad bermula semula, tanpa ralat lama
  // Kad tidak boleh tertinggal pada waktu lama: kembali kepada waktu semasa sebaik aplikasi dibuka semula
  useEffect(() => {
    const kembali = () => { if (document.visibilityState === "visible") { setPilih(null); setVersi(n => n + 1) } }
    document.addEventListener("visibilitychange", kembali)
    return () => document.removeEventListener("visibilitychange", kembali)
  }, [])

  const semua = slotLalu(Object.values(isi), kini)
  const idSemasa = semua[0]?.slot.id
  const x = (pilih?.semasa === idSemasa && semua.find(y => y.slot.id === pilih.id)) || semua[0]
  if (!x) return <KeadaanKosong ikon={UserCheck} mesej="Belum ada waktu untuk ditanda" petunjuk="Waktu solat semasa akan dipaparkan di sini selepas jadualnya dikunci dan bulannya bermula." />
  const semasa = x === semua[0]
  // Waktu lepas yang boleh ditanda atau dibatalkan oleh orang ini sahaja
  const terlupa = semua.slice(1).map(y => ({ ...y, tanda: keadaanWaktu(y, nama).filter(k => k.jenis === "boleh" || k.tidakDatang || k.batal) })).filter(y => y.tanda.length)
  const tukar = id => { setPilih(id ? { id, semasa: idSemasa } : null); setVersi(n => n + 1); setBuka(false) }

  return (
    <section aria-label="Saya ganti">
      <TajukHari>Ganti pegawai lain</TajukHari>
      <Kumpulan style={{ padding: "14px 14px 8px", color: C.txt }}>
        <KadGanti key={x.slot.id + versi} x={x} nama={nama} onTanda={onTanda} onUrus={onUrus} onSiap={() => setPilih({ id: x.slot.id, semasa: idSemasa })} />{/* kekal pada waktu ini supaya Batal mudah dicari */}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", marginTop: 6 }}>
          {!semasa && <Butang varian="hantu" penuh={false} onClick={() => tukar("")}>Waktu semasa</Butang>}
          {terlupa.length > 0 && <Butang varian="hantu" ikon={History} penuh={false} onClick={() => setBuka(true)}>Terlupa tanda?</Butang>}
        </div>
      </Kumpulan>
      {buka && (
        <Helaian tajuk="Terlupa tanda?" sub="Pilih waktu yang anda ganti." onTutup={() => setBuka(false)}>
          <div>{terlupa.map((y, i) => (
            <button key={y.slot.id} type="button" onClick={() => tukar(y.slot.id)} style={{ width: "100%", minHeight: 60, display: "flex", alignItems: "center", gap: 12, padding: "9px 0", border: "none", borderTop: i ? `1px solid ${C.border}` : "none", background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
              <LencanaWaktu besar waktu={y.waktu} />
              <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, overflowWrap: "anywhere" }}>
                {y.tanda.map(k => <span key={k.peranan} style={{ display: "block", fontWeight: "700" }}>{k.batal && k.jenis === "saya" ? "Anda ganti " : ""}{k.label} {k.tidakDatang ? `${k.kini} (ganti ${k.asal})` : k.asal}</span>)}
                <span style={{ display: "block", fontSize: 16, color: C.txtMuted }}>{y.bila === "semalam" ? "Semalam" : "Hari ini"}, {tarikhPenuh(y.tarikh)}</span>
              </span>
              <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
            </button>
          ))}</div>
        </Helaian>
      )}
    </section>
  )
}
