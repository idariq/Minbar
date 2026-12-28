import KepingKuliah from "../../biro/views/KepingKuliah.jsx"
import { getNamaProgram } from "../../biro/program.js"
import { namaSebenar, pengisianRekod } from "../../biro/slot.js"

/** Satu kuliah dalam portal: lihat sahaja, tanpa status Hadir dan tanpa kewangan. */
export default function KuliahPortal({ s }) {
  return <KepingKuliah slot={["Tangguh", "Ganti"].includes(s.status) ? s : { ...s, status: "" }} foto={false} labelStatus={s.status === "Tangguh" ? "Ditangguh" : undefined}
    tajuk={s.programRasmi ? getNamaProgram(s) : namaSebenar(s) || "Belum ditetapkan"} sub={s.programRasmi ? [namaSebenar(s), s.pengisian, s.notaProgram].filter(Boolean).join(", ") : pengisianRekod(s) || getNamaProgram(s)} />
}
