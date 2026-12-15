import { tarikhKeISO } from "./tarikh.js"
import { DEFAULT_PROGRAM, DOW_HARI, HARI_DOW_MAP, NAMA_BULAN_SINGKAT, WAKTU_SORT, TEMPLATE_JADUAL } from "./konstanta.js"
import { mingguKosong } from "./kosong.js"

export function migrasiTemplat(data) {
  let result = data.map(grup => ({
    ...grup,
    minggu: grup.minggu.map(m => ({
      ...m,
      jenisProgram: m.jenisProgram || DEFAULT_PROGRAM[grup.waktu] || ""
    }))
  }))
  for (const tmpl of TEMPLATE_JADUAL) {
    if (!result.some(g => g.hari === tmpl.hari && g.waktu === tmpl.waktu)) {
      result.push({ ...tmpl, minggu: tmpl.minggu.map(m => ({ ...m, jenisProgram: m.jenisProgram || DEFAULT_PROGRAM[tmpl.waktu] || "" })) })
    }
  }
  const order = TEMPLATE_JADUAL.map(t => `${t.hari}|${t.waktu}`)
  result.sort((a, b) => {
    const ai = order.indexOf(`${a.hari}|${a.waktu}`)
    const bi = order.indexOf(`${b.hari}|${b.waktu}`)
    return (ai < 0 ? Infinity : ai) - (bi < 0 ? Infinity : bi)
  })
  return result
}

export function cariTarikhMingguKe(tahun, bulan, hariDOW, mingguKe) {
  const jumlahHari = new Date(tahun, bulan, 0).getDate()
  let kira = 0
  for (let h = 1; h <= jumlahHari; h++) {
    if (new Date(tahun, bulan - 1, h).getDay() === hariDOW) {
      kira++
      if (kira === mingguKe) return h
    }
  }
  return null
}

export function janaJadualDariTemplate(yyyymm, sumberTemplat) {
  // sumberTemplat = templat dikongsi (Supabase) yang dihantar pemanggil; jika tiada, guna lalai dalam kod
  return binaDariTemplat(yyyymm, migrasiTemplat(Array.isArray(sumberTemplat) && sumberTemplat.length
    ? sumberTemplat
    : TEMPLATE_JADUAL.map(g => ({ ...g, minggu: g.minggu.map(m => ({ ...m })) }))))
}

/**
 * Salin susunan bulan lepas ke bulan baharu: setiap slot dipadankan ke hari yang sama dalam minggu
 * ke-n bulan baharu (cth. Rabu minggu ke-2 → Rabu ke-2). Hanya slot kuliah biasa disalin; program
 * rasmi, slot kewangan sahaja, status/tangguh/ganti dan kewangan (agihan/baki) TIDAK disalin.
 */
export function janaJadualDariBulanLepas(yyyymm, dataLepas, bulanLepas) {
  const kumpulan = []
  for (const m of dataLepas?.minggu || []) for (const s of m.slots || []) {
    if (s.kewanganSahaja || s.programRasmi || (s.jenisProgram || "").startsWith("Program ")) continue
    const iso = tarikhKeISO(s.tarikh, bulanLepas)
    if (!iso) continue
    const d = new Date(iso + "T00:00:00")
    kumpulan.push({
      hari: DOW_HARI[d.getDay()], waktu: s.waktu,
      minggu: [{
        ke: Math.ceil(d.getDate() / 7), penceramah: s.penceramah || "", idPenceramah: s.idPenceramah || "", jenisProgram: s.jenisProgram || "",
        pengisian: s.pengisian || "", kadar: s.kadar ?? 0, sarapan: s.sarapan ?? 0,
        muslimat: !!s.muslimat, solatTasbih: !!s.solatTasbih, masaKustom: s.masaKustom || ""
      }]
    })
  }
  return binaDariTemplat(yyyymm, kumpulan)
}

function binaDariTemplat(yyyymm, tmplSource) {
  const [tahun, bulan] = yyyymm.split("-").map(Number)
  const label = NAMA_BULAN_SINGKAT[bulan]
  const LABEL_MINGGU = [
    "Minggu 1 (1-7)", "Minggu 2 (8-14)", "Minggu 3 (15-21)",
    "Minggu 4 (22-28)", "Minggu 5 (29+)"
  ]
  const kumpulan = [[], [], [], [], []]

  for (const tmpl of tmplSource) {
    const dow = HARI_DOW_MAP[tmpl.hari]
    for (const m of tmpl.minggu) {
      const hariNum = cariTarikhMingguKe(tahun, bulan, dow, m.ke)
      if (!hariNum) continue
      const idx = hariNum <= 7 ? 0 : hariNum <= 14 ? 1 : hariNum <= 21 ? 2 : hariNum <= 28 ? 3 : 4
      kumpulan[idx].push({
        id: crypto.randomUUID(),
        tarikh: `${hariNum} ${label}`,
        hari: tmpl.hari,
        waktu: tmpl.waktu,
        pengisian: m.pengisian,
        jenisProgram: m.jenisProgram || "",
        penceramah: m.penceramah, idPenceramah: m.idPenceramah || "",
        kadar: m.kadar,
        sarapan: m.sarapan,
        muslimat: !!m.muslimat, solatTasbih: !!m.solatTasbih, masaKustom: m.masaKustom || "",
        status: "", ganti: "", sebenar: false, dariGanjak: false, ditangguhJadual: false, programRasmi: false, notaProgram: "", kewanganSahaja: false, anjakanKe: "", anjakanDari: "",
        _h: hariNum
      })
    }
  }

  for (const k of kumpulan) {
    k.sort((a, b) => a._h - b._h || (WAKTU_SORT[a.waktu] ?? 9) - (WAKTU_SORT[b.waktu] ?? 9))
    k.forEach(s => delete s._h)
  }

  const minggu = kumpulan
    .map((slots, i) => ({ id: crypto.randomUUID(), label: LABEL_MINGGU[i], agihan: 0, slots }))
    .filter(m => m.slots.length > 0)

  return {
    masjid: "Masjid Parit Setongkat",
    bakiLalu: { subuhSet: 0, selainSubuhSet: 0, catatan: "" },
    agihan: [],
    minggu: minggu.length > 0 ? minggu : [mingguKosong(1)]
  }
}
