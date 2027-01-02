import { Fragment } from "react"
import { gayaMagnet, ronaPegawai } from "../../biro/magnet.js"
import { PERANAN, kuota, orangBergilir } from "../../biro/pegawai.js"
import { giliran, timData } from "../../biro/timPegawai.js"

/** Sebaris nama pegawai yang memegang giliran (noja dan pengerusi tidak disenaraikan): tekan = tugasnya sahaja ditonjolkan dalam jadual, sekali lagi = kembali.
 *  Di bawah nama: bilangan waktunya. Yang memegang dua giliran ditulis sekali, "50+50" (imam, kemudian bilal); `asing` = imam di kiri, garis, bilal di kanan, jadi namanya ada di kedua-dua bahagian. */
export default function BarisNama({ data, hanya, asing, fokus, onFokus }) {
  const tim = timData(data)
  return orangBergilir(data, hanya, asing).map(({ nama, peranan }, i, semua) => {
    const dipilih = fokus === nama, magnet = gayaMagnet(ronaPegawai(nama, peranan, tim))
    const waktu = PERANAN.filter(([p]) => (asing ? p === peranan : (!hanya || p === hanya) && giliran(tim, p).includes(nama))).map(([p]) => [p, kuota(data, p).find(k => k.nama === nama).waktu])
    return (
      <Fragment key={peranan + nama}>
      {asing && i > 0 && semua[i - 1].peranan !== peranan && <span aria-hidden="true" style={{ alignSelf: "center", width: 2, height: 30, margin: "0 3px", borderRadius: 1, background: "#c3ccd9" }} />}
      <button type="button" aria-pressed={dipilih} aria-label={[nama, ...waktu.map(([p, n]) => `${n} waktu ${p}`)].join(", ")} onClick={() => onFokus(dipilih ? null : nama)}
        style={{ ...magnet, flex: "1 1 auto", maxWidth: 120, minWidth: 44, minHeight: 44, padding: "0 3px", fontFamily: "inherit", fontSize: 14, lineHeight: "18px", letterSpacing: "-0.02em", whiteSpace: "nowrap", cursor: "pointer", boxShadow: dipilih ? `inset 0 0 0 2px ${magnet.color}` : "none", fontWeight: dipilih ? "800" : "600" }}>
        {nama}<br />{waktu.map(x => x[1]).join("+")}
      </button>
      </Fragment>
    )
  })
}
