// Teks WhatsApp yang mengiringi kad imam Qiamullail, dihantar selepas imam bersetuju. Semua malam yang dipegangnya disebut dalam satu mesej.
import { tahunHijri, tarikhQiam } from "./musim.js"
import { hariDari, tambahHari, tarikhPenuh } from "./tarikh.js"

/** "Awal pagi Selasa, 2 Mac 2027 (malam Isnin)": malamnya disebut supaya tidak tersilap hari. */
export const bilaQiam = iso => (iso ? `Awal pagi ${hariDari(iso)}, ${tarikhPenuh(iso)} ${iso.slice(0, 4)} (malam ${hariDari(tambahHari(iso, -1))})` : "")

export function mesejImam(musim, nama) {
  const { masa, tentatif, malam } = musim.qiam, tahun = tahunHijri(musim.mula)
  const baris = malam.filter(x => x.penceramah === nama).map(x => `• Malam ${x.malam} Ramadan${tahun ? ` ${tahun}H` : ""}\n  ${bilaQiam(tarikhQiam(musim.mula, x.malam))}`)
  return [
    `Assalamualaikum ${nama}.`, "",
    "Terima kasih atas persetujuan Ustaz menjadi imam Qiamullail di Masjid Parit Setongkat. Bersama ini disertakan tarikh dan masanya sebagai rujukan:", "", ...baris,
    ...(masa?.trim() ? ["", `Masa: ${masa.trim()}`] : []),
    ...(tentatif?.trim() ? ["", "Tentatif:", tentatif.trim()] : []),
    "", "Jika ada sebarang perubahan di pihak Ustaz, mohon maklumkan kepada saya lebih awal. Terima kasih Ustaz.",
  ].join("\n")
}
