import { useState } from "react"
import { CalendarDays } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { PERANAN } from "../../biro/pegawai.js"
import { bahagianNampak, tugasBelumNampak } from "../../biro/paparanAwal.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { tugasSebulan } from "../../biro/tugasSaya.js"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { KongsiJadual } from "../pegawai/MuatJadual.jsx"
import PapanBesar from "../pegawai/PapanBesar.jsx"
import PapanLihat from "../pegawai/PapanLihat.jsx"
import { HelaianHari } from "./HelaianHari.jsx"

/** Butang "Kongsi" di kepala skrin bagi jadual yang sedang dipaparkan. `onLaporan` = pengerusi sahaja (lihat KongsiJadual). */
export const KongsiPortal = ({ bulan, onLaporan }) => <KongsiJadual bulan={bulan.bulan} data={bulan.data} hanya={bahagianNampak(bulan.data)} onLaporan={onLaporan} />

/** Jadual sebulan dalam pautan peribadi, memenuhi baki skrin. Tekan nama pada petunjuk warna = tugas pegawai itu sahaja ditonjolkan.
 *  Tekan hari = ganti atau tukar tugas (HelaianHari). `ganti` = { isi, onTanda, onUrus }. Jika satu bahagian sahaja yang siap (imam atau bilal), hanya bahagian itu dipaparkan. */
export default function JadualPortal({ bulan, hariIni, nama, ganti, onTukar }) {
  const { C } = useTheme()
  const [besar, setBesar] = useState(false), [fokus, onFokus] = useState(null)
  const { data } = bulan, hanya = bahagianNampak(data), tim = timData(data)
  if (hanya === null) return <KeadaanKosong ikon={CalendarDays} mesej="Jadual belum boleh dilihat" petunjuk="Jadual akan dipaparkan di sini sebaik bahagian imam atau bilal siap." />
  const bergilir = PERANAN.some(([p]) => giliran(tim, p).includes(nama)), tugas = tugasSebulan(data, nama).filter(t => t.jenis !== "diganti")
  const jumlah = PERANAN.map(([p, l]) => [l, tugas.filter(t => t.peranan === p).length]).filter(x => x[1]).map(([l, n], i) => `${n} ${i ? "" : "waktu "}${l.toLowerCase()}`).join(", ")
  const ringkas = jumlah ? `Tugas anda: ${jumlah}.` : bergilir && !tugasBelumNampak(data, nama).length ? "Tiada tugas bulan ini." : ""
  const butiran = (tarikh, tutup) => <HelaianHari tarikh={tarikh} nama={nama} data={data} hariIni={tarikh === hariIni} cerita ganti={ganti} onTukar={bergilir ? onTukar : undefined} onTutup={tutup} />
  const papan = { data, bulan: bulan.bulan, hariIni, hanya, fokus, onFokus, butiran }
  return <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", margin: "0 -20px" }}>
    <p style={{ margin: "0 22px 10px", fontSize: 16, lineHeight: 1.4, color: C.txt }}>{ringkas && <strong>{ringkas} </strong>}{!data.dikunci ? "Tekan hari untuk melihat waktunya." : bergilir ? "Tekan hari untuk ganti atau tukar." : "Tekan hari untuk ganti."}</p>
    <PapanLihat key={`${bulan.id}${hanya || ""}`} sempit {...papan} onBesarkan={() => setBesar(true)} />
    {besar && <PapanBesar {...papan} onTutup={() => setBesar(false)} />}
  </div>
}
