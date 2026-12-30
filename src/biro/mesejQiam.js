// Teks WhatsApp yang mengiringi kad jemputan imam Qiamullail. Semua malam yang dipegangnya disebut dalam satu mesej.
import { tahunHijri, tarikhQiam } from "./musim.js"
import { hariDari, tambahHari, tarikhPenuh } from "./tarikh.js"

/** "Awal pagi Selasa, 2 Mac 2027 (malam Isnin)": malamnya disebut supaya tidak tersilap hari. */
export const bilaQiam = iso => (iso ? `Awal pagi ${hariDari(iso)}, ${tarikhPenuh(iso)} ${iso.slice(0, 4)} (malam ${hariDari(tambahHari(iso, -1))})` : "")

export function mesejImam(musim, nama) {
  const { masa, tentatif, malam } = musim.qiam, tahun = tahunHijri(musim.mula)
  const baris = malam.filter(x => x.penceramah === nama).map(x => `• Malam ${x.malam} Ramadan${tahun ? ` ${tahun}H` : ""}\n  ${bilaQiam(tarikhQiam(musim.mula, x.malam))}`)
  return [
    `Assalamualaikum ${nama}.`, "",
    "Pihak Masjid Parit Setongkat menjemput Ustaz menjadi imam Qiamullail pada:", "", ...baris,
    ...(masa?.trim() ? ["", `Masa: ${masa.trim()}`] : []),
    ...(tentatif?.trim() ? ["", "Tentatif:", tentatif.trim()] : []),
    "", "Mohon Ustaz sahkan kehadiran. Terima kasih Ustaz.",
  ].join("\n")
}
