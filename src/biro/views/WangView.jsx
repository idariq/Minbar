import { useState } from "react"
import { ArrowDownLeft, ArrowUpRight, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, Eye, FileText, Plus, Wallet } from "lucide-react"
import { Kumpulan, PetakIkon } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import Butang from "../../components/ui/Butang.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import BarisKuliah from "./BarisKuliah.jsx"
import HelaianAgihan from "./HelaianAgihan.jsx"
import HelaianKuliah from "./HelaianKuliah.jsx"
import { HelaianBukaan, HelaianTerima } from "./HelaianTerima.jsx"
import { KADAR_HELWA, ringkasHelwa } from "../helwa.js"
import { WAKTU_SORT } from "../konstanta.js"
import { ramalLejar } from "../lejar.js"
import { belumLepas, ringkasWang, rm } from "../ringkasan.js"
import { butiranSlot, labelKelas } from "../slot.js"
import { formatTarikh, hariDari, tarikhKeISO } from "../tarikh.js"
import { sekarangMalaysia } from "../waktuSolat.js"

const AWAL = 12 // bilangan rekod keluar masuk yang dipapar pada mulanya

/** Ayat ramalan di bawah jumlah: cukup atau tidak wang untuk kuliah yang belum dilaporkan. */
function ayatRamalan(data, bulan, hariIni, lejar) {
  const r = ramalLejar(data, bulan, hariIni)
  const kiniBulanIni = hariIni.startsWith(bulan)
  if (kiniBulanIni && r.ada && r.perluSehinggaAhad > 0) return { teks: `Perlu RM ${r.perluSehinggaAhad} lagi hingga ${hariDari(r.ahad)}, ${formatTarikh(r.ahad)}${lejar.tuntutanAkhir > 0 ? " (termasuk tuntutan)" : ""}.`, amaran: true }
  if (!r.ada || lejar.tuntutanAkhir > 0) return null
  if (r.semua) return { teks: "Cukup untuk semua kuliah yang belum dilaporkan." }
  const s = r.cukupSehingga
  return s ? { teks: `Cukup hingga ${s.hari}, ${formatTarikh(s.tarikh)}.` } : { teks: "Tidak cukup untuk kuliah seterusnya.", amaran: true }
}

