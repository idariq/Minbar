import { useState } from "react"
import { CalendarDays, MoonStar, ChevronDown, ChevronLeft, ChevronRight, FileText, Image, Megaphone, MessageCircle, Plus, Share2, Users } from "lucide-react"
import { PetakIkon, TajukHari } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import KepingKuliah from "./KepingKuliah.jsx"
import BorangProgram from "./BorangProgram.jsx"
import BorangSlot from "./BorangSlot.jsx"
import HelaianKuliah from "./HelaianKuliah.jsx"
import { WAKTU_RONA } from "../../constants/theme.js"
import { julatMinggu, mingguJadual } from "../jana/jadualWa.js"
import { slotKosong } from "../kosong.js"
import { WAKTU_SORT } from "../konstanta.js"
import { useLeretGelongsor } from "../../hooks/useLeret.js"
import { gambarSlot } from "../programBesar.js"
import { butiranSlot } from "../slot.js"
import { formatTarikh, hariDari, mingguBulan, tambahHari, tarikhKeISO } from "../tarikh.js"
import { sekarangMalaysia } from "../waktuSolat.js"

const PENDEK = { Ahad: "Ahd", Isnin: "Isn", Selasa: "Sel", Rabu: "Rab", Khamis: "Kha", Jumaat: "Jum", Sabtu: "Sab" }

