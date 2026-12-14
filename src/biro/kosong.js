export function slotKosong() {
  return {
    id: crypto.randomUUID(), tarikh: "", hari: "Isnin", waktu: "Maghrib", jenisProgram: "", masaKustom: "",
    pengisian: "", penceramah: "", kadar: 100, sarapan: 0,
    status: "", ganti: "", sebenar: false, dariGanjak: false, muslimat: false, ditangguhJadual: false,
    programRasmi: false, notaProgram: "", kewanganSahaja: false, anjakanKe: "", anjakanDari: "", solatTasbih: false
  }
}

export function mingguKosong(n) {
  return { id: crypto.randomUUID(), label: `Minggu ${n}`, slots: [slotKosong()] }
}

export function agihKosong() {
  return { id: crypto.randomUUID(), jumlah: 0 }
}

export function dataKosong(yyyymm) {
  const jumlahHari = yyyymm ? new Date(+yyyymm.split("-")[0], +yyyymm.split("-")[1], 0).getDate() : 28
  const jumlahMinggu = jumlahHari > 28 ? 5 : 4
  return {
    masjid: "Masjid Parit Setongkat",
    bakiLalu: { subuhSet: 0, selainSubuhSet: 0, catatan: "" },
    agihan: [],
    minggu: Array.from({ length: jumlahMinggu }, (_, i) => mingguKosong(i + 1))
  }
}

export function labelDariBulan(yyyymm) {
  if (!yyyymm) return ""
  return new Date(yyyymm + "-02").toLocaleDateString("ms-MY", { month: "long", year: "numeric" })
}
