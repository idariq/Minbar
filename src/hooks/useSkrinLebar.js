import { useSyncExternalStore } from "react"

const media = window.matchMedia("(min-width: 760px)")
const langgan = fn => { media.addEventListener("change", fn); return () => media.removeEventListener("change", fn) }

/** Benar pada komputer, tablet dan telefon yang dipusingkan melintang. */
export const useSkrinLebar = () => useSyncExternalStore(langgan, () => media.matches)
