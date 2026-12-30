// Laporan kewangan sebulan (A4 menegak): muka 1 = jumlah besar, terimaan dan bayaran mingguan; muka seterusnya = senarai kuliah.
// Dikongsi aplikasi pentadbir dan pautan bendahari. Bulan agihan lama ditukar kepada bentuk lejar dahulu (`sebagaiLejar`).
import { saguhatiPengerusi } from "../programBesar.js"
import { teksSah } from "../serahan.js"
import { KADAR_HELWA, helwaBerlangsung, ringkasHelwa } from "../helwa.js"
import { pecahBaki } from "../agihan.js"
import { adaLejar, kiraLejar } from "../lejar.js"
import { getNamaProgram } from "../program.js"
import { belumAda, namaSebenar, pengisianRekod } from "../slot.js"
import { formatTarikh, tarikhKeISO } from "../tarikh.js"
import { GARIS, KANAN, KELABU, TEPI, TINGGI, TINTA, bukaPdf } from "./kertasPdf.js"
import { ronaPoster } from "./ronaPoster.js"

const ATAS = 12, BAWAH = TINGGI - 15, BIRU = "#0b4a6f", JINGGA = "#8a4b00"
const HARI = { Isnin: "Isn", Selasa: "Sel", Rabu: "Rab", Khamis: "Kha", Jumaat: "Jum", Sabtu: "Sab", Ahad: "Ahd" }
const rm = n => `RM ${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`
const hariBulan = iso => Number(iso.slice(8))

/** Bulan agihan lama dalam bentuk lejar, untuk laporan sahaja. Jumlahnya sama: baki lalu + agihan − bayaran.
 *  Tarikh agihan diterima tidak pernah direkod, jadi semuanya dikira pada awal bulan dan kuliah permulaannya dipaparkan sebagai ganti. */
export function sebagaiLejar(data, slotPermulaan = []) {
  if (adaLejar(data)) return data
  return {
    ...data, lejar: { bukaan: pecahBaki(data.bakiLalu).total },
    terimaan: (data.agihan || []).map((a, i) => {
      const s = slotPermulaan[i]
      return { id: a.id || `agihan-${i}`, tarikh: "", jumlah: a.jumlah, label: `Agihan ${i + 1}`, nota: s ? `Bermula ${[s.hari, formatTarikh(s.tarikh), s.waktu].filter(Boolean).join(", ")}` : "" }
    }),
  }
}

/** Kandungan laporan (tanpa lukisan). Semua jumlah datang daripada kiraLejar, sama seperti tab Bendahari. */
export function susunLaporan(data, bulan) {
  const lejar = kiraLejar(data, bulan)
  const kos = s => lejar.perSlot[s.id]?.kos || 0
  const iso = s => tarikhKeISO(s.tarikh, bulan)
  const minggu = (data.minggu || []).map((m, i) => {
    const slots = (m.slots || []).filter(s => !s.muslimat && !s.ditangguhJadual)
    const lapor = slots.filter(s => s.status || kos(s) > 0).sort((a, b) => (iso(a) || "9").localeCompare(iso(b) || "9"))
    const belum = slots.filter(s => !lapor.includes(s))
    return { ke: i + 1, julat: julat([...lapor, ...belum].map(iso)), lapor, belum, jumlah: lapor.reduce((a, s) => a + kos(s), 0), tangguh: lapor.filter(s => s.status === "Tangguh").length }
  }).filter(m => m.lapor.length || m.belum.length)
  const terimaan = [...(data.terimaan || [])].sort((a, b) => (a.tarikh || "").localeCompare(b.tarikh || ""))
  return { lejar, minggu, terimaan, belum: minggu.flatMap(m => m.belum), iso, julat }
}

/** ["2026-12-01", "2026-12-07"] → "1–7 Dis" */
function julat(senarai) {
  const s = senarai.filter(Boolean).sort()
  if (!s.length) return ""
  const [a, z] = [s[0], s.at(-1)]
  return a === z ? formatTarikh(a) : a.slice(0, 7) === z.slice(0, 7) ? `${hariBulan(a)}–${formatTarikh(z)}` : `${formatTarikh(a)} – ${formatTarikh(z)}`
}

