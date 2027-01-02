import { useState } from "react"
import { hariDi } from "../../biro/jana/papanPegawai.js"
import PratontonPoster from "../../biro/views/PratontonPoster.jsx"
import ButiranHari from "./ButiranHari.jsx"

/** Papan yang dibesarkan (`poster` daripada janaPapanBesar). Hari yang ditekan membuka butirannya; `nama` dan `onUbah` seperti ButiranHari. */
export default function PapanBesar({ poster, bulan, data, hanya, nama, onUbah, kongsi, onTutup }) {
  const [hari, setHari] = useState(null)
  return (
    <PratontonPoster poster={poster} kongsi={kongsi} onTutup={onTutup} onTekan={(x, y) => setHari(hariDi(bulan, x, y, hanya))}>
      {hari && <ButiranHari tarikh={hari} data={data} nama={nama} onUbah={onUbah} onTutup={() => setHari(null)} />}
    </PratontonPoster>
  )
}
