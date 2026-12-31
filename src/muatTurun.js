const dua = n => String(n).padStart(2, "0")

/** Nama fail dengan tarikh dan masa muat turun, cth. "Poster (31-12 14.47.13).png": telefon bertanya "Download file again?" jika nama yang sama sudah ada. */
export function namaUnik(nama, d = new Date()) {
  const i = nama.lastIndexOf("."), cop = ` (${dua(d.getDate())}-${dua(d.getMonth() + 1)} ${dua(d.getHours())}.${dua(d.getMinutes())}.${dua(d.getSeconds())})`
  return i > 0 ? nama.slice(0, i) + cop + nama.slice(i) : nama + cop
}

/** Muat turun fail di `url` dengan nama yang unik. */
export function muatTurun(url, nama) {
  const a = document.createElement("a")
  a.href = url; a.download = namaUnik(nama)
  document.body.appendChild(a); a.click(); a.remove()
}