/** Jana dokumen jsPDF. `bulan` = "YYYY-MM", `label` = "Disember 2026". */
export async function janaPdfLejar({ data: asal, bulan, label, slotPermulaan }) {
  const data = sebagaiLejar(asal, slotPermulaan), lama = data !== asal
  const { doc, tulis, pecah, lebarTeks, petak, garis, kepala, kaki } = await bukaPdf()
  const { lejar, minggu, terimaan, belum, iso } = susunLaporan(data, bulan)

  let y = ATAS
  const mukaBaru = () => { doc.addPage(); y = ATAS }

  /** Kotak berbaris { kiri, sub, kanan, tebal }; bersambung ke muka baharu jika panjang. */
  function kotak(tajuk, baris, { warna = GARIS, warnaTajuk = TINTA, nota } = {}) {
    const susun = baris.map(b => {
      const lebar = KANAN - TEPI - 14 - lebarTeks(b.kanan, 700, 11.5)
      const kiri = pecah(b.kiri, b.tebal ? 700 : 500, 11.5, lebar), sub = b.sub ? pecah(b.sub, 500, 9.5, lebar) : []
      return { ...b, kiri, sub, t: kiri.length * 5 + sub.length * 4.2 + 4.4 }
    })
    const kepalaT = 7 + (nota ? 5 : 0)
    const tinggi = kepalaT + susun.reduce((a, b) => a + b.t, 0)
    if (y + tinggi > BAWAH && (tinggi <= BAWAH - ATAS || y + kepalaT + 30 > BAWAH)) mukaBaru()   // dipecahkan hanya jika tidak muat satu muka penuh
    tulis(tajuk, TEPI, y + 4.5, 800, 14, warnaTajuk)
    if (nota) tulis(nota, TEPI, y + 10, 500, 9.5, KELABU)
    y += kepalaT
    for (let i = 0; i < susun.length;) {
      const mula = y, dari = i
      let yb = y
      while (i < susun.length && (i === dari || yb + susun[i].t <= BAWAH)) yb += susun[i++].t
      petak(TEPI, mula, KANAN - TEPI, yb - mula, 4, null, warna)
      susun.slice(dari, i).forEach((b, k) => {
        if (k) garis(TEPI + 5, KANAN - 5, y)
        b.kiri.forEach((t, n) => tulis(t, TEPI + 5, y + 5.9 + n * 5, b.tebal ? 700 : 500, 11.5))
        b.sub.forEach((t, n) => tulis(t, TEPI + 5, y + 5.4 + b.kiri.length * 5 + n * 4.2, 500, 9.5, KELABU))
        tulis(b.kanan, KANAN - 5, y + b.t / 2 + 1.5, 700, 11.5, TINTA, "right")
        y += b.t
      })
      if (i < susun.length) mukaBaru()
    }
    y += 6
  }

  // ── Muka pertama ──
  kepala({ masjid: data.masjid, tajuk: "Laporan kewangan", label })
  y = 57

  const hutang = lejar.bersih < 0
  const [latar, tepiKad, gelap] = hutang ? ["#fff1c9", "#e6cf8c", "#7a4300"] : ["#e3f6ea", "#a9d9bb", "#0d5a2f"]
  const kira = [
    [lejar.bukaan < 0 ? "Tuntutan dari bulan lalu" : "Baki dari bulan lalu", `${lejar.bukaan < 0 ? "− " : ""}${rm(lejar.bukaan)}`],
    ["Diterima daripada bendahari", `+ ${rm(lejar.totalTerima)}`],
    ["Saguhati dan sarapan", `− ${rm(lejar.totalDibayar)}`],
    [hutang ? "Tuntutan sekarang" : "Duit di tangan sekarang", rm(lejar.bersih)],
  ]
  petak(TEPI, y, KANAN - TEPI, 38, 5, latar, tepiKad, 0.4)
  tulis(hutang ? "Tuntutan kepada bendahari" : "Duit di tangan", TEPI + 6, y + 11.5, 700, 12)
  let saiz = 31
  while (saiz > 16 && lebarTeks(rm(lejar.bersih), 800, saiz) > 58) saiz--
  tulis(rm(lejar.bersih), TEPI + 6, y + 23.5, 800, saiz, gelap)
  tulis(hutang ? "Didahulukan dengan wang sendiri" : lejar.bersih > 0 ? "Belum digunakan" : "Tiada baki, tiada tuntutan", TEPI + 6, y + 30.5, 500, 10)
  doc.setDrawColor(tepiKad); doc.setLineWidth(0.3); doc.line(TEPI + 71, y + 6, TEPI + 71, y + 32)
  kira.forEach(([kiri, kanan], i) => {
    const akhir = i === 3, yb = y + 10 + i * 6.6 + (akhir ? 1.6 : 0)
    if (akhir) garis(TEPI + 77, KANAN - 6, yb - 5.8, gelap, 0.4)
    tulis(kiri, TEPI + 77, yb, akhir ? 800 : 500, 11); tulis(kanan, KANAN - 6, yb, akhir ? 800 : 700, 11, TINTA, "right")
  })
  y += 45

  kotak("Diterima daripada bendahari", terimaan.length ? [
    ...terimaan.map(t => {
      const ganti = lejar.perTerima[t.id]?.ganti
      return { kiri: t.label || formatTarikh(t.tarikh) || "Tiada tarikh", sub: [ganti > 0 && `${rm(ganti)} daripadanya mengganti wang sendiri`, teksSah(t), t.nota].filter(Boolean).join(". "), kanan: rm(t.jumlah || 0) }
    }),
    { kiri: "Jumlah diterima", kanan: rm(lejar.totalTerima), tebal: true },
  ] : [{ kiri: "Belum ada terimaan bulan ini", kanan: "–" }])
  kotak("Saguhati dan sarapan", [
    ...minggu.map(m => ({
      kiri: `Minggu ${m.ke}${m.julat ? ` (${m.julat})` : ""}`,
      sub: [m.lapor.length && `${m.lapor.length} kuliah dilaporkan`, m.tangguh && `${m.tangguh} ditangguhkan`, m.belum.length && `${m.belum.length} belum dilaporkan`].filter(Boolean).join(", "),
      kanan: m.lapor.length ? rm(m.jumlah) : "–",
    })),
    { kiri: "Jumlah dibayar", kanan: rm(lejar.totalDibayar), tebal: true },
  ])

  // ── Senarai kuliah ──
  const X = { waktu: 29, nama: 50, ket: 166, rm: KANAN - 2 }, lebarWaktu = 19
  function ukur(s) {
    const p = lejar.perSlot[s.id], pengganti = s.status === "Ganti" && s.ganti
    const ket = s.status === "Tangguh" ? [["Tangguh", true], ["tidak dibayar"]]
      : saguhatiPengerusi(s) ? [["Saguhati terus"], ["oleh Pengerusi"], p && [`sarapan ${s.sarapan}`]].filter(Boolean)
      : !p ? [[(s.kadar || 0) + (s.sarapan || 0) > 0 ? "Tidak dibayar" : "Tiada saguhati"]]
        : [s.sarapan > 0 && [`${s.kadar || 0} + sarapan ${s.sarapan}`], p.dahulu > 0 && [p.dahulu < p.kos ? `${rm(p.dahulu)} wang sendiri` : "wang sendiri", true]].filter(Boolean)
    const lebar = X.ket - X.nama - 2 - Math.max(0, ...ket.map(([t, b]) => lebarTeks(t, b ? 700 : 500, 9.5)))
    const nama = pecah(namaSebenar(s) || getNamaProgram(s), 700, 11.5, lebar)
    const sub = pecah(pengganti ? `Ganti ${s.penceramah || "–"}` : s.pengisian || getNamaProgram(s), 500, 9.2, lebar)
    if (lama) for (const [k, teks] of [["anjakanKe", "Saguhati dianjak ke"], ["anjakanDari", "Saguhati dianjak dari"]]) if (s[k]) sub.push(...pecah(`${teks} ${s[k]}`, 500, 9.2, lebar))
    return { s, p, ket, nama, sub, t: Math.max(10.4, nama.length * 4.7 + sub.length * 4 + 2.2) }
  }
  function lukisKuliah({ s, p, ket, nama, sub, t }, bergaris) {
    if (bergaris) garis(TEPI, KANAN, y)
    const tengah = y + t / 2, tarikh = iso(s), h = HARI[s.hari] || ""
    if (tarikh) tulis(String(hariBulan(tarikh)), TEPI + 2, tengah + 1.5, 800, 11.5)
    tulis(h, TEPI + (tarikh ? 3 + lebarTeks(String(hariBulan(tarikh)), 800, 11.5) : 2), tengah + 1.5, 700, 9.5, KELABU)
    petak(X.waktu, tengah - 2.9, lebarWaktu, 5.8, 2, ronaPoster(s).utama)
    tulis(s.waktu || "–", X.waktu + lebarWaktu / 2, tengah + 1.2, 700, 9.5, "#ffffff", "center")
    let yb = tengah - (nama.length * 4.7 + sub.length * 4) / 2 + 3.7
    for (const n of nama) { tulis(n, X.nama, yb, 700, 11.5); yb += 4.7 }
    yb -= 0.5
    for (const n of sub) { tulis(n, X.nama, yb, 500, 9.2, KELABU); yb += 4 }
    ket.forEach(([teks, kuat], i) => tulis(teks, X.ket, tengah + 1.2 + (i - (ket.length - 1) / 2) * 4.2, kuat ? 700 : 500, 9.5, kuat ? JINGGA : KELABU, "right"))
    tulis(p ? rm(p.kos) : "–", X.rm, tengah + 1.6, 800, 12, TINTA, "right")
    y += t
  }
  const lukisTerima = t => {
    if (y + 9.5 > BAWAH) mukaBaru()
    petak(TEPI, y + 1, KANAN - TEPI, 7.5, 2.5, "#dcf5e5")
    tulis(`${formatTarikh(t.tarikh) || "Tiada tarikh"}: Terima daripada bendahari`, TEPI + 4, y + 6.1, 700, 11, "#0d5a2f")
    tulis(`+ ${rm(t.jumlah || 0)}`, KANAN - 4, y + 6.1, 700, 11, "#0d5a2f", "right")
    y += 9.5
  }
  const dilapor = minggu.filter(m => m.lapor.length)
  if (dilapor.length && doc.getNumberOfPages() === 1) mukaBaru()
  let ti = lama ? terimaan.length : 0   // agihan lama tiada tarikh: tidak diselitkan antara kuliah
  for (const m of dilapor) {
    if (y > ATAS) y += 4
    if (y + 9.5 + 9.5 + 22 > BAWAH) mukaBaru()   // jangan tinggalkan tajuk minggu sendirian di hujung muka
    petak(TEPI, y, KANAN - TEPI, 9, 3, BIRU)
    tulis(`Minggu ${m.ke}${m.julat ? `, ${m.julat}` : ""}`, TEPI + 4, y + 6.1, 800, 12.5, "#ffffff")
    tulis(rm(m.jumlah), KANAN - 4, y + 6, 800, 11, "#ffffff", "right")
    y += 9.6
    let bergaris = false
    for (const s of m.lapor) {
      while (ti < terimaan.length && (terimaan[ti].tarikh || "0") <= iso(s)) { lukisTerima(terimaan[ti++]); bergaris = false }
      const u = ukur(s)
      if (y + u.t > BAWAH) { mukaBaru(); bergaris = false }
      lukisKuliah(u, bergaris); bergaris = true
    }
  }
  if (dilapor.length) while (ti < terimaan.length) lukisTerima(terimaan[ti++])

  if (belum.length) {
    const j = julat(belum.map(iso))
    const teks = pecah(`Belum dilaporkan: ${belum.length} kuliah${j ? ` (${j})` : ""}. Bayaran dikira selepas kuliah dilaporkan.`, 700, 10, KANAN - TEPI - 10)
    const t = teks.length * 4.8 + 4.4
    if (y + 3 + t > BAWAH) mukaBaru(); else y += 3
    petak(TEPI, y, KANAN - TEPI, t, 3.5, "#f4f7fb", GARIS)
    teks.forEach((b, i) => tulis(b, TEPI + 5, y + 5.8 + i * 4.8, 700, 10))
    y += t + 3
  }

  const helwa = ringkasHelwa(data)
  if (helwa.senarai.length) {
    y += belum.length ? 2 : 6
    kotak("Kuliah Muslimat", [
      ...helwa.senarai.map(({ slot: s }) => ({
        kiri: namaSebenar(s) || belumAda(s), sub: [formatTarikh(s.tarikh), s.waktu, pengisianRekod(s)].filter(Boolean).join(", "),
        kanan: helwaBerlangsung(s) ? rm(KADAR_HELWA) : s.status || "Belum dilaporkan",
      })),
      ...(helwa.senarai.length > 1 ? [{ kiri: "Jumlah daripada HELWA", kanan: rm(helwa.total), tebal: true }] : []),
    ], { warna: "#7c3a9c", warnaTajuk: "#6b2b8c", nota: "Saguhati diuruskan oleh HELWA. Tidak dikira dalam laporan ini." })
  }

  // ── Kaki setiap muka ──
  kaki(`Laporan kewangan ${label || ""}`.trim(), data.masjid)
  return doc
}
