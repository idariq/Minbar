import { useCallback, useEffect, useState } from "react"
import { supabase } from "../../supabase.js"
import { BULAN_MULA_RANCANGAN } from "../../biro/timPegawai.js"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"

/** Jadual yang sudah dikunci untuk pautan peribadi: bulan semasa dan seterusnya dimuat terus, bulan lama apabila dipilih.
 *  Dimuat semula apabila aplikasi dibuka kembali, supaya penggantian terbaru kelihatan. */
export function useJadualSaya(token, pin) {
  const [senarai, setSenarai] = useState(null)
  const [isi, setIsi] = useState({})   // id bulan → { bulan, label, data }
  const [id, setId] = useState(null)
  const [ralat, setRalat] = useState("")
  const [kini, setKini] = useState(() => sekarangMalaysia())

  const panggil = useCallback(async p_bulan_id => {
    const { data, error } = await supabase.rpc("portal_pegawai", { p_token: token, p_pin: pin || null, ...(p_bulan_id ? { p_bulan_id } : {}) })
    if (error || !data) throw error || new Error("kosong")
    return data
  }, [token, pin])

  const muat = useCallback(async () => {
    const sekarang = sekarangMalaysia(), bulanIni = sekarang.iso.slice(0, 7)
    try {
      const semua = (await panggil()).filter(b => b.bulan >= BULAN_MULA_RANCANGAN).sort((a, b) => a.bulan.localeCompare(b.bulan))
      const perlu = semua.filter(b => b.bulan >= bulanIni)
      const baharu = await Promise.all(perlu.map(b => panggil(b.id)))
      const lalai = (perlu[0] || semua[semua.length - 1])?.id || null
      setKini(sekarang); setSenarai(semua); setRalat("")
      setIsi(Object.fromEntries(baharu.map(b => [b.id, b])))
      setId(lama => (semua.some(b => b.id === lama) ? lama : lalai))
    } catch { setRalat("Jadual tidak dapat dimuat. Semak sambungan internet, kemudian cuba lagi.") }
  }, [panggil])

  useEffect(() => {
    const t = setTimeout(muat, 0), kembali = () => { if (document.visibilityState === "visible") muat() }
    document.addEventListener("visibilitychange", kembali)
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", kembali) }
  }, [muat])

  // Bulan lama: dimuat apabila dipilih
  const perluIsi = id && !isi[id]
  useEffect(() => {
    if (!perluIsi) return undefined
    let batal = false
    panggil(id).then(b => { if (!batal) { setRalat(""); setIsi(x => ({ ...x, [b.id]: b })) } }, () => { if (!batal) setRalat("Bulan ini tidak dapat dimuat. Cuba lagi.") })
    return () => { batal = true }
  }, [perluIsi, id, panggil])

  return { senarai, isi, id, setId, bulan: isi[id] || null, ralat, cuba: muat, kini }
}
