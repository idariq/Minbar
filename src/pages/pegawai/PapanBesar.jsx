import { useEffect, useState } from "react"
import { Download } from "lucide-react"
import { hariDi, janaPapanBesar } from "../../biro/jana/papanPegawai.js"
import { gayaMagnet, ronaPegawai } from "../../biro/magnet.js"
import { orangBertugas } from "../../biro/pegawai.js"
import { timData } from "../../biro/timPegawai.js"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import PratontonPoster from "../../biro/views/PratontonPoster.jsx"
import ButiranHari from "./ButiranHari.jsx"
import MuatJadual from "./MuatJadual.jsx"

/** Sebaris nama di bawah jadual: tekan = tugasnya ditonjolkan, sekali lagi = kembali. Tiada pada telefon yang melintang (index.css). */
function BarisNama({ data, orang, fokus, onFokus }) {
  const tim = timData(data)
  return (
    <div role="group" aria-label="Tekan nama untuk menonjolkan tugasnya" className="papan-nama" style={{ position: "relative", flexShrink: 0, flexWrap: "wrap", justifyContent: "center", gap: 3, padding: "4px 5px", background: "white", borderTop: "1px solid #d5dde8" }}>
      {orang.map(({ nama, peranan }) => {
        const dipilih = fokus === nama, magnet = gayaMagnet(ronaPegawai(nama, peranan, tim))
        return <button key={nama} type="button" aria-pressed={dipilih} onClick={() => onFokus(dipilih ? null : nama)}
          style={{ ...magnet, flex: "1 1 auto", maxWidth: 120, minWidth: 44, minHeight: 44, padding: "0 4px", fontFamily: "inherit", fontSize: 14, letterSpacing: "-0.02em", whiteSpace: "nowrap", cursor: "pointer", boxShadow: dipilih ? `inset 0 0 0 2px ${magnet.color}` : "none", fontWeight: dipilih ? "800" : "600" }}>{nama}</button>
      })}
    </div>
  )
}

/** Jadual sebulan memenuhi skrin, dengan sebaris nama sahaja di bawahnya (BarisNama). Hari yang ditekan membuka butirannya: `butiran(tarikh, tutup)`, atau ButiranHari (`ubah` dan `onKeMinggu` seperti di situ). Dilukis semula apabila `data` berubah. `fokus` = nama yang ditonjolkan (lihat lukisPapan).
 *  `draf` = jadual yang belum dikunci: muat turun berada di sudut atas, kerana skrin di belakangnya tiada butang itu; bilangan waktu sudah ada pada gambarnya, jadi baris nama tidak diperlukan. */
export default function PapanBesar({ bulan, data, hariIni, hanya, fokus: pilihan, onFokus, draf, butiran, ubah, onKeMinggu, onTutup }) {
  const [poster, setPoster] = useState({ tajuk: "Jadual", mesej: "Menyediakan jadual…" })
  const [hari, setHari] = useState(null), [muat, setMuat] = useState(false)
  const orang = draf ? [] : orangBertugas(data, hanya), fokus = orang.some(o => o.nama === pilihan) ? pilihan : undefined
  useKembaliSistem(true, onTutup)
  useEffect(() => {
    let batal = false
    janaPapanBesar({ bulan, data, hariIni, hanya, fokus, draf }).then(p => !batal && setPoster(p), () => !batal && setPoster({ tajuk: "Jadual", mesej: "Jadual tidak dapat dipaparkan. Tutup, kemudian cuba lagi." }))
    return () => { batal = true }
  }, [bulan, data, hariIni, hanya, fokus, draf])
  const tutup = () => setHari(null)
  return (
    <PratontonPoster poster={poster} tanpaButang bawah={orang.length > 0 && <BarisNama {...{ data, orang, fokus, onFokus }} />} sudut={draf && { ikon: Download, label: "Muat turun jadual", klik: () => setMuat(true) }} onTutup={onTutup} onTekan={(x, y) => setHari(hariDi(bulan, x, y, hanya))}>
      {hari && (butiran ? butiran(hari, tutup) : <ButiranHari tarikh={hari} data={data} ubah={ubah} onKeMinggu={onKeMinggu} onTutup={tutup} />)}
      {muat && <MuatJadual butiran={{ bulan, data, hanya, draf }} onTutup={() => setMuat(false)} />}
    </PratontonPoster>
  )
}
