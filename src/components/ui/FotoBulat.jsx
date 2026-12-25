import { useEffect, useRef } from "react"
import { muatImej } from "../../biro/jana/foto.js"
import { lukisFotoBulat, lukisIkonQuran } from "../../biro/jana/kertas.js"

const simpanan = new Map() // url → imej, supaya gambar yang sama dimuat sekali sahaja
function ambil(url) {
  if (!url) return Promise.resolve(null)
  if (!simpanan.has(url)) simpanan.set(url, muatImej(url).then(img => { if (!img) simpanan.delete(url); return img }))
  return simpanan.get(url)
}

/** Gambar penceramah dalam bulatan (muka dibingkai sama seperti poster); bayang orang jika tiada gambar.
 *  `quran` = ikon Al-Quran (Majlis Yasin dan Tahlil); `logo` = logo masjid (pegawai bertugas). Hiasan sahaja: nama sentiasa ditulis di sebelahnya. */
export default function FotoBulat({ url, rona, saiz, logo = false, quran = false }) {
  const rujukan = useRef(null)
  const { utama, cerah, gelap } = rona
  useEffect(() => {
    if (logo) return
    let batal = false
    ambil(quran ? null : url).then(img => {
      const c = rujukan.current
      if (batal || !c) return
      const p = saiz * 3
      c.width = c.height = p
      if (quran) lukisIkonQuran(c.getContext("2d"), p / 2, p / 2, p * 0.475, { utama, cerah, gelap })
      else lukisFotoBulat(c.getContext("2d"), img, p / 2, p / 2, p * 0.475, { utama, cerah })
    })
    return () => { batal = true }
  }, [url, utama, cerah, gelap, saiz, logo, quran])
  const gaya = { width: saiz, height: saiz, flexShrink: 0, borderRadius: "50%", background: cerah, boxShadow: "0 2px 5px rgba(0,0,0,0.25)" }
  return logo
    ? <img src="/logo-masjid.jpg" alt="" style={{ ...gaya, border: `${saiz * 0.045}px solid white`, objectFit: "cover" }} />
    : <canvas ref={rujukan} aria-hidden="true" style={gaya} />
}
