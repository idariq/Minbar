import { useEffect, useState } from "react"
import { Download } from "lucide-react"
import { hariDi, janaPapanBesar } from "../../biro/jana/papanPegawai.js"
import { orangBergilir } from "../../biro/pegawai.js"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import PratontonPoster from "../../biro/views/PratontonPoster.jsx"
import BarisNama from "./BarisNama.jsx"
import ButiranHari from "./ButiranHari.jsx"
import MuatJadual from "./MuatJadual.jsx"

/** Jadual sebulan memenuhi skrin, dengan sebaris nama sahaja di bawahnya (BarisNama; tiada pada telefon melintang, lihat index.css). Hari yang ditekan membuka butirannya: `butiran(tarikh, tutup)`, atau ButiranHari (`ubah` dan `onKeMinggu` seperti di situ). Dilukis semula apabila `data` berubah. `fokus` = nama yang ditonjolkan (lihat lukisPapan).
 *  `draf` = jadual yang belum dikunci: muat turun berada di sudut atas, kerana skrin di belakangnya tiada butang itu; bilangan waktu sudah ada pada gambarnya, jadi baris nama tidak diperlukan. */
export default function PapanBesar({ bulan, data, hariIni, hanya, fokus: pilihan, onFokus, draf, butiran, ubah, onKeMinggu, onTutup }) {
  const [poster, setPoster] = useState({ tajuk: "Jadual", mesej: "Menyediakan jadual…" })
  const [hari, setHari] = useState(null), [muat, setMuat] = useState(false)
  const orang = draf ? [] : orangBergilir(data, hanya), fokus = orang.some(o => o.nama === pilihan) ? pilihan : undefined
  useKembaliSistem(true, onTutup)
  useEffect(() => {
    let batal = false
    janaPapanBesar({ bulan, data, hariIni, hanya, fokus, draf }).then(p => !batal && setPoster(p), () => !batal && setPoster({ tajuk: "Jadual", mesej: "Jadual tidak dapat dipaparkan. Tutup, kemudian cuba lagi." }))
    return () => { batal = true }
  }, [bulan, data, hariIni, hanya, fokus, draf])
  const tutup = () => setHari(null)
  return (
    <PratontonPoster poster={poster} tanpaButang bawah={orang.length > 0 && <div role="group" aria-label="Tekan nama untuk menonjolkan tugasnya" className="papan-nama" style={{ position: "relative", flexShrink: 0, flexWrap: "wrap", justifyContent: "center", gap: 3, padding: "4px 5px", background: "white", borderTop: "1px solid #d5dde8" }}>
      <BarisNama asing {...{ data, hanya, fokus, onFokus }} />
    </div>} sudut={draf && { ikon: Download, label: "Muat turun jadual", klik: () => setMuat(true) }} onTutup={onTutup} onTekan={(x, y) => setHari(hariDi(bulan, x, y, hanya))}>
      {hari && (butiran ? butiran(hari, tutup) : <ButiranHari tarikh={hari} data={data} ubah={ubah} onKeMinggu={onKeMinggu} onTutup={tutup} />)}
      {muat && <MuatJadual butiran={{ bulan, data, hanya, draf }} onTutup={() => setMuat(false)} />}
    </PratontonPoster>
  )
}
