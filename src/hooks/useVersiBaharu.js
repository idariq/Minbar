import { useEffect, useState } from "react"

const AWAL = 8000 // ms selepas aplikasi dibuka: selamat dimuat semula sendiri jika belum disentuh

/** true = versi baharu sudah dimuat turun dan menunggu aplikasi dimuat semula.
 *  Versi baharu disemak setiap kali aplikasi dibuka semula; tanpa ini telefon kekal pada versi lama selagi aplikasi tidak ditutup sepenuhnya. */
export function useVersiBaharu() {
  const [baharu, setBaharu] = useState(false)
  useEffect(() => {
    const sw = navigator.serviceWorker
    if (!sw) return
    let dikawal = !!sw.controller, disentuh = false
    const sentuh = () => { disentuh = true }
    const tukar = () => {
      if (!dikawal) { dikawal = true; return } // pemasangan pertama, bukan versi baharu
      if (!disentuh && performance.now() < AWAL) window.location.reload()
      else setBaharu(true)
    }
    const nampak = () => { if (document.visibilityState === "visible") sw.getRegistration().then(r => r?.update()).catch(() => {}) }
    sw.addEventListener("controllerchange", tukar)
    document.addEventListener("visibilitychange", nampak)
    window.addEventListener("pointerdown", sentuh, true)
    window.addEventListener("keydown", sentuh, true)
    return () => {
      sw.removeEventListener("controllerchange", tukar)
      document.removeEventListener("visibilitychange", nampak)
      window.removeEventListener("pointerdown", sentuh, true)
      window.removeEventListener("keydown", sentuh, true)
    }
  }, [])
  return baharu
}
