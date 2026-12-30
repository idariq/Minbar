// Apa yang akan hilang jika satu bulan dipadam: ditunjukkan sebelum kata laluan diminta.
import { semuaSlot, senaraiGanti } from "./biro/pegawai.js"
import { rm } from "./biro/ringkasan.js"

/** "38 kuliah, 22 sudah direkod, terimaan RM 1150" */
export function isiBulanKuliah(data) {
  const slot = semuaSlot(data), rekod = slot.filter(s => s.status || s.sebenar || s.ditangguhJadual).length
  const terima = [...(data?.lejar ? data.terimaan || [] : data?.agihan || [])].reduce((n, t) => n + (Number(t.jumlah) || 0), 0)
  return [`${slot.length} kuliah`, rekod && `${rekod} sudah direkod`, terima && `terimaan ${rm(terima)}`].filter(Boolean).join(", ")
}

/** "155 waktu imam dan bilal sudah diisi, 3 penggantian, sudah dikunci" */
export function isiBulanPegawai(data) {
  const isi = semuaSlot(data).filter(s => s.imam || s.bilal).length, ganti = data?.dikunci ? senaraiGanti(data).length : 0
  return [isi ? `${isi} waktu imam dan bilal sudah diisi` : "Belum ada nama yang diisi", ganti && `${ganti} penggantian`, data?.tukaran?.length && `${data.tukaran.length} tukar tugas`, data?.dikunci && "sudah dikunci"].filter(Boolean).join(", ")
}
