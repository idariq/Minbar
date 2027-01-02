import { useEffect, useState } from "react"
import { petaMaghrib } from "../biro/programPegawai.js"
import { supabase } from "../supabase.js"

const simpanan = new Map() // bulan → peta terakhir, supaya nama tidak berkelip apabila tab dibuka semula

/** Imam dan bilal Maghrib bulan itu daripada jadual pegawai: { tarikh ISO: waktu }. Dimuat semula setiap kali skrin atau aplikasi dibuka; kosong jika gagal. */
export function useMaghrib(bulan) {
  const [hasil, setHasil] = useState({ bulan, peta: simpanan.get(bulan) || {} })
  useEffect(() => {
    let batal = false
    const muat = () => supabase.from("pegawai_bulan").select("data").eq("bulan", bulan).maybeSingle().then(({ data, error }) => {
      if (error) return
      const peta = petaMaghrib(data?.data, bulan)
      simpanan.set(bulan, peta)
      if (!batal) setHasil({ bulan, peta })
    }, () => {})
    const nampak = () => { if (document.visibilityState === "visible") muat() }
    muat()
    document.addEventListener("visibilitychange", nampak)
    return () => { batal = true; document.removeEventListener("visibilitychange", nampak) }
  }, [bulan])
  return hasil.bulan === bulan ? hasil.peta : simpanan.get(bulan) || {}
}
