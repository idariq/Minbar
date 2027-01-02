import { useEffect, useState } from "react"
import { Download } from "lucide-react"
import { hariDi, janaPapanBesar } from "../../biro/jana/papanPegawai.js"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import PratontonPoster from "../../biro/views/PratontonPoster.jsx"
import ButiranHari from "./ButiranHari.jsx"
import MuatJadual from "./MuatJadual.jsx"

/** Jadual sebulan memenuhi skrin, tanpa butang di bawahnya. Hari yang ditekan membuka butirannya: `butiran(tarikh, tutup)`, atau ButiranHari (`ubah` dan `onKeMinggu` seperti di situ). Dilukis semula apabila `data` berubah. `fokus` = nama yang ditonjolkan (lihat lukisPapan).
 *  `draf` = jadual yang belum dikunci: muat turun berada di sudut atas, kerana skrin di belakangnya tiada butang itu. */
export default function PapanBesar({ bulan, data, hariIni, hanya, fokus, draf, butiran, ubah, onKeMinggu, onTutup }) {
  const [poster, setPoster] = useState({ tajuk: "Jadual", mesej: "Menyediakan jadual…" })
  const [hari, setHari] = useState(null), [muat, setMuat] = useState(false)
  useKembaliSistem(true, onTutup)
  useEffect(() => {
    let batal = false
    janaPapanBesar({ bulan, data, hariIni, hanya, fokus, draf }).then(p => !batal && setPoster(p), () => !batal && setPoster({ tajuk: "Jadual", mesej: "Jadual tidak dapat dipaparkan. Tutup, kemudian cuba lagi." }))
    return () => { batal = true }
  }, [bulan, data, hariIni, hanya, fokus, draf])
  const tutup = () => setHari(null)
  return (
    <PratontonPoster poster={poster} tanpaButang sudut={draf && { ikon: Download, label: "Muat turun jadual", klik: () => setMuat(true) }} onTutup={onTutup} onTekan={(x, y) => setHari(hariDi(bulan, x, y, hanya))}>
      {hari && (butiran ? butiran(hari, tutup) : <ButiranHari tarikh={hari} data={data} ubah={ubah} onKeMinggu={onKeMinggu} onTutup={tutup} />)}
      {muat && <MuatJadual butiran={{ bulan, data, hanya, draf }} onTutup={() => setMuat(false)} />}
    </PratontonPoster>
  )
}
