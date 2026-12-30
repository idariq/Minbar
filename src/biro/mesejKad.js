// Teks WhatsApp yang mengiringi kad penceramah. Dibaca oleh penceramah sendiri: batal dan tangguh sama-sama disebut "ditangguhkan", seperti dalam kad.
import { LALUAN } from "./programBesar.js"
import { ditangguh } from "./slot.js"
import { hariDari, tarikhKeISO, tarikhPenuh } from "./tarikh.js"

/** `senarai` = kuliah seorang penceramah dalam `bulan` ("2027-01"), mengikut tarikh, dengan `sebab` jika dibatalkan; `hariIni` = tarikh ISO.
 *  Yang ditangguhkan tetapi sudah lepas tidak disebut, kecuali jika tiada satu pun kuliah yang diadakan bulan itu. */
export function mesejKad({ nama, senarai, bulan, bulanLabel, takwim, hariIni }) {
  const sapaan = nama.includes("Ustazah") ? "Ustazah" : "Ustaz"
  const iso = s => tarikhKeISO(s.tarikh, bulan), depan = s => !iso(s) || iso(s) >= hariIni
  const tangguh = senarai.filter(ditangguh), jalan = senarai.filter(s => !ditangguh(s))
  const poin = s => {
    const sebab = s.sebab?.startsWith(LALUAN) ? s.sebab[0].toLowerCase() + s.sebab.slice(1) : s.sebab
    return `• ${[iso(s) && `${hariDari(iso(s))}, ${tarikhPenuh(iso(s))}`, s.waktu].filter(Boolean).join(", ")}${sebab ? ` (${sebab})` : ""}`
  }
  if (tangguh.length && !jalan.length) return `Assalamualaikum ${sapaan}, maaf mengganggu. Pihak masjid memohon maaf kerana kuliah ${sapaan} pada bulan ${bulanLabel} terpaksa ditangguhkan:\n${tangguh.map(poin).join("\n")}\n\nKuliah ${sapaan} akan bersambung semula pada bulan yang akan datang, in sha Allah.`
  const buka = `Assalamualaikum ${sapaan}, bersama ini disertakan ${takwim.toLowerCase()} bulan ${bulanLabel} sebagai rujukan.`, ubah = `Jika ada sebarang perubahan di pihak ${sapaan}, mohon maklumkan kepada saya`
  const sebut = tangguh.filter(depan)
  if (!sebut.length) return `${buka} ${ubah} lebih awal. Terima kasih ${sapaan}.`
  return `${buka}\n\nPihak masjid memohon maaf kerana kuliah ${sapaan} pada tarikh berikut terpaksa ditangguhkan:\n${sebut.map(poin).join("\n")}\n\n${jalan.some(depan) ? "Kuliah yang lain diteruskan seperti dalam takwim, in sha Allah. " : ""}${ubah}. Terima kasih ${sapaan}.`
}
