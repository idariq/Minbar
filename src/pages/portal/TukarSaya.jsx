import { useState } from "react"
import { ArrowLeftRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { PERANAN } from "../../biro/pegawai.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { hariBoleh } from "../../biro/tukarTugas.js"
import Butang from "../../components/ui/Butang.jsx"
import { Kumpulan, TajukHari } from "../../components/ui/Kumpulan.jsx"
import SenaraiTukar from "../pegawai/SenaraiTukar.jsx"
import TukarTugas from "../pegawai/TukarTugas.jsx"
import { useBatalTukar } from "./useBatalTukar.js"

/** Bahagian "Tukar tugas" dalam Jadual → Ubah, di bawah "Saya ganti": mula bertukar dengan memilih hari sendiri, dan tukaran sebulan yang boleh dibatalkan. `bulan` = bulan yang dipilih. */
export default function TukarSaya({ nama, bulan, kini, onTukar }) {
  const { C } = useTheme()
  const [buka, setBuka] = useState(false), { batal, sibuk } = useBatalTukar(nama, onTukar)
  const { data } = bulan, tim = timData(data), nota = bulan.label.split(" ")[0]
  const peranan = PERANAN.filter(([p]) => giliran(tim, p).includes(nama)).map(([p]) => p)
  const boleh = peranan.some(p => hariBoleh(data, p, nama, kini).length)
  return (
    <section aria-label="Tukar tugas" style={{ marginTop: 26 }}>
      <TajukHari>Tukar tugas</TajukHari>
      <Kumpulan style={{ padding: 14, color: C.txt }}>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.4 }}>{boleh ? `Bertukar hari dengan ${peranan.join(" atau ")} lain dalam bulan ${nota}.` : data.awal ? "Boleh digunakan selepas Biro Pendidikan mengunci jadual ini." : `Tiada lagi tugas anda yang boleh ditukar dalam bulan ${nota}.`}</p>
        {boleh && <Butang varian="sekunder" ikon={ArrowLeftRight} onClick={() => setBuka(true)} style={{ marginTop: 12, minHeight: 54, fontSize: 17 }}>Tukar tugas</Butang>}
      </Kumpulan>
      <SenaraiTukar data={data} nama={nama} kini={kini} sibuk={sibuk} onBatal={batal} />
      {buka && <TukarTugas data={data} nama={nama} kini={kini} onSimpan={onTukar} onTutup={() => setBuka(false)} />}
    </section>
  )
}
