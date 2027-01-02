import KepingKuliah from "../../biro/views/KepingKuliah.jsx"
import { gambarSlot } from "../../biro/programBesar.js"
import { butiranTugas } from "../../biro/programPegawai.js"
import { namaSebenar } from "../../biro/slot.js"

/** Satu kuliah dalam portal: rupa yang sama dengan aplikasi, lihat sahaja, tanpa status Hadir dan tanpa kewangan.
 *  `program` = program yang dikendalikan imam dan bilal Maghrib, dengan nama mereka (pautan Pengerusi, `useJadualSaya`).
 *  `onClick` = buka poster (pautan Pengerusi sahaja).
 *  `penceramah` = [{ nama, gambar_url }] daripada portal_jadual (tiada sebelum SQL 00000025 dijalankan: bayang orang dipaparkan). */
export default function KuliahPortal({ s, penceramah = [], program = [], onClick }) {
  const slot = ["Tangguh", "Ganti"].includes(s.status) ? s : { ...s, status: "" }
  const tugas = program.find(x => x.slot && x.slot === s.id)
  const { tajuk, sub } = butiranTugas(slot, penceramah, tugas?.kendali, tugas)
  // Hanya Pengerusi boleh menekannya (untuk poster), jadi semua butiran program besar ditulis terus
  return <KepingKuliah slot={slot} tajuk={tajuk} sub={s.programRasmi ? [namaSebenar(s), s.pengisian, s.notaProgram].filter(Boolean).join(", ") : sub}
    gambarUrl={gambarSlot(slot, penceramah)} labelStatus={s.status === "Tangguh" ? "Ditangguh" : undefined} onClick={onClick} />
}
