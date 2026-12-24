import { kiraBakiHadapan } from "./agihan.js"
import { adaLejar, bakiBawaHadapan } from "./lejar.js"

/** Segerakkan baki yang dibawa dari bulan sebelum. Mengembalikan data baharu, atau objek `data` yang sama jika tiada perubahan.
 *  `lepas` = rekod { bulan, data } bulan sebelum (atau null). */
export function segerakBakiLalu(data, lepas) {
  if (!data || !lepas?.data) return data
  if (adaLejar(data)) {
    // Bulan lejar: bukaan (baki tunai/tuntutan dibawa) ikut bulan lalu, kecuali ditetapkan manual
    if (data.lejar.bukaanManual) return data
    const bukaan = bakiBawaHadapan(lepas.data, lepas.bulan, kiraBakiHadapan)
    return bukaan === (Number(data.lejar.bukaan) || 0) ? data : { ...data, lejar: { ...data.lejar, bukaan } }
  }
  const c = kiraBakiHadapan(lepas.data, lepas.bulan)
  if (!c) return data
  const bl = data.bakiLalu || { subuhSet: 0, selainSubuhSet: 0, catatan: "" }
  if ((bl.subuhSet || 0) === c.subuhSet && (bl.selainSubuhSet || 0) === c.selainSubuhSet) return data
  return { ...data, bakiLalu: { ...bl, subuhSet: c.subuhSet, selainSubuhSet: c.selainSubuhSet } }
}
