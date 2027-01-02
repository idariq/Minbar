import { useState } from "react"
import { ArrowDownLeft, ArrowUpRight, CheckCheck, Eye, FileText, Link2, Plus, Wallet } from "lucide-react"
import { Kumpulan, PetakIkon } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import DuaButang from "../../components/ui/DuaButang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import BarisBulan from "../../components/BarisBulan.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import KadRingkasan from "../../components/kewangan/KadRingkasan.jsx"
import BarisKuliah from "./BarisKuliah.jsx"
import HelaianAgihan from "./HelaianAgihan.jsx"
import HelaianKuliah from "./HelaianKuliah.jsx"
import { HelaianBukaan, HelaianTerima } from "./HelaianTerima.jsx"
import { KADAR_HELWA, ringkasHelwa } from "../helwa.js"
import { WAKTU_SORT } from "../konstanta.js"
import { ramalLejar } from "../lejar.js"
import { belumLepas, ringkasWang } from "../ringkasan.js"
import { hariTarikh } from "../serahan.js"
import { butiranSlot, labelKelas, perluBatal, sebutSlot } from "../slot.js"
import { formatTarikh, hariDari, tarikhKeISO } from "../tarikh.js"
import { sekarangMalaysia } from "../waktuSolat.js"

const AWAL = 12 // bilangan rekod keluar masuk yang dipapar pada mulanya

/** Ayat ramalan di bawah jumlah: cukup hingga kuliah atau program yang mana, dan (`butir`) yang seterusnya dengan kekurangannya. */
function ayatRamalan(data, bulan, hariIni, lejar, penceramahList) {
  const r = ramalLejar(data, bulan, hariIni), berhutang = lejar.tuntutanAkhir > 0
  const sebut = s => sebutSlot(s, hariTarikh(tarikhKeISO(s.tarikh, bulan)), penceramahList)
  const cukup = r.cukupSehingga && `ukup hingga ${sebut(r.cukupSehingga)}.`
  const seterusnya = r.seterusnya && `Seterusnya ${sebut(r.seterusnya.slot)}, perlu RM ${r.seterusnya.kurang} lagi.`
  if (hariIni.startsWith(bulan) && r.ada && r.perluSehinggaAhad > 0) return { teks: `Perlu RM ${r.perluSehinggaAhad} lagi hingga ${hariTarikh(r.ahad)}${berhutang ? " (termasuk tuntutan)" : ""}.`, amaran: true, butir: berhutang ? "" : cukup ? `Duit sekarang c${cukup}` : seterusnya }
  if (!r.ada || berhutang) return null
  if (r.semua) return { teks: "Cukup untuk semua kuliah yang belum dilaporkan." }
  return cukup ? { teks: `C${cukup}`, butir: seterusnya } : { teks: "Tidak cukup untuk kuliah seterusnya.", amaran: true, butir: seterusnya }
}

