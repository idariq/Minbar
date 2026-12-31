import { useEffect, useState } from "react"
import { supabase } from "../../supabase.js"
import { PROGRAM_MASA_DEFAULT, WAKTU_MASA_DEFAULT } from "../../biro/konstanta.js"
import { segarkanMusim } from "../../biro/musim.js"

/** Maklumat untuk menjana poster dalam pautan Pengerusi; null jika belum dimuat atau SQL 00000026 belum dijalankan (butang poster tidak dipaparkan). */
export function useAlatPoster(token, pin) {
  const [alat, setAlat] = useState(null)
  useEffect(() => {
    let batal = false
    supabase.rpc("portal_poster", { p_token: token, p_pin: pin || null }).then(({ data }) => {
      if (batal || !Array.isArray(data?.penceramah)) return
      const { penceramah, musim } = data
      setAlat({
        penceramah, aktif: penceramah.filter(p => p.aktif), musim: musim?.mula ? segarkanMusim(musim, penceramah) : null,
        masaWaktu: { ...WAKTU_MASA_DEFAULT, ...data.masa_waktu }, masaProgram: { ...PROGRAM_MASA_DEFAULT, ...data.masa_program },
      })
    }).catch(() => {})
    return () => { batal = true }
  }, [token, pin])
  return alat
}
