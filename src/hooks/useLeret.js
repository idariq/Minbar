import { useLayoutEffect, useRef } from "react"

const TEPI = 28    // px dari tepi skrin: milik gerak isyarat "kembali" telefon
const JARAK = 56   // px mendatar sebelum dikira leret
const TEMPOH = 800 // ms

/** Leret kiri/kanan dengan satu jari. `onLeret(arah)`: 1 = ke kiri (seterusnya), -1 = ke kanan (sebelumnya).
 *  Jangan tambah `touch-action: pan-y` pada bekasnya: Chrome akan menelan ketikan pertama selepas leret pantas.
 *  Diabaikan jika helaian/pratonton terbuka, semasa menaip, dan pada tepi skrin. */
export function useLeret(onLeret) {
  const mula = useRef(null)
  return {
    onTouchStart: e => {
      const dalam = e.touches.length === 1 && !e.leretDiambil
      e.leretDiambil = true // kawasan leret di dalam (cth. jalur minggu) didahulukan
      const t = e.touches[0]
      mula.current = dalam && t.clientX > TEPI && t.clientX < window.innerWidth - TEPI
        && !document.querySelector('[role="dialog"], [role="alertdialog"]') && !document.activeElement?.matches("input, textarea, select")
        ? { x: t.clientX, y: t.clientY, masa: e.timeStamp } : null
    },
    onTouchMove: e => { if (e.touches.length > 1) mula.current = null },
    onTouchCancel: () => { mula.current = null },
    onTouchEnd: e => {
      const m = mula.current
      mula.current = null
      if (!m || e.timeStamp - m.masa > TEMPOH) return
      const t = e.changedTouches[0], dx = t.clientX - m.x, dy = t.clientY - m.y
      if (Math.abs(dx) >= JARAK && Math.abs(dx) > Math.abs(dy) * 1.8) onLeret(dx < 0 ? 1 : -1)
    },
  }
}

/** Leret yang menukar kandungan: `kunci` = apa yang sedang dipaparkan. Kandungan baharu menggelongsor masuk dari arah leret.
 *  `onLeret(arah)` pulangkan false jika tiada pertukaran. Sebarkan hasilnya pada bekas kandungan. */
export function useLeretGelongsor(kunci, onLeret) {
  const ref = useRef(null), arah = useRef(0), sibuk = useRef(false)
  const sentuh = useLeret(async a => {
    if (sibuk.current) return
    sibuk.current = true
    arah.current = a
    try { if ((await onLeret(a)) === false) arah.current = 0 } finally { sibuk.current = false }
  })
  useLayoutEffect(() => {
    const a = arah.current
    arah.current = 0
    if (!a || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    ref.current?.animate?.([{ transform: `translateX(${a * 64}px)`, opacity: 0.3 }, { transform: "none", opacity: 1 }], { duration: 220, easing: "ease-out" })
  }, [kunci])
  return { ref, ...sentuh }
}
