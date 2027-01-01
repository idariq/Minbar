import { useLayoutEffect, useEffect, useRef, useState } from "react"
import { penatalHalaman } from "../penatal.js"

const TEPI = 28      // px dari tepi skrin: milik gerak isyarat "kembali" telefon
const JARAK = 56     // px mendatar paling sedikit untuk dikira leret pantas
const PANTAS = 0.2   // px/ms: leret pantas bertukar walaupun belum jauh
const SEPARUH = 0.3  // bahagian lebar: leret perlahan bertukar selepas jarak ini

const geser = (el, x) => { el.style.transform = x ? `translate3d(${x}px, 0, 0)` : "" }

async function luncur(el, dari, ke, tempoh) {
  geser(el, ke)
  if (!el.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const gerak = el.animate([{ transform: `translate3d(${dari}px, 0, 0)` }, { transform: `translate3d(${ke}px, 0, 0)` }], { duration: tempoh, easing: "cubic-bezier(0.22, 0.8, 0.3, 1)" })
  await Promise.race([gerak.finished.catch(() => {}), new Promise(r => setTimeout(r, tempoh + 120))])
}

/** Leret mengikut jari, seperti carousel. `kunci` = apa yang sedang dipaparkan; `ada(arah)` = ada kandungan di sebelah (1 = seterusnya, -1 = sebelumnya);
 *  `pindah(arah)` menukar kandungan, pulangkan false jika dibatalkan (kandungan meluncur balik). `sela` = px antara dua kandungan.
 *  Pulangan: `bekas` (ref kawasan sentuhan), `landasan` (ref bahagian yang bergerak, `position: relative`),
 *  `jiran` = null | { arah, atas, gaya }: semasa bukan null, paparkan kandungan sebelah dalam landasan dengan `gaya` itu.
 *  Diabaikan jika helaian/pratonton terbuka, semasa menaip, pada tepi skrin, dan dalam elemen `data-tiada-leret`.
 *  Dalam elemen `data-leret-hujung` (kandungan yang ditatal ke sisi), tatalannya didahulukan. Leret di hujungnya
 *  hanya menghantar peristiwa `leret-hujung` (detail = arah); elemen itu memaparkan petunjuk dan menulis arahnya dalam atribut tersebut,
 *  lalu leret berikutnya ke arah yang sama barulah menukar kandungan.
 *  Jangan tambah `touch-action: pan-y` pada bekasnya: Chrome akan menelan ketikan pertama selepas leret pantas. */
export function useLeretGelongsor({ kunci, ada, pindah, sela = 0 }) {
  const [bekas, setBekas] = useState(null)
  const [sebelah, setSebelah] = useState(null) // { arah, atas, kunci }
  const landasan = useRef(null), kini = useRef(null), sibuk = useRef(false), menunggu = useRef(false)

  useLayoutEffect(() => { kini.current = { kunci, ada, pindah } })
  // Kandungan baharu sudah dipaparkan: letak semula landasan sebelum skrin dilukis
  useLayoutEffect(() => {
    menunggu.current = false
    if (landasan.current) geser(landasan.current, 0)
  }, [kunci])

  useEffect(() => {
    if (!bekas) return undefined
    let g = null // gerak isyarat semasa
    const lebar = () => landasan.current.offsetWidth + sela
    const tunjuk = arah => { g.arah = arah; setSebelah({ arah, atas: penatalHalaman().scrollTop, kunci: kini.current.kunci }) }

    const balik = async dari => { if (landasan.current) await luncur(landasan.current, dari, 0, 220) }
    async function lepas(dibatalkan) {
      const s = g
      g = null
      if (!s?.mendatar || !landasan.current) return
      const { x, arah } = s, jauh = Math.abs(x), laju = -arah * s.laju // positif = masih ke arah leret
      const tukar = !dibatalkan && x && kini.current.ada(arah) && ((laju > PANTAS && Math.abs(s.dx) >= JARAK) || (jauh > lebar() * SEPARUH && laju > -PANTAS))
      sibuk.current = true
      try {
        if (!tukar) return await balik(x)
        const L = lebar()
        menunggu.current = true
        await luncur(landasan.current, x, -arah * L, Math.min(260, Math.max(130, (L - jauh) / Math.max(laju, 1.1))))
        const jadi = await Promise.resolve(kini.current.pindah(arah)).catch(() => false)
        if (jadi !== false) for (let i = 0; menunggu.current && i < 3; i++) await new Promise(r => setTimeout(r, 30))
        if (menunggu.current) { menunggu.current = false; await balik(-arah * L) }
      } finally {
        sibuk.current = false
        setSebelah(null)
      }
    }

    const mula = e => {
      if (e.touches.length > 1) return lepas(true)
      if (e.leretDiambil) return
      e.leretDiambil = true // kawasan leret di dalam (cth. jalur minggu) didahulukan
      const t = e.touches[0]
      g = !sibuk.current && landasan.current && !e.target.closest("[data-tiada-leret]") && t.clientX > TEPI && t.clientX < window.innerWidth - TEPI
        && !document.querySelector('[role="dialog"], [role="alertdialog"]') && !document.activeElement?.matches("input, textarea, select")
        ? { hujung: e.target.closest("[data-leret-hujung]"), x0: t.clientX, y0: t.clientY, x: 0, laju: 0, jejak: [] } : null
    }
    const gerak = e => {
      if (!g) return
      const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0
      if (!g.mendatar) {
        if (Math.hypot(dx, dy) < 8) return
        if (Math.abs(dx) <= Math.abs(dy) * 1.4) { g = null; return } // menatal menegak
        const h = g.hujung
        if (h && (dx < 0 ? h.scrollLeft < h.scrollWidth - h.clientWidth - 1 : h.scrollLeft > 1)) { g = null; return } // masih boleh ditatal
        const arah = dx < 0 ? 1 : -1
        if (h && h.dataset.leretHujung !== String(arah)) {
          g = null
          if (kini.current.ada(arah)) h.dispatchEvent(new CustomEvent("leret-hujung", { detail: arah }))
          return
        }
        g.mendatar = true
        g.mula = dx // mula dari sini supaya kandungan tidak melompat
        tunjuk(dx < 0 ? 1 : -1)
      }
      if (e.cancelable) e.preventDefault()
      const x = dx - g.mula, arah = x ? (x < 0 ? 1 : -1) : g.arah
      if (arah !== g.arah) tunjuk(arah)
      g.dx = dx
      g.x = kini.current.ada(arah) ? x : x * 0.22 // hujung: terasa berat, kemudian balik
      geser(landasan.current, g.x)
      g.jejak = [...g.jejak.filter(p => e.timeStamp - p.masa < 120), { x: dx, masa: e.timeStamp }]
    }
    const tamat = e => {
      const p = g?.jejak || [], akhir = p[p.length - 1]
      // Jari yang berhenti dahulu sebelum diangkat tidak dikira laju
      if (p.length > 1 && e.timeStamp - akhir.masa < 100) g.laju = (akhir.x - p[0].x) / Math.max(1, akhir.masa - p[0].masa)
      lepas(false)
    }
    const batal = () => lepas(true)
    bekas.addEventListener("touchstart", mula, { passive: true })
    bekas.addEventListener("touchmove", gerak, { passive: false })
    bekas.addEventListener("touchend", tamat)
    bekas.addEventListener("touchcancel", batal)
    return () => {
      bekas.removeEventListener("touchstart", mula)
      bekas.removeEventListener("touchmove", gerak)
      bekas.removeEventListener("touchend", tamat)
      bekas.removeEventListener("touchcancel", batal)
    }
  }, [bekas, sela])

  const jiran = sebelah?.kunci === kunci && ada(sebelah.arah)
    ? { ...sebelah, gaya: { position: "absolute", top: 0, bottom: 0, width: "100%", left: `calc(${sebelah.arah * 100}% + ${sebelah.arah * sela}px)` } } : null
  return { bekas: setBekas, landasan, jiran }
}
