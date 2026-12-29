import { TEBAL, jenisIkon, lapisIkon } from "../../biro/ikonPegawai.js"

/** Ikon magnet papan masjid di sebelah atau di atas nama; warnanya ikut warna tulisan. `jenis` = terus ikon itu tanpa nama; `cerah` = warna bahagian cerahnya. Tiada apa-apa untuk nama di luar tim. */
export default function IkonPegawai({ jenis, cerah = "#ffffff", nama, peranan, tim, saiz = 20, className, style }) {
  const lapis = lapisIkon(jenis || jenisIkon(tim, nama, peranan)), warna = { t: "currentColor", c: cerah }
  if (!lapis.length) return null
  return (
    <svg aria-hidden="true" className={className} width={saiz} height={saiz} viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" style={{ flexShrink: 0, display: "block", ...style }}>
      {lapis.map(([d, isi, garis, tebal = TEBAL], i) => <path key={i} d={d} fill={isi ? warna[isi] : "none"} stroke={warna[garis]} strokeWidth={tebal} />)}
    </svg>
  )
}
