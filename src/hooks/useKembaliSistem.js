import { useEffect, useRef } from "react"
import { daftarKembali } from "../navigasi.js"

/** Selagi `aktif`, butang kembali sistem memanggil `kembali` (bukan keluar apl). */
export function useKembaliSistem(aktif, kembali) {
  const ref = useRef(kembali)
  useEffect(() => { ref.current = kembali })
  useEffect(() => {
    if (!aktif) return
    return daftarKembali(() => ref.current())
  }, [aktif])
}
