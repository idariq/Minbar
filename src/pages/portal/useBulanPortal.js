import { useEffect, useState } from "react"
import { supabase } from "../../supabase.js"
import { isoHariIni } from "../../biro/ringkasan.js"

/** Bulan lalai: bulan semasa jika ada dalam senarai, jika tidak yang terkini. */
export function bulanLalai(senarai) {
  if (!senarai?.length) return null
  const kini = isoHariIni().slice(0, 7)
  return (senarai.find(b => b.bulan === kini) || senarai[0]).id
}

/** Muat senarai bulan + satu bulan terpilih daripada fungsi portal (baca sahaja). */
export function useBulanPortal(fungsi, token, pin) {
  const [senarai, setSenarai] = useState(null)
  const [id, setId] = useState(null)
  const [bulan, setBulan] = useState(null)
  const [ralat, setRalat] = useState("")
  const [cuba, setCuba] = useState(0)

  useEffect(() => {
    let batal = false
    supabase.rpc(fungsi, { p_token: token, p_pin: pin || null }).then(({ data, error }) => {
      if (batal) return
      if (error || !Array.isArray(data)) return setRalat("Gagal memuatkan senarai bulan.")
      setRalat(""); setSenarai(data); setId(bulanLalai(data))
    }).catch(() => { if (!batal) setRalat("Sambungan bermasalah.") })
    return () => { batal = true }
  }, [fungsi, token, pin, cuba])

  useEffect(() => {
    if (!id) return
    let batal = false
    supabase.rpc(fungsi, { p_token: token, p_pin: pin || null, p_bulan_id: id }).then(({ data, error }) => {
      if (batal) return
      if (error || !data) return setRalat("Gagal memuatkan bulan ini.")
      setRalat(""); setBulan(data)
    }).catch(() => { if (!batal) setRalat("Sambungan bermasalah.") })
    return () => { batal = true }
  }, [fungsi, token, pin, id])

  // bulan sepadan dengan id terpilih sahaja (elak paparan bulan lapuk semasa tukar bulan)
  return { senarai, id, setId, bulan: bulan?.id === id ? bulan : null, ralat, cuba: () => { setBulan(null); setCuba(c => c + 1) } }
}
