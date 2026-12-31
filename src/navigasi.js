// Penyepadu butang kembali sistem (Android/gerak isyarat/pelayar) dengan lapisan dalam-apl.
// Setiap lapisan (tab bukan Utama, paparan dalam, pratonton) menolak SATU entri sejarah semasa aktif;
// butang kembali sistem memanggil `kembali()` lapisan teratas, bukan keluar dari apl.
// `kembali()` boleh async dan mengembalikan `false` bila pengguna batal (cth. dialog "Tutup tanpa simpan?").
const tindanan = []
let abaikan = 0
let dipasang = false
let baki = 0 // entri lapisan yang baru ditutup, belum dibuang daripada sejarah
let tertunda = 0 // entri lapisan baharu yang menunggu `go()` selesai

// `go()` berjalan kemudian. Entri yang ditolak sebelum ia selesai akan turut dibuang, lalu kiraan tersasar dan apl boleh tertutup:
// tunggu popstate dahulu.
function tolak() {
  if (abaikan) tertunda++
  else window.history.pushState({ minbar: 1 }, "")
}

// Buang entri lebihan selepas kemas kini skrin selesai. Ditangguh supaya helaian yang digantikan terus oleh
// helaian lain menggunakan semula entri yang sama: `back()` serentak dengan `pushState()` boleh berundur terlalu jauh.
function buangBaki() {
  if (!baki || abaikan) return
  const n = baki
  baki = 0
  abaikan++ // satu go(-n) = satu popstate
  window.history.go(-n)
}

function pasang() {
  if (dipasang) return
  dipasang = true
  window.addEventListener("popstate", async () => {
    if (abaikan > 0) {
      abaikan--
      while (tertunda) { tertunda--; tolak() }
      return buangBaki()
    }
    const lapisan = tindanan[tindanan.length - 1]
    if (!lapisan || lapisan.sudahPop) return
    lapisan.sudahPop = true
    let hasil
    try { hasil = await lapisan.kembali() } catch { hasil = false }
    // Dibatalkan, atau lapisan masih aktif selepas kembali() → pulihkan entri supaya kembali seterusnya berfungsi.
    if (hasil === false && tindanan.includes(lapisan)) { lapisan.sudahPop = false; tolak() }
  })
}

export function daftarKembali(kembali) {
  pasang()
  const lapisan = { kembali, sudahPop: false }
  tindanan.push(lapisan)
  if (baki > 0) baki--
  else tolak()
  return () => {
    const i = tindanan.indexOf(lapisan)
    if (i >= 0) tindanan.splice(i, 1)
    // Ditutup melalui UI (bukan butang sistem) → buang entri sejarah yang ditolak tadi.
    if (lapisan.sudahPop) return
    if (tertunda) tertunda--
    else { baki++; setTimeout(buangBaki, 0) }
  }
}
