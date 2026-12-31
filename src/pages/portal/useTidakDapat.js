import { useCallback, useEffect, useState } from "react"
import { supabase } from "../../supabase.js"
import { lihatSahaja } from "../../pasang.js"

/** Bulan yang pegawai ini masih boleh menanda "tidak dapat bertugas"; [] jika tiada, atau SQL 00000027 belum dijalankan. */
export function useTidakDapat(token, pin) {
  const [bulan, setBulan] = useState([])
  const panggil = useCallback(tambah => supabase.rpc("portal_tidak_dapat", { p_token: token, p_pin: pin || null, ...tambah }), [token, pin])
  const muat = useCallback(async () => {
    try {
      const { data, error } = await panggil()
      if (!error && Array.isArray(data?.bulan)) setBulan(data.bulan)
    } catch { /* tiada talian: senarai sedia ada dikekalkan */ }
  }, [panggil])
  useEffect(() => {
    const t = setTimeout(muat, 0), kembali = () => { if (document.visibilityState === "visible") muat() }
    document.addEventListener("visibilitychange", kembali)
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", kembali) }
  }, [muat])

  /** Simpan semua tandaan sebulan; pulangkan { status, kena? }. status: ok | tutup | sudah_siap | tidak_boleh | lihat | gagal */
  const simpan = useCallback(async (p_bulan, p_tanda) => {
    if (lihatSahaja) return { status: "lihat" }
    try {
      const { data, error } = await panggil({ p_bulan, p_tanda })
      if (error) return { status: "gagal" }
      if (Array.isArray(data?.bulan)) setBulan(data.bulan)
      return data || { status: "tidak_boleh" }
    } catch { return { status: "gagal" } }
  }, [panggil])
  return { bulan, simpan }
}
