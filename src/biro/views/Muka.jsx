import FotoBulat from "../../components/ui/FotoBulat.jsx"
import { ronaPoster } from "../jana/ronaPoster.js"
import { ikonSlot } from "../slot.js"

const RONA = { utama: "#0874ad", gelap: "#0b4a6f", cerah: "#d6f0ff" }

/** Muka seorang penceramah dalam senarai: gambar, logo masjid (pegawai bertugas), atau huruf pertama namanya. */
export default function Muka({ nama, url, saiz = 48 }) {
  const logo = !url && /^pegawai bertugas$/i.test((nama || "").trim())
  if (url || logo) return <FotoBulat url={url} rona={RONA} saiz={saiz} logo={logo} />
  const huruf = (nama || "?").replace(/^((Ustazah|Ustaz|Dr\.?|Hj\.?|Hjh\.?|Prof\.?)\s+)+/i, "").charAt(0).toUpperCase()
  return <span aria-hidden="true" style={{ width: saiz, height: saiz, boxSizing: "border-box", border: `${Math.max(2, saiz * 0.045)}px solid white`, borderRadius: "50%", background: RONA.cerah, color: RONA.gelap, display: "grid", placeItems: "center", fontWeight: "800", fontSize: saiz * 0.38, flexShrink: 0, boxShadow: "0 2px 5px rgba(0,0,0,0.25)" }}>{huruf}</span>
}

/** Muka untuk satu kuliah: ikon Yasin atau Al-Quran bagi program Pegawai Bertugas (sama seperti dalam Kuliah), selainnya muka penceramahnya. */
export function MukaKuliah({ slot, url, saiz }) {
  const ikon = ikonSlot(slot)
  return ikon ? <FotoBulat ikon={ikon} rona={ronaPoster(slot)} saiz={saiz} /> : <Muka nama={slot.penceramah} url={url} saiz={saiz} />
}
