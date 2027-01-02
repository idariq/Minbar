import { gayaMagnet, ronaPegawai } from "../../biro/magnet.js"
import { PERANAN, kuota } from "../../biro/pegawai.js"
import { giliran, timData } from "../../biro/timPegawai.js"

/** Sebaris nama pegawai yang memegang giliran (noja dan pengerusi tidak disenaraikan): tekan = tugasnya sahaja ditonjolkan dalam jadual, sekali lagi = kembali.
 *  `kira` = bilangan waktunya di bawah nama; yang memegang dua giliran: "50+50" (imam, kemudian bilal), dengan warna giliran pertamanya. */
export default function BarisNama({ data, orang, kira, fokus, onFokus }) {
  const tim = timData(data)
  return orang.map(({ nama, peranan }) => {
    const dipilih = fokus === nama, magnet = gayaMagnet(ronaPegawai(nama, peranan, tim))
    const waktu = PERANAN.filter(([p]) => giliran(tim, p).includes(nama)).map(([p]) => [p, kuota(data, p).find(k => k.nama === nama).waktu])
    return (
      <button key={nama} type="button" aria-pressed={dipilih} aria-label={[nama, ...(kira ? waktu.map(([p, n]) => `${n} waktu ${p}`) : [])].join(", ")} onClick={() => onFokus(dipilih ? null : nama)}
        style={{ ...magnet, flex: "1 1 auto", maxWidth: 120, minWidth: 44, minHeight: 44, padding: "0 3px", fontFamily: "inherit", fontSize: 14, lineHeight: "18px", letterSpacing: "-0.02em", whiteSpace: "nowrap", cursor: "pointer", boxShadow: dipilih ? `inset 0 0 0 2px ${magnet.color}` : "none", fontWeight: dipilih ? "800" : "600" }}>
        {nama}{kira && <><br />{waktu.map(x => x[1]).join("+")}</>}
      </button>
    )
  })
}
