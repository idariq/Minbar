import { useState } from "react"
import { CalendarDays, MoonStar, ChevronRight, FileText, Image, Megaphone, MessageCircle, Plus, Users } from "lucide-react"
import { PetakIkon, TajukHari } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import BarisBulan from "../../components/BarisBulan.jsx"
import BarTajuk, { ButangTajuk } from "../../components/layout/BarTajuk.jsx"
import PilihHari from "../../components/PilihHari.jsx"
import KepingKuliah from "./KepingKuliah.jsx"
import BorangProgram from "./BorangProgram.jsx"
import BorangSlot from "./BorangSlot.jsx"
import HelaianKuliah from "./HelaianKuliah.jsx"
import { julatMinggu, mingguJadual } from "../jana/jadualWa.js"
import { slotKosong } from "../kosong.js"
import { WAKTU_SORT } from "../konstanta.js"
import { AMARAN_BIASA, gambarSlot, jadiBesar, jadiBiasa } from "../programBesar.js"
import { butiranSlot, perluBatal } from "../slot.js"
import { tarikhPenuh, hariDari, mingguBulan, tambahHari, tarikhKeISO } from "../tarikh.js"
import { sekarangMalaysia } from "../waktuSolat.js"

/** Jadual kuliah satu bulan: satu minggu pada satu masa, bermula hari ini. Tekan kuliah = semua tindakannya. */
export default function JadualView(p) {
  const { C } = useTheme()
  const { bukaSenarai, bulanAktif, bulanList, bulanSebelah, cariPenceramah, data, getMasaSlot, hariPilih, helai, janaJadualAsar, janaJadualCetak, janaJadualWA, janaLaporanPDF, kemas, penceramahList, setHariPilih, setHelai, setModalPenceramah, setShowSenaraiKad, statusSimpan, teksSimpan, tukarBulan } = p
  const [draf, setDraf] = useState(null)       // kuliah baharu yang belum ditambah
  const [menjana, setMenjana] = useState(null) // kunci hasil yang sedang dijana

  const bulan = bulanAktif.bulan
  const hariIni = sekarangMalaysia().iso
  const { dari } = mingguBulan(hariPilih)
  const dalamBulan = iso => iso.startsWith(bulan)
  const hariMinggu = [0, 1, 2, 3, 4, 5, 6].map(n => tambahHari(dari, n)).filter(dalamBulan)

  const semua = data.minggu.flatMap((m, mIdx) => m.slots.map(slot => ({ slot, mIdx, iso: tarikhKeISO(slot.tarikh, bulan) })))
    .sort((a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9))
  const pada = iso => semua.filter(x => x.iso === iso)
  const semakTarikh = semua.filter(x => !dalamBulan(x.iso)) // tiada tarikh, atau tarikh di luar bulan ini
  const agenda = hariMinggu.filter(h => h >= hariPilih).map(iso => ({ iso, item: pada(iso) })).filter(g => g.item.length)

  const rekodIni = bulanList.find(b => b.bulan === hariIni.slice(0, 7))

  async function jana(kunci, fn) {
    if (menjana) return
    setMenjana(kunci)
    try { await fn() } finally { setMenjana(null); setHelai(h => (h?.jenis === "kongsi" ? null : h)) } // pilihan minggu kekal terbuka di belakang gambar
  }
  // Draf: jumlah saguhati lalai ikut jenis, tetapi jumlah yang sudah diisi kekal
  async function drafBiasa() {
    if ((draf.posterUrl || draf.aturCara || draf.tetamu?.some(t => t.gambar)) && !(await p.sahkan(AMARAN_BIASA))) return
    setDraf(s => ({ ...s, ...jadiBiasa(s, p.senaraiProgram), kadar: s.kadar || slotKosong().kadar }))
  }
  const drafBesar = () => setDraf(s => ({ ...s, ...jadiBesar(s), kadar: s.kadar === slotKosong().kadar ? 0 : s.kadar }))
  function tambah() {
    const iso = tarikhKeISO(draf.tarikh, bulan)
    // Minggu ke-n mengikut hari itu dalam bulan (Rabu ke-2 = minggu 2), sama dengan bulan yang dijana daripada templat
    const mIdx = Math.min(data.minggu.length - 1, iso ? Math.floor((+iso.slice(8) - 1) / 7) : 0)
    kemas(d => { d.minggu[mIdx].slots.push(draf) })
    if (iso && dalamBulan(iso)) setHariPilih(iso)
    setDraf(null)
  }

  const kiniDalam = m => hariIni >= m.dari && hariIni <= m.hingga
  // Minggu ini di atas sekali, kemudian minggu lain ikut turutan
  const mingguWa = helai?.jenis === "wa" ? mingguJadual(data, bulan).sort((a, b) => kiniDalam(b) - kiniDalam(a) || a.ke - b.ke) : []

  const butangAtas = { flex: 1, minHeight: 50, borderRadius: 16, border: `1px solid ${C.border}`, background: C.card, color: C.navyTxt, fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }
  const senarai = item => <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "0 -6px" }}>{item.map(x => <KepingKuliah key={x.slot.id} slot={x.slot} iso={x.iso} tindih={perluBatal(x.slot, data, bulan)} {...butiranSlot(x.slot, penceramahList)} gambarUrl={gambarSlot(x.slot, penceramahList)} onClick={() => setHelai({ jenis: "slot", slotId: x.slot.id })} />)}</div>
  const barisKongsi = (kunci, Ikon, tajuk, huraian, klik) => (
    <button key={kunci} type="button" onClick={klik} disabled={!!menjana} style={{ width: "100%", minHeight: 68, display: "flex", alignItems: "center", gap: 14, padding: "10px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer", opacity: menjana && menjana !== kunci ? 0.45 : 1 }}>
      <PetakIkon ikon={Ikon} rona={{ wa: "hijau", a2: "biru", kad: "ungu", asar: "jingga", pdf: "kuning" }[kunci]} />
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 16, fontWeight: "700" }}>{tajuk}</span><span style={{ display: "block", fontSize: 14, color: C.txtMuted }}>{menjana === kunci ? "Sedang dijana…" : huraian}</span></span>
      <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
    </button>
  )

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <BarTajuk sub={teksSimpan} amaran={!!statusSimpan} tajuk="Kuliah" kanan={<ButangTajuk onClick={() => setHelai({ jenis: "kongsi" })}>Kongsi</ButangTajuk>} />
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "6px 20px 28px" }}>
      <BarisBulan label={bulanAktif.label} sebelah={bulanSebelah} onTukar={b => tukarBulan(b)} onSenarai={bukaSenarai} style={{ margin: "0 auto 12px" }} />

      <PilihHari {...{ bulan, hariIni, pada }} hari={hariPilih} onHari={setHariPilih} sebelah={bulanSebelah} rekodIni={rekodIni} onBulan={tukarBulan} />

      {semakTarikh.length > 0 && (
        <section style={{ marginTop: 16, padding: 14, borderRadius: 18, background: C.warningLt }}>
          <h2 style={{ fontSize: 17, fontWeight: "700", color: C.warningTxt, marginBottom: 6 }}>Semak tarikh</h2>
          {senarai(semakTarikh)}
        </section>
      )}

      {agenda.map(({ iso, item }) => (
        <section key={iso} style={{ marginTop: 20 }}>
          <TajukHari hariIni={iso === hariIni}>{hariDari(iso)}, {tarikhPenuh(iso)}</TajukHari>
          {senarai(item)}
        </section>
      ))}
      {!agenda.length && <p style={{ margin: "26px 0", textAlign: "center", fontSize: 16, color: C.txtMuted }}>Tiada kuliah dari {hariDari(hariPilih)} hingga akhir minggu ini.</p>}

      <button type="button" onClick={() => setDraf({ ...slotKosong(), tarikh: hariPilih, hari: hariDari(hariPilih) })} style={{ ...butangAtas, width: "100%", marginTop: 18, background: "transparent", borderStyle: "dashed" }}><Plus size={20} aria-hidden="true" /> Tambah kuliah</button>
      <button type="button" onClick={() => setDraf({ ...slotKosong(), programRasmi: true, kadar: 0, tarikh: hariPilih, hari: hariDari(hariPilih) })} style={{ ...butangAtas, width: "100%", marginTop: 10, background: "transparent", borderStyle: "dashed" }}><Megaphone size={20} aria-hidden="true" /> Tambah program besar</button>

      <HelaianKuliah {...p} />
      {draf?.programRasmi && (
        <BorangProgram key={draf.id} baharu slot={draf} bulan={bulan} data={data} masaLalai={getMasaSlot({ ...draf, masaKustom: "" })} penceramahList={penceramahList}
          onUbah={patch => setDraf(s => (s?.id === draf.id ? { ...s, ...(typeof patch === "function" ? patch(s) : patch) } : s))} onBiasa={drafBiasa} onSiap={tambah} onTutup={() => setDraf(null)} />
      )}
      {draf && !draf.programRasmi && (
        <BorangSlot baharu slot={draf} bulan={bulan} masaTemplat={data.masaTemplat} masaLalai={getMasaSlot({ ...draf, masaKustom: "" })} {...{ penceramahList, cariPenceramah }} senaraiProgram={p.senaraiProgram}
          onBesar={drafBesar} onUbah={patch => setDraf(s => ({ ...s, ...patch }))} onTambahPenceramah={() => setModalPenceramah(true)}
          onSiap={tambah} onTutup={() => setDraf(null)} />
      )}
      {helai?.jenis === "kongsi" && (
        <Helaian tajuk="Kongsi" sub={bulanAktif.label} onTutup={() => setHelai(null)}>
          <div>
            {barisKongsi("wa", MessageCircle, "Jadual untuk WhatsApp", "Satu gambar untuk satu minggu", () => setHelai({ jenis: "wa" }))}
            {janaJadualAsar && barisKongsi("asar", MoonStar, "Kuliah Asar Ramadan", "Satu gambar untuk sebulan Ramadan", () => jana("asar", janaJadualAsar))}
            {barisKongsi("a2", CalendarDays, "Jadual A2", "Untuk papan kenyataan", () => jana("a2", janaJadualCetak))}
            {barisKongsi("kad", Users, "Kad penceramah", "Takwim setiap penceramah", () => { setHelai(null); setShowSenaraiKad(true) })}
            {barisKongsi("pdf", FileText, "Laporan kewangan", "PDF bulan ini untuk bendahari", () => jana("pdf", janaLaporanPDF))}
          </div>
          <p style={{ margin: 0, display: "flex", gap: 10, fontSize: 14, lineHeight: 1.45, color: C.txtMuted }}><Image size={20} aria-hidden="true" style={{ flexShrink: 0 }} /> Untuk poster, tekan kuliah itu dalam jadual.</p>
        </Helaian>
      )}
      {helai?.jenis === "wa" && (
        <Helaian tajuk="Jadual untuk WhatsApp" sub="Pilih minggu" onTutup={() => setHelai(null)}>
          <div>
            {mingguWa.map(m => (
              <BarisPilih key={m.ke} disabled={!!menjana} tajuk={`Minggu ${m.ke}, ${julatMinggu(m)}`}
                sub={menjana === `wa${m.ke}` ? "Sedang dijana…" : `${kiniDalam(m) ? "Minggu ini, " : ""}${m.slots.length} kuliah`} onClick={() => jana(`wa${m.ke}`, () => janaJadualWA(m))} />
            ))}
            {!mingguWa.length && <KeadaanKosong ikon={CalendarDays} mesej="Belum ada kuliah bulan ini" petunjuk="Isi penceramah dalam jadual dahulu." />}
          </div>
        </Helaian>
      )}
      </div>
    </div>
  )
}
