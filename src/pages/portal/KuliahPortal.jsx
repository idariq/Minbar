import KepingKuliah from "../../biro/views/KepingKuliah.jsx"
import { gambarSlot } from "../../biro/programBesar.js"
import { butiranSlot, namaSebenar } from "../../biro/slot.js"

/** Satu kuliah dalam portal: rupa yang sama dengan aplikasi, lihat sahaja, tanpa status Hadir dan tanpa kewangan.
 *  `onClick` = buka poster (pautan Pengerusi sahaja).
 *  `penceramah` = [{ nama, gambar_url }] daripada portal_jadual (tiada sebelum SQL 00000025 dijalankan: bayang orang dipaparkan). */
export default function KuliahPortal({ s, penceramah = [], onClick }) {
  const slot = ["Tangguh", "Ganti"].includes(s.status) ? s : { ...s, status: "" }
  const { tajuk, sub } = butiranSlot(slot, penceramah)
  // Hanya Pengerusi boleh menekannya (untuk poster), jadi semua butiran program besar ditulis terus
  return <KepingKuliah slot={slot} tajuk={tajuk} sub={s.programRasmi ? [namaSebenar(s), s.pengisian, s.notaProgram].filter(Boolean).join(", ") : sub}
    gambarUrl={gambarSlot(slot, penceramah)} labelStatus={s.status === "Tangguh" ? "Ditangguh" : undefined} onClick={onClick} />
}