/** Tab Bendahari satu bulan: duit di tangan / tuntutan, terima wang, laporan, dan semua keluar masuk. */
export default function WangView(p) {
  const { C } = useTheme()
  const { baki, bakiLaluTotal, bendahariToken, bukaSenarai, bulanAktif, bulanSebelah, data, helai, janaLaporanPDF, kemas, laporanLoading, lejar, onPautan, penceramahList, sahkan, setHelai, setPratontonBendahari, slotPermulaan, statusSimpan, teksSimpan, totalAgihan, totalDibayar, totalGanjak, tukarBulan } = p
  const [semuaRekod, setSemuaRekod] = useState(false)
  const [helwaBuka, setHelwaBuka] = useState(false)

  const bulan = bulanAktif.bulan
  const kini = sekarangMalaysia()
  const hariIni = kini.iso
  const utama = ringkasWang(data, bulan)
  const kurang = utama.jenis === "tuntutan" || utama.jumlah < 0
  const ramalan = lejar ? ayatRamalan(data, bulan, hariIni, lejar, penceramahList) : null

  const susun = (a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9)
  const kuliah = data.minggu.flatMap(m => m.slots).filter(s => !s.ditangguhJadual).map(slot => ({ slot, iso: tarikhKeISO(slot.tarikh, bulan) })).sort(susun)
  const biro = kuliah.filter(x => !x.slot.muslimat)
  const dilapor = biro.filter(x => x.slot.status).length
  const perluLapor = kuliah.filter(x => !x.slot.status && x.iso && !belumLepas(x, kini))
  const bolehHadir = perluLapor.filter(x => !x.slot.muslimat && !perluBatal(x.slot, data, bulan)).map(x => x.slot.id)
  const helwa = ringkasHelwa(data)

  // Keluar masuk, terbaharu dahulu. Bulan lejar ada baki berjalan; bulan lama hanya senarai bayaran.
  const kos = s => (Number(s.kadar) || 0) + (Number(s.sarapan) || 0)
  const rekod = (lejar
    ? lejar.acara.map(a => a.jenis === "terima" ? { terima: a.t, iso: a.t.tarikh, h: lejar.perTerima[a.t.id] } : { slot: a.slot, iso: tarikhKeISO(a.slot.tarikh, bulan), h: lejar.perSlot[a.slot.id] })
    : biro.filter(x => x.slot.sebenar && kos(x.slot) > 0)).slice().reverse()

  async function semuaHadir() {
    if (!(await sahkan({ tajuk: "Tandakan semua hadir?", mesej: `${bolehHadir.length} kuliah yang sudah berlalu akan ditanda Hadir dan saguhatinya dikira sudah diberikan.`, labelYa: "Tandakan Hadir" }))) return
    kemas(d => d.minggu.forEach(m => m.slots.forEach(s => { if (bolehHadir.includes(s.id)) { s.status = "Hadir"; s.sebenar = true } })))
  }

  const h2 = { fontSize: 19, fontWeight: "800", color: C.txt, lineHeight: 1.35 }
  const butang = { minHeight: 52, borderRadius: 16, fontSize: 16, padding: "8px 10px" }
  const pautan = { minHeight: 46, border: "none", background: "none", padding: 0, color: C.navyTxt, fontSize: 15, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }
  const bukaSlot = id => setHelai({ jenis: "slot", slotId: id })
  const barisKuliah = x => <BarisKuliah key={x.slot.id} slot={x.slot} iso={x.iso} {...butiranSlot(x.slot, penceramahList)} atas={[x.iso ? `${hariDari(x.iso)}, ${formatTarikh(x.iso)}` : "Tiada tarikh", labelKelas(x.slot)].filter(Boolean).join(", ")} onClick={() => bukaSlot(x.slot.id)} />
  const baris = (kunci, tajuk, sub, jumlah, masuk, kanan, klik) => (
    <button key={kunci} type="button" onClick={klik} style={{ width: "100%", minHeight: 66, padding: "11px 0", display: "flex", alignItems: "center", gap: 12, border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
      <PetakIkon ikon={masuk ? ArrowDownLeft : ArrowUpRight} rona={masuk ? "hijau" : null} saiz={34} />
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3 }}>{tajuk}</span>
        {sub && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</span>}
      </span>
      <span style={{ textAlign: "right", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
        <span style={{ display: "block", fontSize: 16, fontWeight: "800", color: masuk ? C.greenTxt : C.txt }}>{jumlah}</span>
        {kanan && <span style={{ display: "block", fontSize: 14, color: C.txtMuted, marginTop: 2 }}>{kanan}</span>}
      </span>
    </button>
  )
  const bakiSelepas = h => (h.tuntutanSelepas > 0 ? `tuntutan ${h.tuntutanSelepas}` : `baki ${h.bakiSelepas}`)
  const barisRekod = r => {
    if (r.terima) return baris(r.terima.id, "Daripada bendahari", [formatTarikh(r.iso), r.h.ganti > 0 && `RM ${r.h.ganti} ganti wang sendiri`, r.terima.disahkan && "disahkan bendahari", r.terima.nota].filter(Boolean).join(", "), `+${r.terima.jumlah}`, true, bakiSelepas(r.h), () => setHelai({ jenis: "terima", terimaId: r.terima.id }))
    const sub = [formatTarikh(r.iso) || "Tiada tarikh", r.slot.waktu, r.slot.sarapan > 0 && `termasuk RM ${r.slot.sarapan} sarapan`, r.h?.dahulu > 0 && `RM ${r.h.dahulu} wang sendiri`].filter(Boolean).join(", ")
    return baris(r.slot.id, butiranSlot(r.slot, penceramahList).tajuk, sub, `−${kos(r.slot)}`, false, r.h && bakiSelepas(r.h), () => bukaSlot(r.slot.id))
  }
  const kira = lejar
    ? [[lejar.bukaan < 0 ? "Tuntutan dari bulan lalu" : "Baki dari bulan lalu", lejar.bukaan], ["Diterima daripada bendahari", lejar.totalTerima], ["Saguhati dan sarapan", -lejar.totalDibayar], [lejar.bersih < 0 ? "Tuntutan sekarang" : "Duit di tangan sekarang", lejar.bersih, true]]
    : [["Baki dari bulan lalu", bakiLaluTotal], ["Agihan bendahari", totalAgihan], ["Saguhati dan sarapan", -totalDibayar], ["Baki sekarang", baki, true], ...(totalGanjak > 0 ? [["Ditangguh, akan dianjak", totalGanjak]] : [])]

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <BarTajuk tajuk="Bendahari" sub={teksSimpan} amaran={!!statusSimpan} />
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 20px 28px" }}>
      <BarisBulan label={bulanAktif.label} sebelah={bulanSebelah} onTukar={b => tukarBulan(b)} onSenarai={bukaSenarai} style={{ margin: "2px auto 14px" }} />

      <KadRingkasan label={utama.label} nilai={utama.jumlah} {...{ kurang, kira }} nota={ramalan?.teks} butir={ramalan?.butir} notaAmaran={ramalan?.amaran && kurang} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, margin: "14px 0 0" }}>
        {lejar ? <Butang ikon={Plus} onClick={() => setHelai({ jenis: "serahan" })} style={butang}>Terima wang</Butang>
          : <Butang ikon={Wallet} onClick={() => setHelai({ jenis: "agihan" })} style={butang}>Agihan</Butang>}
        <Butang varian="sekunder" ikon={FileText} disabled={laporanLoading} onClick={janaLaporanPDF} style={{ ...butang, background: C.card, color: C.navyTxt }}>{laporanLoading ? "Menjana…" : "Laporan kewangan"}</Butang>
      </div>

      {perluLapor.length > 0 && (
        <section style={{ marginTop: 26 }}>
          <h2 style={h2}>Belum dilaporkan ({perluLapor.length})</h2>
          <p style={{ margin: "2px 0 8px", fontSize: 14, color: C.txtMuted }}>Tekan untuk tanda Hadir, Ganti atau Tangguh.</p>
          <Kumpulan>{perluLapor.map(barisKuliah)}</Kumpulan>
          {bolehHadir.length > 1 && <Butang varian="sekunder" ikon={CheckCheck} onClick={semuaHadir} style={{ ...butang, marginTop: 12, background: C.card, color: C.navyTxt }}>Semua hadir ({bolehHadir.length})</Butang>}
        </section>
      )}

      <section style={{ marginTop: 26 }}>
        <h2 style={h2}>{lejar ? "Keluar masuk wang" : "Bayaran kepada penceramah"}</h2>
        <p style={{ margin: "2px 0 8px", fontSize: 14, color: C.txtMuted }}>{dilapor} daripada {biro.length} kuliah sudah dilaporkan.</p>
        <Kumpulan>
        {(semuaRekod ? rekod : rekod.slice(0, AWAL)).map(barisRekod)}
        {!rekod.length && <p style={{ margin: "14px 0", fontSize: 16, color: C.txtMuted }}>Belum ada wang masuk atau keluar bulan ini.</p>}
        {rekod.length > AWAL && !semuaRekod && <button type="button" onClick={() => setSemuaRekod(true)} style={{ ...pautan, borderTop: `1px solid ${C.border}`, width: "100%", minHeight: 52 }}>Lihat semua ({rekod.length})</button>}
        {lejar
          ? baris("bukaan", "Dibawa dari bulan lalu", "Tekan untuk ubah", `${lejar.bukaan < 0 ? "−" : "+"}${Math.abs(lejar.bukaan)}`, lejar.bukaan > 0, null, () => setHelai({ jenis: "bukaan" }))
          : baris("agihan", "Agihan dan baki bulan lalu", `Agihan RM ${totalAgihan}, baki RM ${bakiLaluTotal}`, `+${totalAgihan + bakiLaluTotal}`, true, null, () => setHelai({ jenis: "agihan" }))}
        </Kumpulan>
      </section>

      {helwa.senarai.length > 0 && (
        <section style={{ marginTop: 26 }}>
          <h2 style={h2}>Kuliah Muslimat</h2>
          <p style={{ margin: "2px 0 0", fontSize: 14, lineHeight: 1.45, color: C.txtMuted }}>HELWA membayar RM {KADAR_HELWA} setiap kuliah: {helwa.hadir} kuliah, RM {helwa.total}. Tidak dikira dalam wang di atas.</p>
          <button type="button" onClick={() => setHelwaBuka(v => !v)} aria-expanded={helwaBuka} style={pautan}>{helwaBuka ? "Tutup senarai" : `Lihat senarai (${helwa.senarai.length})`}</button>
          {helwaBuka && <Kumpulan>{kuliah.filter(x => x.slot.muslimat).map(barisKuliah)}</Kumpulan>}
        </section>
      )}

      {bendahariToken && (
        <section style={{ marginTop: 26 }}>
          <h2 style={h2}>Paparan bendahari</h2>
          <p style={{ margin: "2px 0 10px", fontSize: 14, color: C.txtMuted }}>Laporan ini dihantar kepada bendahari melalui pautan.</p>
          <DuaButang senarai={[{ label: "Lihat paparan", ikon: Eye, klik: () => setPratontonBendahari(true) }, { label: "Pautan bendahari", ikon: Link2, klik: onPautan }]} />
        </section>
      )}

      <HelaianKuliah {...p} />
      {helai?.jenis === "terima" && <HelaianTerima {...{ data, bulan, hariIni, kemas, sahkan }} asal={(data.terimaan || []).find(t => t.id === helai.terimaId) || null} onSahkan={terimaId => setHelai({ jenis: "serahan", terimaId })} onTutup={() => setHelai(null)} />}
      {helai?.jenis === "bukaan" && <HelaianBukaan {...{ data, kemas }} onTutup={() => setHelai(null)} />}
      {helai?.jenis === "agihan" && <HelaianAgihan {...{ data, kemas, sahkan, slotPermulaan, totalAgihan }} onTutup={() => setHelai(null)} />}
      </div>
    </div>
  )
}
