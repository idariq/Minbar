import { useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { PESAN_LIHAT } from "../../pasang.js"
import { NAMA_WAKTU, PERANAN, semuaSlot } from "../../biro/pegawai.js"
import { tarikhPenuh, hariDari } from "../../biro/tarikh.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { hariBoleh, tukarBertindih } from "../../biro/tukarTugas.js"
import { ayatWaktu } from "../../biro/tugasSaya.js"
import { PilihSatu } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import RuangTukar from "./RuangTukar.jsx"
import { BahagianTukar } from "./SenaraiTukar.jsx"

const RALAT = {
  lihat: PESAN_LIHAT,
  berubah: "Jadual ini baru sahaja berubah, jadi tukaran belum disimpan. Tutup, kemudian semak semula.",
  luar_masa: "Waktu yang sudah masuk tidak boleh ditukar. Pilih waktu lain.",
  tidak_boleh: "Tukaran ini tidak boleh dibuat. Beritahu Biro Pendidikan.",
  belum_sedia: "Tukar tugas belum sedia digunakan. Beritahu Biro Pendidikan.",
  gagal: "Belum disimpan. Semak sambungan internet, kemudian cuba lagi.",
}

/** Pegawai (`nama`) menukar tugasnya pada `tarikh` dengan tugas rakan, selepas ditanya sama ada sudah berbincang. `kini` = had waktu.
 *  `dengan` = { peranan, nama }: hari yang ditekan ialah hari rakan itu, jadi `nama` hanya memilih harinya sendiri.
 *  `onSimpan({ peranan, a, b, slotA, slotB })` memulangkan "ok" atau sebab gagal. */
export default function TukarTugas({ data, nama, dengan, tarikh, kini, onSimpan, onTutup }) {
  const { C } = useTheme()
  const tim = timData(data)
  const bolehPeranan = dengan ? [] : PERANAN.filter(([p]) => giliran(tim, p).includes(nama) && hariBoleh(data, p, nama, kini).some(h => h.tarikh === tarikh))
  const [peranan, setPeranan] = useState(dengan?.peranan || bolehPeranan[0]?.[0] || "imam")
  const [semak, setSemak] = useState(null), [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState("")
  const label = Object.fromEntries(PERANAN)[peranan]

  // Ringkasan dibekukan di sini: jadual di bawahnya boleh berubah semasa menyimpan
  function teruskan(hantar) {
    // Pelayan menerima tukaran dari pihak pegawai yang merekod: `a` sentiasa dirinya
    const x = dengan ? { a: hantar.b, b: hantar.a, slotA: hantar.slotB, slotB: hantar.slotA } : hantar
    const tukar = { peranan, ...x }, slots = ids => semuaSlot(data).filter(s => ids.includes(s.id)).sort((p, q) => NAMA_WAKTU.indexOf(p.waktu) - NAMA_WAKTU.indexOf(q.waktu))
    setRalat("")
    setSemak({ tukar, tindih: tukarBertindih(data, tukar), bahagian: [[slots(x.slotA), nama, x.b], [slots(x.slotB), x.b, nama]].map(([s, asal, baharu]) => ({ asal, kini: baharu, tarikh: s[0].tarikh, hari: s[0].hari, waktu: s.map(x => x.waktu) })) })
  }
  async function simpan() {
    setSibuk(true); setRalat("")
    const status = await onSimpan(semak.tukar)
    setSibuk(false)
    if (status === "ok") onTutup()
    else setRalat(RALAT[status] || RALAT.gagal)
  }

  if (semak) {
    const { bahagian, tindih, tukar: { b } } = semak
    return (
      <Helaian tajuk={`Sudah berbincang dengan ${b}?`} sub={`Jika belum, bincang dengan ${b} dahulu sebelum menukar.`} onTutup={onTutup}>
        <div style={{ padding: "2px 14px", borderRadius: 18, border: `1px solid ${C.border}`, background: C.bg }}>
          <BahagianTukar peranan={label} tim={tim} bahagian={bahagian} />
        </div>
        {tindih.length > 0 && <p role="status" style={{ margin: 0, padding: "10px 12px", borderRadius: 14, background: C.warningLt, color: C.warningTxt, fontSize: 16, lineHeight: 1.45 }}>{tindih[0].nama} akan menjadi imam dan bilal serentak pada {tarikhPenuh(tindih[0].slot.tarikh)}: {ayatWaktu(tindih.filter(x => x.slot.tarikh === tindih[0].slot.tarikh).map(x => x.slot.waktu))}.</p>}
        {ralat && <p role="alert" style={{ margin: 0, padding: "10px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>{ralat}</p>}
        <div style={{ display: "flex", gap: 10 }}>
          <Butang varian="sekunder" disabled={sibuk} onClick={onTutup} style={{ flex: "0 1 36%" }}>Belum</Butang>
          <Butang disabled={sibuk} onClick={simpan}>{sibuk ? "Menyimpan…" : "Ya, sudah bincang"}</Butang>
        </div>
      </Helaian>
    )
  }

  return (
    <RuangTukar anda={nama} tetap={dengan && nama} data={data} peranan={peranan} nama={dengan?.nama || nama} tarikh={tarikh} kini={kini} atas={`Tugas ${dengan?.nama || "anda"}: ${hariDari(tarikh)}, ${tarikhPenuh(tarikh)}`} tajuk={dengan ? `Tukar dengan ${dengan.nama}` : "Tukar tugas"} labelHantar="Teruskan" onHantar={teruskan} onTutup={onTutup}>
      {bolehPeranan.length > 1 && <PilihSatu label="Tugas" pilihan={bolehPeranan} nilai={peranan} onUbah={setPeranan} />}
    </RuangTukar>
  )
}
