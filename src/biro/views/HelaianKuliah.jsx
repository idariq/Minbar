import { useState } from "react"
import BorangProgram from "./BorangProgram.jsx"
import BorangSlot from "./BorangSlot.jsx"
import SerahanWang from "./SerahanWang.jsx"
import HelaianSlot from "./HelaianSlot.jsx"
import { PROGRAM_OPTS, majlisBesar } from "../konstanta.js"
import { adaLejar } from "../lejar.js"
import { LABEL_POSTER, butiranAsal, jenisPoster, labelKelas, pilihanPengisianGanti, terapGanti, terapProgramGanti, terapStatus } from "../slot.js"
import { pilihanProgramGanti } from "../program.js"
import { formatTarikh, hariDari, tarikhKeISO } from "../tarikh.js"
import { sekarangMalaysia, sudahBerlangsung } from "../waktuSolat.js"

/** Helaian kuliah yang dipilih (`helai.slotId`): tindakan, kemudian borang butiran. Dikongsi tab Kuliah dan Bendahari. */
export default function HelaianKuliah({ bulanAktif, bulanList, cariPenceramah, data, getMasaSlot, helai, janaPosterId, kemas, penceramahList, sahkan, semPenceramah, senaraiProgram, setHelai, setModalPenceramah, statusSimpan, teksSimpan }) {
  const [menjana, setMenjana] = useState(false)
  const bulan = bulanAktif.bulan
  if (helai?.jenis === "serahan") return <SerahanWang {...{ data, bulan, bulanList, kemas, statusSimpan, teksSimpan }} mulaId={helai.slotId} terimaId={helai.terimaId} onTutup={() => setHelai(null)} />
  const mIdx = helai?.slotId ? data.minggu.findIndex(m => m.slots.some(s => s.id === helai.slotId)) : -1
  if (mIdx < 0) return null
  const slot = data.minggu[mIdx].slots.find(s => s.id === helai.slotId)
  const iso = tarikhKeISO(slot.tarikh, bulan)
  const { tajuk, sub } = butiranAsal(slot, penceramahList)
  const jenis = jenisPoster(slot, iso, sekarangMalaysia().iso, semPenceramah)
  const tutup = () => setHelai(null)
  const ubah = fn => kemas(d => { const s = d.minggu.flatMap(m => m.slots).find(x => x.id === slot.id); if (s) fn(s) })

  async function poster() {
    setMenjana(true)
    try { await janaPosterId(slot, mIdx + 1) } finally { setMenjana(false) }
  }
  async function padam() {
    if (!(await sahkan({ tajuk: slot.programRasmi ? "Padam program ini?" : "Padam kuliah ini?", mesej: `${iso ? `${hariDari(iso)} ${formatTarikh(iso)}, ` : ""}${slot.waktu}: ${tajuk}`, labelYa: "Padam", bahaya: true }))) return
    tutup()
    kemas(d => { d.minggu.forEach(m => { m.slots = m.slots.filter(s => s.id !== slot.id) }) })
  }

  if (helai.jenis === "slot") return (
    <HelaianSlot {...{ slot, data, tajuk, sub }}
      atas={[...new Set([iso && hariDari(iso), formatTarikh(iso), slot.waktu, labelKelas({ ...slot, ganti: "" })].filter(Boolean))].join(", ")}
      penceramahList={penceramahList.filter(x => x.nama !== slot.penceramah)} posterSedia={!menjana}
      onStatus={v => ubah(s => { terapStatus(s, v, sudahBerlangsung(s, iso, getMasaSlot(s), sekarangMalaysia())) })}
      onGanti={v => ubah(s => { terapGanti(s, v, penceramahList) })}
      pilihanPengisian={pilihanPengisianGanti(slot, penceramahList)} onPengisianGanti={v => ubah(s => { s.pengisianGanti = v })}
      pilihanProgram={pilihanProgramGanti(slot, senaraiProgram)} onProgramGanti={v => ubah(s => { terapProgramGanti(s, v, penceramahList) })}
      onPoster={jenis ? poster : null} posterLabel={LABEL_POSTER[jenis]}
      onSerahan={() => setHelai({ jenis: "serahan", slotId: slot.id })}
      onUbah={() => setHelai({ jenis: "borang", slotId: slot.id })}
      onTutup={tutup} />
  )
  const programBiasa = nama => !majlisBesar(nama) && [...PROGRAM_OPTS, ...senaraiProgram].includes(nama)
  async function jadiBiasa() {
    if (await sahkan({ tajuk: "Tukar kepada kuliah biasa?", mesej: "Gambar jemputan, atur cara dan poster program ini akan dibuang.", labelYa: "Tukar", bahaya: true }))
      ubah(s => { Object.assign(s, { programRasmi: false, jenisProgram: programBiasa(s.jenisProgram) ? s.jenisProgram : "", posterUrl: "", aturCara: "", notaProgram: "" }); delete s.tetamu; delete s.saguhatiPengerusi; delete s.latarPoster; delete s.ubahPoster })
  }
  if (slot.programRasmi) return (
    <BorangProgram key={slot.id} {...{ slot, bulan, data, penceramahList }} masaLalai={getMasaSlot({ ...slot, masaKustom: "" })}
      onUbah={patch => ubah(s => { Object.assign(s, typeof patch === "function" ? patch(s) : patch) })} onSiap={tutup} onTutup={tutup} onPadam={padam} onBiasa={jadiBiasa} onPoster={jenis === "poster" ? poster : null} posterSedia={!menjana} />
  )
  return (
    <BorangSlot {...{ slot, bulan, penceramahList, senaraiProgram, cariPenceramah }} modLejar={adaLejar(data)} masaTemplat={data.masaTemplat} masaLalai={getMasaSlot({ ...slot, masaKustom: "" })}
      onUbah={patch => ubah(s => { Object.assign(s, patch) })} onTambahPenceramah={() => setModalPenceramah(true)}
      onSiap={tutup} onTutup={tutup} onPadam={padam} />
  )
}
