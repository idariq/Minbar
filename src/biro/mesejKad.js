// Teks WhatsApp yang mengiringi kad penceramah. Dibaca oleh penceramah sendiri: batal dan tangguh sama-sama disebut "ditangguhkan", seperti dalam kad.
import { LALUAN } from "./programBesar.js"
import { sebabRehat } from "./rehat.js"
import { ditangguh } from "./slot.js"
import { hariDari, tarikhKeISO, tarikhPenuh } from "./tarikh.js"

/** `senarai` = kuliah seorang penceramah dalam `bulan` ("2027-01"), mengikut tarikh, dengan `sebab` jika dibatalkan; `hariIni` = tarikh ISO.
 *  Yang ditangguhkan tetapi sudah lepas tidak disebut, kecuali jika tiada satu pun kuliah yang diadakan bulan itu.
 *  Slot dengan `rehat` direhatkan oleh Ramadan atau raya; `sambung` = tarikh ISO kuliah itu bersambung ("" = tidak disebut). */
export function mesejKad({ nama, senarai, bulan, bulanLabel, takwim, hariIni, sambung }) {
  const sapaan = nama.includes("Ustazah") ? "Ustazah" : "Ustaz"
  const iso = s => tarikhKeISO(s.tarikh, bulan), depan = s => !iso(s) || iso(s) >= hariIni
  const rehat = senarai.filter(s => s.rehat), tangguh = senarai.filter(s => !s.rehat && ditangguh(s)), jalan = senarai.filter(s => !s.rehat && !ditangguh(s))
  const poin = s => {
    const sebab = s.sebab?.startsWith(LALUAN) ? s.sebab[0].toLowerCase() + s.sebab.slice(1) : s.sebab
    return `• ${[iso(s) && `${hariDari(iso(s))}, ${tarikhPenuh(iso(s))}`, s.waktu].filter(Boolean).join(", ")}${sebab ? ` (${sebab})` : ""}`
  }
  const semula = sambung ? `dijangka bersambung semula pada ${hariDari(sambung)}, ${tarikhPenuh(sambung)} ${sambung.slice(0, 4)}` : ""
  if (rehat.length && !jalan.length && !tangguh.length) return `Assalamualaikum ${sapaan}, dimaklumkan bahawa kuliah ${sapaan} pada bulan ${bulanLabel} direhatkan sempena ${sebabRehat(rehat)}:\n${rehat.map(poin).join("\n")}\n\n${semula && `Kuliah ${sapaan} ${semula}, in sha Allah. `}Terima kasih ${sapaan}.`
  if (tangguh.length && !jalan.length && !rehat.length) return `Assalamualaikum ${sapaan}, maaf mengganggu. Pihak masjid memohon maaf kerana kuliah ${sapaan} pada bulan ${bulanLabel} terpaksa ditangguhkan:\n${tangguh.map(poin).join("\n")}\n\nKuliah ${sapaan} akan bersambung semula pada bulan yang akan datang, in sha Allah.`
  const buka = `Assalamualaikum ${sapaan}, bersama ini disertakan ${takwim.toLowerCase()} bulan ${bulanLabel} sebagai rujukan.`, ubah = `Jika ada sebarang perubahan di pihak ${sapaan}, mohon maklumkan kepada saya`
  const sebut = tangguh.filter(depan), rehatDepan = rehat.filter(depan)
  if (!sebut.length && !rehatDepan.length) return `${buka} ${ubah} lebih awal. Terima kasih ${sapaan}.`
  const bahagian = [
    rehatDepan.length && `Kuliah ${sapaan} pada tarikh berikut direhatkan sempena ${sebabRehat(rehatDepan)}:\n${rehatDepan.map(poin).join("\n")}`,
    sebut.length && `Pihak masjid memohon maaf kerana kuliah ${sapaan} pada tarikh berikut terpaksa ditangguhkan:\n${sebut.map(poin).join("\n")}`,
  ].filter(Boolean).join("\n\n")
  return `${buka}\n\n${bahagian}\n\n${rehatDepan.length && semula ? `Kuliah ini ${semula}. ` : ""}${jalan.some(depan) ? "Kuliah yang lain diteruskan seperti dalam takwim, in sha Allah. " : ""}${ubah}. Terima kasih ${sapaan}.`
}
