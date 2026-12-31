// Teks WhatsApp yang mengiringi kad Kuliah Asar Ramadan: semua tarikh penceramah itu disebut dalam satu mesej.
import { PENGAJIAN_AM } from "./konstanta.js"
import { hariRamadan, pengisianAsar, tahunHijri } from "./musim.js"
import { hariDari, tarikhPenuh } from "./tarikh.js"

/** Hari-hari seorang penceramah: [{ hari, pengisian, tarikh: [{ ke, iso }] }], ikut turutan tarikh pertamanya. */
export function hariAsar(musim, nama) {
  const semua = hariRamadan(musim)
  return musim.asar.filter(a => a.penceramah === nama)
    .map(a => ({ hari: a.hari, pengisian: pengisianAsar(a) || PENGAJIAN_AM, tarikh: semua.filter(d => hariDari(d.iso) === a.hari) }))
    .sort((a, b) => a.tarikh[0].ke - b.tarikh[0].ke)
}

export function mesejAsar(musim, nama) {
  const sapaan = nama.includes("Ustazah") ? "Ustazah" : "Ustaz", tahun = tahunHijri(musim.mula), masa = musim.masaAsar?.trim()
  const bahagian = hariAsar(musim, nama).flatMap(({ hari, pengisian, tarikh }) => [
    "", `Setiap ${hari} (${pengisian}):`, ...tarikh.map(({ ke, iso }) => `• ${ke} Ramadan, ${tarikhPenuh(iso)} ${iso.slice(0, 4)}`),
  ])
  return [
    `Assalamualaikum ${sapaan}, bersama ini disertakan takwim Kuliah Asar Ramadan${tahun ? ` ${tahun}H` : ""} di Masjid Parit Setongkat sebagai rujukan.`, ...bahagian,
    ...(masa ? ["", `Masa: ${masa}`] : []),
    "", `Jika ada sebarang perubahan di pihak ${sapaan}, mohon maklumkan kepada saya lebih awal. Terima kasih ${sapaan}.`,
  ].join("\n")
}
