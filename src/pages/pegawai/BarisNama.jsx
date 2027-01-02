import { Fragment } from "react"
import { gayaMagnet, ronaPegawai } from "../../biro/magnet.js"
import { kuota, orangBergilir } from "../../biro/pegawai.js"
import { timData } from "../../biro/timPegawai.js"

/** Sebaris nama pegawai yang memegang giliran, dengan bilangan waktunya: imam di kiri, garis, bilal di kanan (yang memegang dua giliran ada di kedua-dua bahagian; noja dan pengerusi tidak disenaraikan).
 *  Tekan nama = tugasnya sahaja ditonjolkan dalam jadual, sekali lagi = kembali. Pada telefon sempit tulisannya mengecil sedikit supaya kekal sebaris. */
export default function BarisNama({ data, hanya, fokus, onFokus }) {
  const tim = timData(data)
  return orangBergilir(data, hanya).map(({ nama, peranan }, i, semua) => {
    const dipilih = fokus === nama, magnet = gayaMagnet(ronaPegawai(nama, peranan, tim)), { waktu } = kuota(data, peranan).find(k => k.nama === nama)
    return (
      <Fragment key={peranan + nama}>
      {i > 0 && semua[i - 1].peranan !== peranan && <span aria-hidden="true" style={{ alignSelf: "center", width: 2, height: 30, margin: "0 2px", borderRadius: 1, background: "#c3ccd9" }} />}
      <button type="button" aria-pressed={dipilih} aria-label={`${nama}, ${waktu} waktu ${peranan}`} onClick={() => onFokus(dipilih ? null : nama)}
        style={{ ...magnet, flex: "1 1 auto", maxWidth: 120, minWidth: 40, minHeight: 44, padding: "0 2px", fontFamily: "inherit", fontSize: "clamp(13px, 3.7cqw, 14px)", lineHeight: "18px", letterSpacing: "-0.02em", whiteSpace: "nowrap", cursor: "pointer", boxShadow: dipilih ? `inset 0 0 0 2px ${magnet.color}` : "none", fontWeight: dipilih ? "800" : "600" }}>
        {nama}<br />{waktu}
      </button>
      </Fragment>
    )
  })
}
