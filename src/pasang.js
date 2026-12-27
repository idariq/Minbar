// Memasang pautan portal sebagai ikon pada telefon. Manifestnya sendiri (public/portal.webmanifest) membuka `/?pautan=1`, iaitu
// pautan terakhir yang dibuka pada telefon itu; tokennya disimpan pada peranti sahaja dan tidak ditulis dalam manifest.
import { useSyncExternalStore } from "react"

const KUNCI_TOKEN = "minbar_pautan", KUNCI_PASANG = "minbar_pasang" // pasang: "nanti" | "siap"
const baca = k => { try { return localStorage.getItem(k) } catch { return null } }
const tulis = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k) } catch { /* storan disekat */ } }

const params = new URLSearchParams(window.location.search)
/** Ikon yang dipasang dibuka tetapi pautannya tidak lagi ada pada telefon ini. */
export const pautanHilang = params.has("pautan") && !baca(KUNCI_TOKEN)
export const tokenPautan = params.get("portal") || (params.has("pautan") ? baca(KUNCI_TOKEN) : null)
export const ingatPautan = token => tulis(KUNCI_TOKEN, token)

const ua = navigator.userAgent
export const iphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
const telefon = iphone || /Android/.test(ua)
const dalamIkon = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true

let acara = null // beforeinstallprompt yang ditangguhkan
let status = baca(KUNCI_PASANG) || ""
const pendengar = new Set()
const ubah = s => { status = s; tulis(KUNCI_PASANG, s); pendengar.forEach(f => f()) }

/** Dipanggil sebelum React: tukar manifest pentadbir kepada manifest portal, dan simpan tawaran pasang daripada pelayar. */
export function sediaPasang() {
  if (!tokenPautan && !pautanHilang) return
  const m = document.querySelector('link[rel="manifest"]')
  // iPhone menyimpan alamat halaman ini sendiri apabila tiada manifest (storannya berasingan daripada Safari)
  if (iphone) m?.remove()
  else if (m) m.href = "/portal.webmanifest"
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); acara = e
    if (status === "siap") ubah("nanti") // ikon sudah dibuang, jadi boleh dipasang semula
  })
  window.addEventListener("appinstalled", () => { acara = null; ubah("siap") })
}

/** "" = belum ditanya, "nanti" = ditangguhkan, "siap" = sudah dipasang atau tidak berkaitan (komputer, dibuka dari ikon). */
export const useStatusPasang = () => {
  const s = useSyncExternalStore(f => { pendengar.add(f); return () => pendengar.delete(f) }, () => status)
  return !telefon || dalamIkon ? "siap" : s
}
export const tangguhPasang = () => ubah("nanti")
export const tandaPasang = () => ubah("siap")

/** Buka tetingkap pasang telefon. Pulangkan "ya" | "tidak", atau "langkah" jika pelayar ini perlu dipasang secara manual. */
export async function mintaPasang() {
  if (!acara) return "langkah"
  const e = acara
  acara = null // setiap tawaran hanya boleh digunakan sekali
  try { await e.prompt(); return (await e.userChoice).outcome === "accepted" ? "ya" : "tidak" } catch { return "langkah" }
}
