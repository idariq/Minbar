import { useState } from "react"
import { ArrowLeftRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { PERANAN } from "../../biro/pegawai.js"
import { formatTarikh } from "../../biro/tarikh.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { cadangBalas, hariBoleh, tukarBertindih } from "../../biro/tukarTugas.js"
import { ayatWaktu } from "../../biro/tugasSaya.js"
import { Baris, PilihSatu } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import { PilihNama } from "./NamaPegawai.jsx"
import { BahagianTukar } from "./SenaraiTukar.jsx"

const RALAT = {
  berubah: "Jadual ini baru sahaja berubah, jadi tukaran belum disimpan. Tutup, kemudian semak semula.",
  luar_masa: "Waktu yang sudah masuk tidak boleh ditukar. Pilih waktu lain.",
  tidak_boleh: "Tukaran ini tidak boleh dibuat. Beritahu Biro Pendidikan.",
  belum_sedia: "Tukar tugas belum sedia digunakan. Beritahu Biro Pendidikan.",
  gagal: "Belum disimpan. Semak sambungan internet, kemudian cuba lagi.",
}

/** Butang waktu; ditekan untuk memilih atau membuang. */
function PilihWaktu({ label, slots, pilih, onUbah, petunjuk }) {
  const { C } = useTheme()
  return (
    <Baris label={label} petunjuk={petunjuk}>
      <div role="group" aria-label={label} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {slots.map(s => {
          const ada = pilih.includes(s.id)
          return <button key={s.id} type="button" aria-pressed={ada} onClick={() => onUbah(ada ? pilih.filter(x => x !== s.id) : [...pilih, s.id])}
            style={{ minHeight: 48, padding: "0 14px", borderRadius: 14, border: `1.5px solid ${ada ? C.navy : C.medanTepi}`, background: ada ? C.navy : C.card, color: ada ? "white" : C.txt, fontFamily: "inherit", fontSize: 16, fontWeight: "700", cursor: "pointer" }}>{s.waktu}</button>
        })}
      </div>
    </Baris>
  )
}

/** Merekod tukaran sukarela dua pegawai. Pegawai (`nama`, `tarikh`): tugasnya sendiri pada hari itu, dan ditanya sama ada sudah berbincang.
 *  Biro (tanpa `nama`): mana-mana dua pegawai dan tarikh, mengikut papan fizikal. `kini` = had waktu untuk pegawai.
 *  `onSimpan({ peranan, a, b, slotA, slotB })` memulangkan "ok" atau sebab gagal. */
export default function TukarTugas({ data, nama, tarikh, kini, onSimpan, onTutup }) {
  const { C } = useTheme()
  const tim = timData(data), biro = !nama
  const bolehPeranan = biro ? PERANAN : PERANAN.filter(([p]) => giliran(tim, p).includes(nama) && hariBoleh(data, p, nama, kini).some(h => h.tarikh === tarikh))
  const [peranan, setPeranan] = useState(bolehPeranan[0]?.[0] || "imam")
  const [a, setA] = useState(nama || ""), [hariA, setHariA] = useState(tarikh || ""), [bukan, setBukan] = useState([]) // `bukan` = waktu yang tidak ditukar; lalai sehari penuh
  const [b, setB] = useState(""), [hariB, setHariB] = useState(""), [balas, setBalas] = useState(null)
  const [semak, setSemak] = useState(null), [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState("")
  const label = Object.fromEntries(PERANAN)[peranan]

  const senaraiA = hariBoleh(data, peranan, a, kini), slotsA = senaraiA.find(h => h.tarikh === hariA)?.slots || []
  const beri = slotsA.filter(s => !bukan.includes(s.id)), n = beri.length
  const senaraiB = hariBoleh(data, peranan, b, kini).filter(h => n && h.slots.length >= n), slotsB = senaraiB.find(h => h.tarikh === hariB)?.slots || []
  const ambil = balas ? slotsB.filter(s => balas.includes(s.id)) : slotsB.filter(s => cadangBalas(beri, slotsB).includes(s.id))
  const siap = n > 0 && ambil.length === n
  const tukar = { peranan, a, b, slotA: beri.map(s => s.id), slotB: ambil.map(s => s.id) }
  const pilihan = senarai => senarai.map(h => ({ nilai: h.tarikh, label: `${h.hari}, ${formatTarikh(h.tarikh)} (${h.slots.length} waktu)` }))
  const kosongB = () => { setHariB(""); setBalas(null) }

  // Ringkasan dibekukan di sini: jadual di bawahnya boleh berubah semasa menyimpan
  function teruskan() {
    setRalat("")
    setSemak({ tukar, tindih: tukarBertindih(data, tukar), bahagian: [[beri, a, b], [ambil, b, a]].map(([s, asal, baharu]) => ({ asal, kini: baharu, tarikh: s[0].tarikh, hari: s[0].hari, waktu: s.map(x => x.waktu) })) })
  }
  async function simpan() {
    setSibuk(true); setRalat("")
    const status = await onSimpan(semak.tukar)
    setSibuk(false)
    if (status === "ok") onTutup()
    else setRalat(RALAT[status] || RALAT.gagal)
  }

  if (semak) {
    const { bahagian, tindih } = semak
    return (
      <Helaian tajuk={biro ? "Tukar tugas ini?" : `Sudah berbincang dengan ${b}?`} sub={biro ? "Pastikan sama dengan papan fizikal." : `Jika belum, bincang dengan ${b} dahulu sebelum menukar.`} onTutup={onTutup}>
        <div style={{ padding: "2px 14px", borderRadius: 18, border: `1px solid ${C.border}`, background: C.bg }}>
          <BahagianTukar peranan={label} tim={tim} bahagian={bahagian} />
        </div>
        {tindih.length > 0 && <p role="status" style={{ margin: 0, padding: "10px 12px", borderRadius: 14, background: C.warningLt, color: C.warningTxt, fontSize: 16, lineHeight: 1.45 }}>{tindih[0].nama} akan menjadi imam dan bilal serentak pada {formatTarikh(tindih[0].slot.tarikh)}: {ayatWaktu(tindih.filter(x => x.slot.tarikh === tindih[0].slot.tarikh).map(x => x.slot.waktu))}.</p>}
        {ralat && <p role="alert" style={{ margin: 0, padding: "10px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>{ralat}</p>}
        <div style={{ display: "flex", gap: 10 }}>
          <Butang varian="sekunder" disabled={sibuk} onClick={() => (biro ? setSemak(null) : onTutup())} style={{ flex: "0 1 36%" }}>{biro ? "Ubah" : "Belum"}</Butang>
          <Butang disabled={sibuk} onClick={simpan}>{sibuk ? "Menyimpan…" : biro ? "Tukar" : "Ya, sudah bincang"}</Butang>
        </div>
      </Helaian>
    )
  }

  return (
    <Helaian tajuk="Tukar tugas" sub={biro ? "Rekodkan pertukaran yang sudah dibuat pada papan fizikal." : `Tugas anda: ${senaraiA.find(h => h.tarikh === hariA)?.hari || ""}, ${formatTarikh(hariA)}`} onTutup={onTutup}>
      {bolehPeranan.length > 1 && <PilihSatu label="Tugas" pilihan={bolehPeranan} nilai={peranan} onUbah={p => { setPeranan(p); setBukan([]); setB(""); kosongB(); if (biro) { setA(""); setHariA("") } }} />}
      {biro && <Baris label="Pegawai pertama"><PilihNama tanpaLain label="Pegawai pertama" peranan={peranan} tim={tim} senarai={giliran(tim, peranan)} nilai={a} onPilih={x => { setA(x); setHariA(""); setBukan([]); if (x === b) setB(""); kosongB() }} /></Baris>}
      {biro && a && <Baris label={`Tugas ${a}`}><Lungsur label={`Tugas ${a}`} nilai={hariA} onUbah={x => { setHariA(x); setBukan([]); kosongB() }} kosong="Pilih hari" pilihan={pilihan(senaraiA)} /></Baris>}
      {slotsA.length > 0 && <PilihWaktu label={biro ? `Waktu ${a} yang ditukar` : "Waktu yang ditukar"} slots={slotsA} pilih={beri.map(s => s.id)} onUbah={x => { setBukan(slotsA.filter(s => !x.includes(s.id)).map(s => s.id)); setBalas(null) }} petunjuk={n ? "" : "Pilih sekurang-kurangnya satu waktu."} />}
      {n > 0 && <Baris label={biro ? "Bertukar dengan" : "Tukar dengan siapa?"}><PilihNama tanpaLain label="Bertukar dengan" peranan={peranan} tim={tim} senarai={giliran(tim, peranan).filter(x => x !== a)} nilai={b} onPilih={x => { setB(x); kosongB() }} /></Baris>}
      {n > 0 && b && (senaraiB.length
        ? <Baris label={biro ? `Tugas ${b}` : `Tugas ${b} yang anda ambil`}><Lungsur label={`Tugas ${b}`} nilai={slotsB.length ? hariB : ""} onUbah={x => { setHariB(x); setBalas(null) }} kosong="Pilih hari" pilihan={pilihan(senaraiB)} /></Baris>
        : <p role="status" style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>{b} tiada hari dengan {n} waktu yang boleh ditukar dalam bulan ini.</p>)}
      {n > 0 && slotsB.length > n && <PilihWaktu label={`Waktu ${b} yang ditukar`} slots={slotsB} pilih={ambil.map(s => s.id)} onUbah={setBalas} petunjuk={ambil.length === n ? "" : `Pilih ${n} waktu supaya sama banyak.`} />}
      <Butang ikon={ArrowLeftRight} disabled={!siap} onClick={teruskan}>Teruskan</Butang>
    </Helaian>
  )
}
