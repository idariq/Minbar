import { useState } from "react"
import { useUi } from "../../context/UiContext.jsx"
import { PESAN_LIHAT } from "../../pasang.js"

/** Membatalkan tukaran tugas `nama` selepas disahkan. `onTukar({ batal })` memulangkan "ok" atau sebab gagal; `sibuk` = id yang sedang dibatalkan. */
export function useBatalTukar(nama, onTukar) {
  const { sahkan, notis } = useUi(), [sibuk, setSibuk] = useState("")
  async function batal(t) {
    const rakan = t.a === nama ? t.b : t.a
    if (!(await sahkan({ tajuk: "Batalkan tukaran?", mesej: `Tugas anda dan ${rakan} akan kembali seperti sebelum ditukar. Pastikan ${rakan} tahu.`, labelYa: "Ya, batalkan", labelBatal: "Kekalkan" }))) return
    setSibuk(t.id)
    const status = await onTukar({ batal: t.id })
    setSibuk("")
    if (status === "lihat") notis(PESAN_LIHAT, "info")
    else if (status !== "ok") notis(status === "gagal" ? "Belum dibatalkan. Semak sambungan internet, kemudian cuba lagi." : "Tukaran ini tidak boleh dibatalkan lagi. Beritahu Biro Pendidikan.")
  }
  return { batal, sibuk }
}