/** Tab Bendahari satu bulan: duit di tangan / tuntutan, terima wang, laporan, dan semua keluar masuk. */
export default function WangView(p) {
  const { C } = useTheme()
  const { baki, bakiLaluTotal, bendahariLink, bukaSenarai, bulanAktif, bulanSebelah, data, helai, janaLaporanPDF, kemas, laporanLoading, lejar, notis, penceramahList, sahkan, setHelai, setPratontonBendahari, slotPermulaan, statusSimpan, teksSimpan, totalAgihan, totalDibayar, totalGanjak, tukarBulan } = p
  const [semuaRekod, setSemuaRekod] = useState(false)
  const [kiraBuka, setKiraBuka] = useState(false)
  const [helwaBuka, setHelwaBuka] = useState(false)

  const bulan = bulanAktif.bulan
  const kini = sekarangMalaysia()
  const hariIni = kini.iso
  const utama = ringkasWang(data, bulan)
  const kurang = utama.jenis === "tuntutan" || utama.jumlah < 0
  const ramalan = lejar ? ayatRamalan(data, bulan, hariIni, lejar) : null

  const susun = (a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9)
  const kuliah = data.minggu.flatMap(m => m.slots).filter(s => !s.ditangguhJadual).map(slot => ({ slot, iso: tarikhKeISO(slot.tarikh, bulan) })).sort(susun)
  const biro = kuliah.filter(x => !x.slot.muslimat)
  const dilapor = biro.filter(x => x.slot.status).length
  const perluLapor = kuliah.filter(x => !x.slot.status && x.iso && !belumLepas(x, kini))
  const bolehHadir = perluLapor.filter(x => !x.slot.muslimat).map(x => x.slot.id)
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
  async function salinPautan() {
    try { await navigator.clipboard.writeText(bendahariLink); notis("Pautan disalin", "ok") }
    catch { notis("Gagal menyalin pautan.") }
  }

  const h2 = { fontSize: 19, fontWeight: "800", color: C.txt, lineHeight: 1.35 }
  const bulat = aktif => ({ width: 44, height: 44, borderRadius: 22, border: `1px solid ${C.border}`, background: C.card, color: C.txt, cursor: aktif ? "pointer" : "default", opacity: aktif ? 1 : 0.35, display: "grid", placeItems: "center", flexShrink: 0 })
  const butang = { minHeight: 52, borderRadius: 16, fontSize: 16, padding: "8px 10px" }
  const pautan = { minHeight: 46, border: "none", background: "none", padding: 0, color: C.navyTxt, fontSize: 15, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }
  const anak = arah => {
    const b = bulanSebelah(arah)
    return <button type="button" disabled={!b} onClick={() => tukarBulan(b)} aria-label={arah < 0 ? "Bulan sebelum" : "Bulan berikut"} style={bulat(!!b)}>{arah < 0 ? <ChevronLeft size={22} aria-hidden="true" /> : <ChevronRight size={22} aria-hidden="true" />}</button>
  }
  const bukaSlot = id => setHelai({ jenis: "slot", slotId: id })
  const barisKuliah = x => <BarisKuliah key={x.slot.id} slot={x.slot} {...butiranSlot(x.slot, penceramahList)} atas={[x.iso ? `${hariDari(x.iso)}, ${formatTarikh(x.iso)}` : "Tiada tarikh", labelKelas(x.slot)].filter(Boolean).join(", ")} onClick={() => bukaSlot(x.slot.id)} />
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
    const sub = [formatTarikh(r.iso) || "Tiada tarikh", r.slot.waktu, r.h?.dahulu > 0 && `RM ${r.h.dahulu} wang sendiri`].filter(Boolean).join(", ")
    return baris(r.slot.id, butiranSlot(r.slot, penceramahList).tajuk, sub, `−${kos(r.slot)}`, false, r.h && bakiSelepas(r.h), () => bukaSlot(r.slot.id))
  }
  const kira = lejar
    ? [[lejar.bukaan < 0 ? "Tuntutan dari bulan lalu" : "Baki dari bulan lalu", lejar.bukaan], ["Diterima daripada bendahari", lejar.totalTerima], ["Dibayar kepada penceramah", -lejar.totalDibayar], [lejar.bersih < 0 ? "Tuntutan sekarang" : "Duit di tangan sekarang", lejar.bersih, true]]
    : [["Baki dari bulan lalu", bakiLaluTotal], ["Agihan bendahari", totalAgihan], ["Dibayar kepada penceramah", -totalDibayar], ["Baki sekarang", baki, true], ...(totalGanjak > 0 ? [["Ditangguh, akan dianjak", totalGanjak]] : [])]

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <BarTajuk tajuk="Bendahari" sub={teksSimpan} amaran={!!statusSimpan} />
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 20px 28px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "2px 0 14px" }}>
        {anak(-1)}
        <button type="button" onClick={bukaSenarai} style={{ ...pautan, flex: 1, minWidth: 0, justifyContent: "center", fontSize: 17, color: C.txt }}>{bulanAktif.label}<ChevronDown size={18} color={C.txtMuted} aria-label="Pilih bulan" /></button>
        {anak(1)}
      </div>

      <section aria-label={utama.label} style={{ background: kurang ? C.warningLt : C.rona.hijau[0], margin: "0 -6px", border: "4px solid white", borderRadius: 26, padding: "18px 20px 8px", boxShadow: "0 6px 16px rgba(15,35,64,0.22)" }}>
        <div style={{ fontSize: 16, fontWeight: "700", color: C.txt }}>{utama.label}</div>
        <div style={{ fontSize: 44, fontWeight: "800", letterSpacing: "-0.03em", lineHeight: 1.15, fontVariantNumeric: "tabular-nums", color: kurang ? C.warningTxt : C.rona.hijau[1] }}>{rm(utama.jumlah)}</div>
        {ramalan && <p style={{ margin: "8px 0 0", fontSize: 16, lineHeight: 1.45, fontWeight: "600", color: ramalan.amaran && kurang ? C.warningTxt : C.txt }}>{ramalan.teks}</p>}
        <button type="button" onClick={() => setKiraBuka(v => !v)} aria-expanded={kiraBuka} style={{ ...pautan, marginTop: 4, color: C.txt }}>Cara dikira {kiraBuka ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}</button>
        {kiraBuka && (
          <dl style={{ margin: "0 0 12px", display: "grid", gridTemplateColumns: "1fr auto", gap: "8px 12px", fontSize: 15, lineHeight: 1.4, color: C.txt }}>
            {kira.map(([l, n, tebal]) => [<dt key={l} style={{ fontWeight: tebal ? "800" : "500" }}>{l}</dt>, <dd key={`${l}-n`} style={{ margin: 0, textAlign: "right", fontWeight: tebal ? "800" : "600", fontVariantNumeric: "tabular-nums" }}>{rm(n)}</dd>])}
          </dl>
        )}
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, margin: "14px 0 0" }}>
        {lejar ? <Butang ikon={Plus} onClick={() => setHelai({ jenis: "serahan" })} style={butang}>Terima wang</Butang>
          : <Butang ikon={Wallet} onClick={() => setHelai({ jenis: "agihan" })} style={butang}>Agihan</Butang>}
        <Butang varian="sekunder" ikon={FileText} disabled={laporanLoading} onClick={janaLaporanPDF} style={{ ...butang, background: C.card, color: C.navyTxt }}>{laporanLoading ? "Menjana…" : "Laporan"}</Butang>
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

      {bendahariLink && (
        <section style={{ marginTop: 26 }}>
          <h2 style={h2}>Paparan bendahari</h2>
          <p style={{ margin: "2px 0 10px", fontSize: 14, color: C.txtMuted }}>Bendahari boleh melihat laporan ini melalui pautan.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
            <Butang varian="sekunder" ikon={Eye} onClick={() => setPratontonBendahari(true)} style={{ ...butang, background: C.card, color: C.navyTxt }}>Lihat</Butang>
            <Butang varian="sekunder" ikon={Copy} onClick={salinPautan} style={{ ...butang, background: C.card, color: C.navyTxt }}>Salin pautan</Butang>
          </div>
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
