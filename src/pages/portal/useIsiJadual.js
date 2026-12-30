import { useCallback, useEffect, useState } from "react"
import { supabase } from "../../supabase.js"
import { lihatSahaja } from "../../pasang.js"

/** Rancangan bulan yang boleh diisi oleh pemegang pautan ini (Imam 1 / Bilal 1); [] bagi orang lain atau jika SQL 00000020 belum dijalankan. */
export function useIsiJadual(token, pin) {
  const [senarai, setSenarai] = useState([])
  const muat = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc("portal_isi", { p_token: token, p_pin: pin || null })
      if (!error && Array.isArray(data)) setSenarai(data)
    } catch { /* tiada talian: senarai sedia ada dikekalkan */ }
  }, [token, pin])
  useEffect(() => {
    const t = setTimeout(muat, 0), kembali = () => { if (document.visibilityState === "visible") muat() }
    document.addEventListener("visibilitychange", kembali)
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", kembali) }
  }, [muat])

  /** Hantar kotak yang berubah; pulangkan { status, bulan? }. status: ok | belum_lengkap | dikunci | tidak_boleh | gagal */
  const simpan = useCallback(async (id, isi, siap) => {
    if (lihatSahaja) return { status: "gagal" } // borangnya tidak dibuka dalam mod ini; jaminan sahaja
    try {
      const { data, error } = await supabase.rpc("portal_isi_simpan", { p_token: token, p_pin: pin || null, p_bulan_id: id, p_isi: isi, p_siap: siap })
      return error ? { status: "gagal" } : data || { status: "tidak_boleh" }
    } catch { return { status: "gagal" } }
  }, [token, pin])
  return { senarai, muat, simpan }
}
