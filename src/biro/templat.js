import { tarikhKeISO } from "./tarikh.js"
import { DEFAULT_PROGRAM, DOW_HARI, HARI_DOW_MAP, NAMA_BULAN_SINGKAT, WAKTU_SORT, TEMPLATE_JADUAL, PROGRAM_BUKAN_HELWA, PROGRAM_TIADA_SAGUHATI } from "./konstanta.js"
import { mingguKosong } from "./kosong.js"

/** Susun slot tetap ikut hari (Ahad→Sabtu) kemudian waktu (Subuh→Isyak); slot tak dikenali ke hujung. */
/** Solat Tasbih khas untuk Kuliah Duha sahaja (bukan program lain yang kebetulan pada waktu Duha). */
export const bolehTasbih = (waktu, jenisProgram) => waktu === "Duha" && (jenisProgram || DEFAULT_PROGRAM.Duha) === "Kuliah Duha"

/** Sarapan hanya untuk kuliah Subuh — waktu lain & program khas (cth. Program Semarak Subuh) tiada peruntukan sarapan. */
export const bolehSarapan = (waktu, jenisProgram) => waktu === "Subuh" && (!jenisProgram || jenisProgram === "Kuliah Subuh")

export function susunTemplat(arr) {
  const h = g => { const i = DOW_HARI.indexOf(g.hari); return i < 0 ? 99 : i }
  const w = g => WAKTU_SORT[g.waktu] ?? 99
  return [...arr].sort((a, b) => h(a) - h(b) || w(a) - w(b))
}

/** Buang tanda HELWA (dipakai semasa muat/jana data bagi program yang bukan kuliah muslimat). */
export const tanpaHelwa = () => ({ muslimat: false })

/** Medan yang ditetapkan bila program dipilih: bukan-HELWA buang tanda HELWA; Majlis Yasin dan Tahlil lalai tiada saguhati/sarapan. */
export const ubahanProgram = jenis => ({
  ...(PROGRAM_BUKAN_HELWA.includes(jenis) ? tanpaHelwa() : {}),
  ...(PROGRAM_TIADA_SAGUHATI.includes(jenis) ? { kadar: 0, sarapan: 0 } : {}),
  ...(jenis && jenis !== "Kuliah Duha" ? { solatTasbih: false } : {})
})

export function migrasiTemplat(data) {
  let result = data.map(grup => ({
    ...grup,
    minggu: grup.minggu.map(m => ({
      ...m,
      jenisProgram: m.jenisProgram || DEFAULT_PROGRAM[grup.waktu] || "",
      ...(!bolehTasbih(grup.waktu, m.jenisProgram) && m.solatTasbih ? { solatTasbih: false } : {}),
      ...(PROGRAM_BUKAN_HELWA.includes(m.jenisProgram) ? tanpaHelwa() : {})
    }))
  }))
  // Templat tersimpan ialah sumber kebenaran: slot lalai yang telah dipadam TIDAK ditambah semula.
  result = susunTemplat(result)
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
 * rasmi, status/tangguh/ganti dan kewangan (agihan/baki) TIDAK disalin.
 */
export function janaJadualDariBulanLepas(yyyymm, dataLepas, bulanLepas) {
  const kumpulan = []
  for (const m of dataLepas?.minggu || []) for (const s of m.slots || []) {
    if (s.programRasmi || (s.jenisProgram || "").startsWith("Program ")) continue
    const iso = tarikhKeISO(s.tarikh, bulanLepas)
    if (!iso) continue
    const d = new Date(iso + "T00:00:00")
    kumpulan.push({
      hari: DOW_HARI[d.getDay()], waktu: s.waktu,
      minggu: [{
        ke: Math.ceil(d.getDate() / 7), penceramah: s.penceramah || "", idPenceramah: s.idPenceramah || "", jenisProgram: s.jenisProgram || "",
        pengisian: s.pengisian || "", kadar: s.kadar ?? 0, sarapan: bolehSarapan(s.waktu, s.jenisProgram) ? (s.sarapan ?? 0) : 0,
        muslimat: !!s.muslimat, solatTasbih: bolehTasbih(s.waktu, s.jenisProgram) && !!s.solatTasbih, masaKustom: s.masaKustom || "",
        ...(PROGRAM_BUKAN_HELWA.includes(s.jenisProgram) ? tanpaHelwa() : {})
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
        sarapan: bolehSarapan(tmpl.waktu, m.jenisProgram) ? (Number(m.sarapan) || 0) : 0,
        muslimat: !!m.muslimat, solatTasbih: bolehTasbih(tmpl.waktu, m.jenisProgram) && !!m.solatTasbih, masaKustom: m.masaKustom || "",
        status: "", ganti: "", sebenar: false, dariGanjak: false, ditangguhJadual: false, programRasmi: false, notaProgram: "", anjakanKe: "", anjakanDari: "",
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
    minggu: minggu.length > 0 ? minggu : [mingguKosong(1)],
    // Masa hanya daripada templat (slot.masaKustom); kosong = tiada masa. Tiada masa lalai ikut waktu/program.
    masaTemplat: true
  }
}

/** Kadar baki lalu bulan lepas diwarisi bulan baharu (jika ditetapkan). */
export function warisanKewangan(dataLepas) {
  if (!dataLepas) return null
  const bl = dataLepas.bakiLalu || {}
  return { kadarSubuh: Number(bl.kadarSubuh) > 0 ? Number(bl.kadarSubuh) : null, kadarSelain: Number(bl.kadarSelain) > 0 ? Number(bl.kadarSelain) : null }
}

export function terapkanWarisan(dataBaru, w) {
  if (!w || !dataBaru) return dataBaru
  const bakiLalu = { ...(dataBaru.bakiLalu || { subuhSet: 0, selainSubuhSet: 0, catatan: "" }) }
  if (w.kadarSubuh) bakiLalu.kadarSubuh = w.kadarSubuh
  if (w.kadarSelain) bakiLalu.kadarSelain = w.kadarSelain
  return { ...dataBaru, bakiLalu }
}

/**
 * Agihan bendahari diberi perminggu mengikut jadual: satu entri setiap minggu = jumlah saguhati + sarapan
 * slot minggu itu. Slot HELWA (muslimat) & yang ditangguhkan dari jadual tidak dikira.
 */
export function janaAgihanDariJadual(data) {
  return (data?.minggu || [])
    .map(m => (m.slots || []).filter(s => !s.muslimat && !s.ditangguhJadual).reduce((a, s) => a + (Number(s.kadar) || 0) + (Number(s.sarapan) || 0), 0))
    .filter(j => j > 0)
    .map(jumlah => ({ id: crypto.randomUUID(), jumlah }))
}

/** Isi agihan bulan baharu secara automatik daripada jadualnya (tiada kesan jika tiada slot berbayar). */
export function terapkanAgihanAuto(data) {
  const agihan = janaAgihanDariJadual(data)
  return agihan.length ? { ...data, agihan } : data
}
