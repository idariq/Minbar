import { supabase } from "../supabase.js"

/** Kecilkan gambar dalam telefon dan muat naik ke storan. `lutsinar` = kekalkan latar lutsinar (gambar orang). Pulangkan URL awam. */
export async function muatNaikGambar(file, laluan, { maks, lutsinar = false }) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise((ok, gagal) => { img.onload = ok; img.onerror = () => gagal(new Error("Fail ini bukan gambar. Pilih gambar PNG atau JPG.")); img.src = url })
    const z = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement("canvas")
    c.width = Math.round(img.naturalWidth * z); c.height = Math.round(img.naturalHeight * z)
    const ctx = c.getContext("2d")
    const png = lutsinar && file.type !== "image/jpeg"
    if (!png) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height) }
    ctx.drawImage(img, 0, 0, c.width, c.height)
    const data = await new Promise(r => c.toBlob(r, png ? "image/png" : "image/jpeg", 0.9))
    if (!data) throw new Error("Gambar ini tidak dapat dibaca.")
    const fail = `${laluan}.${png ? "png" : "jpg"}`, storan = supabase.storage.from("penceramah")
    const { error } = await storan.upload(fail, data, { upsert: true, contentType: data.type })
    if (error) throw new Error("Gambar tidak dapat dimuat naik. Semak sambungan internet, kemudian cuba lagi.")
    return `${storan.getPublicUrl(fail).data.publicUrl}?t=${Date.now()}`
  } finally { URL.revokeObjectURL(url) }
}
