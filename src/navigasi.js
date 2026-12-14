// Penyepadu butang kembali sistem (Android/gerak isyarat/pelayar) dengan lapisan dalam-apl.
// Setiap lapisan (tab bukan Utama, paparan dalam, pratonton) menolak SATU entri sejarah semasa aktif;
// butang kembali sistem memanggil `kembali()` lapisan teratas, bukan keluar dari apl.
// `kembali()` boleh async dan mengembalikan `false` bila pengguna batal (cth. dialog "Tutup tanpa simpan?").
const tindanan = []
let abaikan = 0
let dipasang = false

function pasang() {
  if (dipasang) return
  dipasang = true
  window.addEventListener("popstate", async () => {
    if (abaikan > 0) { abaikan--; return }
    const lapisan = tindanan[tindanan.length - 1]
    if (!lapisan || lapisan.sudahPop) return
    lapisan.sudahPop = true
    let hasil
    try { hasil = await lapisan.kembali() } catch { hasil = false }
    // Dibatalkan, atau lapisan masih aktif selepas kembali() → pulihkan entri supaya kembali seterusnya berfungsi.
    if (hasil === false && tindanan.includes(lapisan)) { lapisan.sudahPop = false; window.history.pushState({ minbar: 1 }, "") }
  })
}

export function daftarKembali(kembali) {
  pasang()
  const lapisan = { kembali, sudahPop: false }
  tindanan.push(lapisan)
  window.history.pushState({ minbar: 1 }, "")
  return () => {
    const i = tindanan.indexOf(lapisan)
    if (i >= 0) tindanan.splice(i, 1)
    // Ditutup melalui UI (bukan butang sistem) → buang entri sejarah yang ditolak tadi.
    if (!lapisan.sudahPop) { abaikan++; window.history.back() }
  }
}