/** Jadual kuliah satu bulan: satu minggu pada satu masa, bermula hari ini. Tekan kuliah = semua tindakannya. */
export default function JadualView(p) {
  const { C } = useTheme()
  const { bukaSenarai, bulanAktif, bulanList, bulanSebelah, cariPenceramah, data, getMasaSlot, hariPilih, helai, janaJadualAsar, janaJadualCetak, janaJadualWA, janaLaporanPDF, kemas, penceramahList, setHariPilih, setHelai, setModalPenceramah, setShowSenaraiKad, statusSimpan, teksSimpan, tukarBulan } = p
  const [draf, setDraf] = useState(null)       // kuliah baharu yang belum ditambah
  const [menjana, setMenjana] = useState(null) // kunci hasil yang sedang dijana

  const bulan = bulanAktif.bulan
  const hariIni = sekarangMalaysia().iso
  const { ke, dari } = mingguBulan(hariPilih)
  const dalamBulan = iso => iso.startsWith(bulan)
  const minggu = [0, 1, 2, 3, 4, 5, 6].map(n => tambahHari(dari, n))
  const hariMinggu = minggu.filter(dalamBulan)

  const semua = data.minggu.flatMap((m, mIdx) => m.slots.map(slot => ({ slot, mIdx, iso: tarikhKeISO(slot.tarikh, bulan) })))
    .sort((a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9))
  const pada = iso => semua.filter(x => x.iso === iso)
  const semakTarikh = semua.filter(x => !dalamBulan(x.iso)) // tiada tarikh, atau tarikh di luar bulan ini
  const agenda = hariMinggu.filter(h => h >= hariPilih).map(iso => ({ iso, item: pada(iso) })).filter(g => g.item.length)
  const adaSebelum = hariMinggu.some(h => h < hariPilih && pada(h).length)

  const bolehUndur = ke > 1 || !!bulanSebelah(-1)
  const bolehMaju = dalamBulan(tambahHari(dari, 7)) || !!bulanSebelah(1)
  /** Hari yang dipilih apabila berpindah ke minggu sebelah; undefined jika minggu itu di luar bulan ini. */
  function hariSebelah(arah) {
    const hari = [0, 1, 2, 3, 4, 5, 6].map(n => tambahHari(dari, arah * 7 + n)).filter(dalamBulan)
    return hari.includes(hariIni) ? hariIni : hari[0]
  }
  function pindah(arah) {
    const hari = hariSebelah(arah)
    if (hari) return setHariPilih(hari)
    const sebelah = bulanSebelah(arah)
    return sebelah ? tukarBulan(sebelah, { posisi: arah < 0 ? "akhir" : undefined }) : false
  }
  // Leret pada jalur hari = tukar minggu
  const { bekas, landasan, jiran } = useLeretGelongsor({ kunci: dari, ada: arah => (arah < 0 ? bolehUndur : bolehMaju), pindah, sela: 24 })
  const rekodIni = bulanList.find(b => b.bulan === hariIni.slice(0, 7))
  const keHariIni = () => (dalamBulan(hariIni) ? setHariPilih(hariIni) : tukarBulan(rekodIni))

  async function jana(kunci, fn) {
    if (menjana) return
    setMenjana(kunci)
    try { await fn() } finally { setMenjana(null); setHelai(h => (h?.jenis === "kongsi" ? null : h)) } // pilihan minggu kekal terbuka di belakang gambar
  }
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
  const bulat = aktif => ({ width: 44, height: 44, borderRadius: 22, border: `1px solid ${C.border}`, background: C.card, color: C.txt, cursor: aktif ? "pointer" : "default", opacity: aktif ? 1 : 0.35, display: "grid", placeItems: "center", flexShrink: 0 })
  const pautan = { minHeight: 44, border: "none", background: "none", padding: 0, color: C.navyTxt, fontSize: 15, fontWeight: "700", fontFamily: "inherit", cursor: "pointer" }
  const senarai = item => <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "0 -6px" }}>{item.map(x => <KepingKuliah key={x.slot.id} slot={x.slot} iso={x.iso} {...butiranSlot(x.slot, penceramahList)} gambarUrl={gambarSlot(x.slot, penceramahList)} onClick={() => setHelai({ jenis: "slot", slotId: x.slot.id })} />)}</div>
  const jalurHari = (hari7, dipilih) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
      {hari7.map(iso => {
        const ada = dalamBulan(iso), pilih = iso === dipilih, kini = iso === hariIni, hariItu = ada ? pada(iso) : [], bil = hariItu.length
        return (
          <button key={iso} type="button" disabled={!ada} onClick={() => setHariPilih(iso)} aria-pressed={pilih}
            aria-label={`${hariDari(iso)} ${formatTarikh(iso)}${kini ? ", hari ini" : ""}, ${bil} kuliah`}
            style={{ height: 72, padding: 0, borderRadius: 16, border: `2px solid ${kini ? C.gold : pilih ? C.navy : C.border}`, background: pilih ? C.navy : C.card, color: pilih ? "white" : C.txt, opacity: ada ? 1 : 0.35, fontFamily: "inherit", cursor: ada ? "pointer" : "default", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }}>
            <span style={{ fontSize: 13, fontWeight: "600", lineHeight: 1.2 }}>{PENDEK[hariDari(iso)]}</span>
            <span style={{ fontSize: 18, fontWeight: "800", lineHeight: 1.2 }}>{+iso.slice(8)}</span>
            <span aria-hidden="true" style={{ height: 7, display: "flex", gap: 3 }}>{hariItu.slice(0, 3).map(x => <span key={x.slot.id} style={{ width: 7, height: 7, borderRadius: 4, background: pilih ? "white" : C.titik[WAKTU_RONA[x.slot.waktu]] || C.txtMuted }} />)}</span>
          </button>
        )
      })}
    </div>
  )
  const barisKongsi = (kunci, Ikon, tajuk, huraian, klik) => (
    <button key={kunci} type="button" onClick={klik} disabled={!!menjana} style={{ width: "100%", minHeight: 68, display: "flex", alignItems: "center", gap: 14, padding: "10px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer", opacity: menjana && menjana !== kunci ? 0.45 : 1 }}>
      <PetakIkon ikon={Ikon} rona={{ wa: "hijau", a2: "biru", kad: "ungu", asar: "jingga", pdf: "kuning" }[kunci]} />
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 16, fontWeight: "700" }}>{tajuk}</span><span style={{ display: "block", fontSize: 14, color: C.txtMuted }}>{menjana === kunci ? "Sedang dijana…" : huraian}</span></span>
      <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
    </button>
  )

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <BarTajuk sub={teksSimpan} amaran={!!statusSimpan} tajuk={
        <button type="button" onClick={bukaSenarai} style={{ minHeight: 44, border: "none", background: "none", padding: 0, color: "inherit", font: "inherit", letterSpacing: "inherit", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
          {bulanAktif.label}<ChevronDown size={24} aria-label="Pilih bulan" style={{ flexShrink: 0 }} />
        </button>
      } />
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "6px 20px 28px" }}>
      <div style={{ display: "flex", gap: 10, margin: "0 0 18px" }}>
        <button type="button" onClick={() => setHelai({ jenis: "kongsi" })} style={butangAtas}><Share2 size={20} aria-hidden="true" /> Kongsi</button>
      </div>

      <div ref={bekas}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button type="button" onClick={() => pindah(-1)} disabled={!bolehUndur} aria-label="Minggu sebelum" style={bulat(bolehUndur)}><ChevronLeft size={22} aria-hidden="true" /></button>
        <div style={{ flex: 1, textAlign: "center" }}>
          <div aria-live="polite" style={{ color: C.txt }}>
            <div style={{ fontSize: 18, lineHeight: 1.3, fontWeight: "800" }}>Minggu {ke}</div>
            <div style={{ fontSize: 15, lineHeight: 1.3, fontWeight: "600" }}>{+hariMinggu[0].slice(8)}{hariMinggu.length > 1 ? " – " : " "}{hariMinggu.length > 1 ? formatTarikh(hariMinggu[hariMinggu.length - 1]) : formatTarikh(hariMinggu[0]).split(" ")[1]}</div>
          </div>
        </div>
        <button type="button" onClick={() => pindah(1)} disabled={!bolehMaju} aria-label="Minggu berikut" style={bulat(bolehMaju)}><ChevronRight size={22} aria-hidden="true" /></button>
      </div>

      <div style={{ overflowX: "clip", margin: "12px -20px 8px", padding: "0 20px" }}>
        <div ref={landasan} style={{ position: "relative" }}>
          {jalurHari(minggu, hariPilih)}
          {jiran && <div inert aria-hidden="true" style={jiran.gaya}>{hariSebelah(jiran.arah) ? jalurHari(minggu.map(iso => tambahHari(iso, jiran.arah * 7)), hariSebelah(jiran.arah))
            : <div style={{ height: "100%", display: "grid", placeItems: "center", borderRadius: 16, background: C.card, border: `1px solid ${C.border}`, color: C.txt, fontSize: 18, fontWeight: "800" }}>{bulanSebelah(jiran.arah)?.label}</div>}</div>}
        </div>
      </div>
      </div>

      {(adaSebelum || !hariMinggu.includes(hariIni)) && (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          {adaSebelum ? <button type="button" onClick={() => setHariPilih(hariMinggu[0])} style={pautan}>Lihat dari {hariDari(hariMinggu[0])}</button> : <span />}
          {!hariMinggu.includes(hariIni) && rekodIni && <button type="button" onClick={keHariIni} style={pautan}>Ke hari ini</button>}
        </div>
      )}

      {semakTarikh.length > 0 && (
        <section style={{ marginTop: 16, padding: 14, borderRadius: 18, background: C.warningLt }}>
          <h2 style={{ fontSize: 17, fontWeight: "700", color: C.warningTxt, marginBottom: 6 }}>Semak tarikh</h2>
          {senarai(semakTarikh)}
        </section>
      )}

      {agenda.map(({ iso, item }) => (
        <section key={iso} style={{ marginTop: 20 }}>
          <TajukHari hariIni={iso === hariIni}>{hariDari(iso)}, {formatTarikh(iso)}</TajukHari>
          {senarai(item)}
        </section>
      ))}
      {!agenda.length && <p style={{ margin: "26px 0", textAlign: "center", fontSize: 16, color: C.txtMuted }}>Tiada kuliah dari {hariDari(hariPilih)} hingga akhir minggu ini.</p>}

      <button type="button" onClick={() => setDraf({ ...slotKosong(), tarikh: hariPilih, hari: hariDari(hariPilih) })} style={{ ...butangAtas, width: "100%", marginTop: 18, background: "transparent", borderStyle: "dashed" }}><Plus size={20} aria-hidden="true" /> Tambah kuliah</button>
      <button type="button" onClick={() => setDraf({ ...slotKosong(), programRasmi: true, kadar: 0, tarikh: hariPilih, hari: hariDari(hariPilih) })} style={{ ...butangAtas, width: "100%", marginTop: 10, background: "transparent", borderStyle: "dashed" }}><Megaphone size={20} aria-hidden="true" /> Tambah program besar</button>

      <HelaianKuliah {...p} />
      {draf?.programRasmi && (
        <BorangProgram key={draf.id} baharu slot={draf} bulan={bulan} data={data} masaLalai={getMasaSlot({ ...draf, masaKustom: "" })} penceramahList={penceramahList}
          onUbah={patch => setDraf(s => (s?.id === draf.id ? { ...s, ...(typeof patch === "function" ? patch(s) : patch) } : s))} onSiap={tambah} onTutup={() => setDraf(null)} />
      )}
      {draf && !draf.programRasmi && (
        <BorangSlot baharu slot={draf} bulan={bulan} masaTemplat={data.masaTemplat} masaLalai={getMasaSlot({ ...draf, masaKustom: "" })} {...{ penceramahList, cariPenceramah }} senaraiProgram={p.senaraiProgram}
          onUbah={patch => setDraf(s => ({ ...s, ...patch }))} onTambahPenceramah={() => setModalPenceramah(true)}
          onSiap={tambah} onTutup={() => setDraf(null)} />
      )}
      {helai?.jenis === "kongsi" && (
        <Helaian tajuk="Kongsi" sub={bulanAktif.label} onTutup={() => setHelai(null)}>
          <div>
            {barisKongsi("wa", MessageCircle, "Jadual untuk WhatsApp", "Satu gambar untuk satu minggu", () => setHelai({ jenis: "wa" }))}
            {janaJadualAsar && barisKongsi("asar", MoonStar, "Kuliah Asar Ramadan", "Satu gambar untuk sebulan Ramadan", () => jana("asar", janaJadualAsar))}
            {barisKongsi("a2", CalendarDays, "Jadual A2", "Untuk papan kenyataan", () => jana("a2", janaJadualCetak))}
            {barisKongsi("kad", Users, "Kad penceramah", "Takwim setiap penceramah", () => { setHelai(null); setShowSenaraiKad(true) })}
            {barisKongsi("pdf", FileText, "Laporan bendahari", "PDF kewangan bulan ini", () => jana("pdf", janaLaporanPDF))}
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
