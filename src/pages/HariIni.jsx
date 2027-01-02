import { useCallback, useEffect, useRef, useState } from "react"
import { CalendarDays, ChevronRight, Download, History, Image, Plus, Settings, UserX, Wallet } from "lucide-react"
import { supabase } from "../supabase.js"
import { ubahBulan } from "../simpanBulan.js"
import { Kumpulan, LencanaWaktu, PetakIkon } from "../components/ui/Kumpulan.jsx"
import { useTheme } from "../context/ThemeContext.jsx"
import { useUi } from "../context/UiContext.jsx"
import { useKembaliSistem } from "../hooks/useKembaliSistem.js"
import { Ske } from "../components/ui/Ske.jsx"
import BarisSolat from "../components/ui/BarisSolat.jsx"
import Butang from "../components/ui/Butang.jsx"
import FotoBulat from "../components/ui/FotoBulat.jsx"
import KepalaHariIni from "../components/ui/KepalaHariIni.jsx"
import KepingKuliah from "../biro/views/KepingKuliah.jsx"
import HelaianSlot from "../biro/views/HelaianSlot.jsx"
import PosterProgram from "../biro/views/PosterProgram.jsx"
import { janaPosterId } from "../biro/jana/poster.js"
import { simpanDraf } from "../biro/gambarPoster.js"
import { ronaPoster } from "../biro/jana/ronaPoster.js"
import { PROGRAM_MASA_DEFAULT, WAKTU_MASA_DEFAULT } from "../biro/konstanta.js"
import { tarikhPenuh, hariDari, tambahHari } from "../biro/tarikh.js"
import { LABEL_POSTER, ikonSlot, jenisPoster, labelKelas, masaSlot, namaSebenar, pengisianSlot, perluBatal, pilihanPengisianGanti, terapGanti, terapHadirAuto, terapProgramGanti, terapStatus } from "../biro/slot.js"
import { gambarSlot } from "../biro/programBesar.js"
import { pilihanProgramGanti } from "../biro/program.js"
import { butiranTugas, kendaliSlot, petaKendali, petaMaghrib } from "../biro/programPegawai.js"
import { segerakBakiLalu } from "../biro/bakiBulan.js"
import { sekarangMalaysia, sudahBerlangsung } from "../biro/waktuSolat.js"
import { bilLogBaharu } from "../biro/logPegawai.js"
import { peringatanSalinan, salinanTerakhir } from "../biro/salinanData.js"
import SalinanData from "../components/SalinanData.jsx"
import LogPerubahan from "./pegawai/LogPerubahan.jsx"
import { timData } from "../biro/timPegawai.js"
import { NamaSlot } from "./pegawai/NamaPegawai.jsx"
import { pegawaiHariIni, perluPenceramah, ringkasWang, susunHariIni } from "../biro/ringkasan.js"

/** Masa waktu/program: tetapan dikongsi (DB) → salinan peranti → lalai. */
async function muatMasa() {
  const { data } = await supabase.from("tetapan").select("masa_waktu,masa_program").maybeSingle()
  const lokal = kunci => { try { return JSON.parse(localStorage.getItem(kunci)) } catch { return null } }
  return {
    masaWaktu: { ...WAKTU_MASA_DEFAULT, ...(data?.masa_waktu || lokal("alc_biro_masa_waktu")) },
    masaProgram: { ...PROGRAM_MASA_DEFAULT, ...(data?.masa_program || lokal("alc_biro_masa_program")) },
  }
}

/** Halaman Hari Ini: kuliah seterusnya, rekod kehadiran semalam/hari ini, esok, pegawai bertugas dan wang. */
export default function HariIni({ daftarPenjaga, onBukaBulan, onKeKuliah, onKePegawai, onKeTetapan }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [muat, setMuat] = useState(true)
  const [ralat, setRalat] = useState("")
  const [kini, setKini] = useState(sekarangMalaysia)
  const [bulanList, setBulanList] = useState([]) // hingga 3 bulan: bulan esok, bulan ini, bulan lepas
  const [penceramah, setPenceramah] = useState([])
  const [masa, setMasa] = useState({ masaWaktu: WAKTU_MASA_DEFAULT, masaProgram: PROGRAM_MASA_DEFAULT })
  const [barisProgram, setBarisProgram] = useState([]) // program tambahan dalam Rujukan
  const [maghrib, setMaghrib] = useState({}) // tarikh → imam dan bilal Maghrib
  const [pegawai, setPegawai] = useState(null)
  const [pilih, setPilih] = useState(null) // { rekodId, slotId } slot dalam helaian
  const [poster, setPoster] = useState(null)
  const [menjana, setMenjana] = useState(false)
  const [bilLog, setBilLog] = useState(0), [bukaLog, setBukaLog] = useState(false) // perubahan jadual oleh pegawai yang belum dilihat
  const [salinan, setSalinan] = useState(salinanTerakhir), [bukaSalinan, setBukaSalinan] = useState(false) // salinan data terakhir dari peranti ini
  const antri = useRef(Promise.resolve()) // simpanan dibuat satu demi satu ikut turutan ketukan
  const tertunggak = useRef(0)

  const hariISO = kini.iso, bulan = hariISO.slice(0, 7)
  const aktif = penceramah.filter(p => p.aktif)

  const muatData = useCallback(async () => {
    const k = sekarangMalaysia()
    const bulanIni = k.iso.slice(0, 7), bulanEsok = tambahHari(k.iso, 1).slice(0, 7), bulanSemalam = tambahHari(k.iso, -1).slice(0, 7)
    const [b, g, p, m, pr, log] = await Promise.all([
      supabase.from("biro_bulan").select("id,bulan,label,data").lte("bulan", bulanEsok).order("bulan", { ascending: false }).limit(3),
      supabase.from("biro_penceramah").select("*").order("nama"),
      supabase.from("pegawai_bulan").select("bulan,data").in("bulan", [...new Set([bulanSemalam, bulanIni, bulanEsok])]),
      muatMasa(),
      supabase.from("biro_senarai").select("*").eq("jenis", "program").order("nilai"),
      bilLogBaharu().catch(() => 0),
    ])
    const guru = g.data || []
    const guruAktif = guru.filter(x => x.aktif)
    const senarai = b.data || []
    // Hadir automatik (peraturan sama dengan skrin bulan) supaya rekod semalam lengkap tanpa membuka bulan itu
    const tandaAuto = r => d => terapHadirAuto(d, r.bulan, s => masaSlot(s, { data: d, pengisian: pengisianSlot(s, guruAktif), ...m }), k).ubah > 0
    if (!g.error) for (const r of senarai) {
      if ((r.bulan !== bulanIni && r.bulan !== bulanSemalam) || !tandaAuto(r)(structuredClone(r.data))) continue
      const h = await ubahBulan("biro_bulan", r.id, tandaAuto(r))
      if (h.ok) r.data = h.rekod.data
    }
    const jadualPegawai = (p.data || []).find(x => x.bulan === bulanIni)?.data
    return { k, m, log, program: (pr.data || []).filter(x => x.jenis === "program"), maghrib: Object.assign({}, ...(p.data || []).map(x => petaMaghrib(x.data, x.bulan))), guru, senarai, pegawai: jadualPegawai ? { waktu: pegawaiHariIni(jadualPegawai, k.iso), tim: timData(jadualPegawai) } : null, ralat: (b.error || g.error || p.error)?.message || "" }
  }, [])

  const terapkan = useCallback(h => {
    setKini(h.k); setBilLog(h.log); setMasa(h.m); setBarisProgram(h.program); setMaghrib(h.maghrib); setPenceramah(h.guru); setBulanList(h.senarai); setPegawai(h.pegawai); setRalat(h.ralat); setMuat(false)
  }, [])

  // Muat pada mulanya, dan semula bila aplikasi dibuka kembali (tarikh mungkin sudah bertukar)
  useEffect(() => {
    let batal = false, terakhir = 0
    const jalan = () => {
      terakhir = Date.now()
      antri.current.then(muatData).then(h => { if (!batal && !tertunggak.current) terapkan(h) })
        .catch(e => { if (!batal) { setRalat(e?.message || "Sambungan bermasalah."); setMuat(false) } })
    }
    const nampak = () => { if (document.visibilityState === "visible" && Date.now() - terakhir > 60_000) jalan() }
    jalan()
    document.addEventListener("visibilitychange", nampak)
    return () => { batal = true; document.removeEventListener("visibilitychange", nampak) }
  }, [muatData, terapkan])

  // Tukar tab: tunggu simpanan siap supaya skrin bulan memuat versi terkini
  useEffect(() => {
    daftarPenjaga?.(() => antri.current)
    return () => daftarPenjaga?.(null)
  }, [daftarPenjaga])
  useKembaliSistem(!!poster, () => setPoster(null))

  /** Ubah satu slot: papar terus, simpan di belakang. Gagal → muat semula data sebenar. */
  function ubahSlot(rekodId, slotId, fn) {
    const ubah = d => {
      const s = (d.minggu || []).flatMap(x => x.slots || []).find(x => x.id === slotId)
      if (!s) return false
      fn(s)
      return true
    }
    setBulanList(l => l.map(r => { if (r.id !== rekodId) return r; const data = structuredClone(r.data); ubah(data); return { ...r, data } }))
    tertunggak.current++
    antri.current = antri.current.then(async () => {
      const h = await ubahBulan("biro_bulan", rekodId, ubah).catch(e => ({ ok: false, mesej: e?.message }))
      tertunggak.current--
      if (h.ok) return
      notis("Rekod tidak dapat disimpan. Semak sambungan internet, kemudian cuba lagi.")
      await muatData().then(terapkan).catch(() => {})
    })
  }

  async function bukaBulan(id, sasaran) {
    await antri.current
    onBukaBulan(id, sasaran)
  }

  const senaraiProgram = barisProgram.map(x => x.nilai), kendali = petaKendali(barisProgram)
  const butiran = x => butiranTugas(x.slot, aktif, kendaliSlot(x.slot, kendali), maghrib[x.iso])
  const gambar = x => gambarSlot(x.slot, penceramah)

  async function janaPoster(x) {
    if (menjana) return
    setMenjana(true)
    try {
      const rekod = bulanList.find(r => r.id === x.rekodId)
      const pengisian = pengisianSlot(x.slot, aktif) // tajuk asal kekal melainkan pengganti membawa pengisian sendiri
      const getPengisian = () => pengisian
      const getMasaSlot = s => masaSlot(s, { data: rekod.data, pengisian: getPengisian(s), ...masa })
      await janaPosterId({ bulanAktif: rekod, data: rekod.data, getMasaSlot, getPengisian, semPenceramah: penceramah, setPratontonPoster: setPoster, simpanPoster: draf => ubahSlot(x.rekodId, x.slot.id, s => simpanDraf(s, draf)) }, { ...x.slot, penceramah: namaSebenar(x.slot) }, x.mIdx + 1)
    } catch (e) {
      notis("Poster gagal dijana: " + (e?.message || "cuba lagi."))
    } finally {
      setMenjana(false)
    }
  }

  const ingatSalinan = bulanList.length > 0 && peringatanSalinan(salinan, hariISO)
  const rekodIni = bulanList.find(r => r.bulan === bulan)
  const { utama, hariIni, semalam, esok } = susunHariIni(bulanList.filter(r => r.bulan >= tambahHari(hariISO, -1).slice(0, 7)), kini)
  const lepas = bulanList.find(r => r.bulan < bulan)
  const wang = rekodIni && ringkasWang(segerakBakiLalu(rekodIni.data, lepas, bulan), bulan)
  const kosong = rekodIni ? perluPenceramah(rekodIni.data, bulan, hariISO) : 0
  const ronaUtama = utama && ronaPoster(utama.slot)
  const tindih = x => { const r = bulanList.find(b => b.id === x.rekodId); return perluBatal(x.slot, r?.data, r?.bulan) }
  const posterBagi = x => jenisPoster(x.slot, x.iso, hariISO, penceramah)

  const rekodPilih = pilih && bulanList.find(r => r.id === pilih.rekodId)
  const dipilih = rekodPilih && susunSatu(rekodPilih, pilih)

  const bila = x => {
    const malam = ["Maghrib", "Isyak"].includes(x.slot.waktu)
    if (x.iso === hariISO) return `${malam ? "Malam ini" : "Hari ini"}, ${x.slot.waktu}`
    if (x.iso === tambahHari(hariISO, 1)) return `Esok, ${x.slot.waktu}`
    return [...new Set([`${hariDari(x.iso)} ${tarikhPenuh(x.iso)}`, x.slot.waktu])].join(", ")
  }
  const buka = x => setPilih({ rekodId: x.rekodId, slotId: x.slot.id, mIdx: x.mIdx, iso: x.iso })

  const tajukSeksyen = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, marginBottom: 8 }
  const barisWang = { width: "100%", minHeight: 58, display: "flex", alignItems: "center", gap: 12, padding: "10px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", fontSize: 16, textAlign: "left", cursor: "pointer" }
  const butangUtama = { flex: 1, minHeight: 50, borderRadius: 16, border: "none", background: "white", color: "#1e3a5f", fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }

  const senarai = (tajuk, item, nota) => item.length > 0 && (
    <section>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
        <h2 style={tajukSeksyen}>{tajuk}</h2>
        {nota && <span style={{ fontSize: 14, color: C.txtMuted, textAlign: "right" }}>{nota}</span>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "0 -6px" }}>{item.map(x => <KepingKuliah key={x.slot.id} slot={x.slot} iso={x.iso} tindih={tindih(x)} {...butiran(x)} gambarUrl={gambar(x)} onClick={() => buka(x)} />)}</div>
    </section>
  )

  return (
    <div>
      <KepalaHariIni iso={hariISO}>
        <button type="button" onClick={onKeTetapan} style={{ position: "absolute", right: 14, top: 12, minHeight: 48, padding: "0 15px 0 12px", borderRadius: 24, border: "none", background: C.card, color: C.navyTxt, fontFamily: "inherit", fontSize: 14, fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: 7, boxShadow: "0 3px 8px rgba(0,0,0,0.28)" }}>
          <Settings size={20} aria-hidden="true" /> Tetapan
        </button>
      </KepalaHariIni>
      <div style={{ padding: "0 20px 28px", marginTop: -14, position: "relative", display: "flex", flexDirection: "column", gap: 24 }}>
      <BarisSolat style={{ marginBottom: -8 }} />
      {ralat && <div role="alert" style={{ padding: 14, borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 14 }}>Gagal memuat sebahagian data: {ralat}</div>}

      {muat ? <div><Ske tinggi={190} jejari={24} style={{ marginBottom: 22 }} /><Ske tinggi={84} jejari={16} style={{ marginBottom: 14 }} /><Ske tinggi={84} jejari={16} /></div> : (
        <>
          {utama ? (
            <section aria-label="Kuliah seterusnya" style={{ margin: "0 -6px", background: ronaUtama.utama, color: "white", border: "4px solid white", borderRadius: 26, padding: 16, display: "flex", flexDirection: "column", gap: 14, boxShadow: "0 6px 16px rgba(15,35,64,0.32)" }}>
              <button type="button" onClick={() => buka(utama)} style={{ background: "none", border: "none", padding: 0, color: "inherit", fontFamily: "inherit", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 14 }}>
                <FotoBulat url={gambar(utama)} rona={ronaUtama} saiz={86} ikon={ikonSlot(utama.slot)} />
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ fontSize: 15, fontWeight: "700", color: ronaUtama.pudar }}>{[bila(utama), labelKelas(utama.slot)].filter(x => x && x !== butiran(utama).tajuk).join(", ")}</span>
                  <span style={{ fontSize: 21, fontWeight: "800", lineHeight: 1.25, overflowWrap: "anywhere" }}>{butiran(utama).tajuk}</span>
                  <span style={{ fontSize: 16, lineHeight: 1.4, color: "rgba(255,255,255,0.94)" }}>{butiran(utama).sub}</span>
                </span>
              </button>
              {posterBagi(utama) && <button type="button" onClick={() => janaPoster(utama)} disabled={menjana} style={{ ...butangUtama, opacity: menjana ? 0.7 : 1 }}><Image size={20} aria-hidden="true" /> {menjana ? "Menjana…" : LABEL_POSTER[posterBagi(utama)]}</button>}
            </section>
          ) : (rekodIni && <div style={{ fontSize: 16, color: C.txtMuted }}>Tiada lagi kuliah berjadual bulan ini.</div>)}

          {!rekodIni && !ralat && (
            <section style={{ textAlign: "center", padding: "20px 16px", borderRadius: 24, background: C.card, border: `1px solid ${C.border}` }}>
              <CalendarDays size={36} color={C.txtMuted} aria-hidden="true" />
              <div style={{ fontSize: 17, fontWeight: "700", margin: "8px 0 4px", color: C.txt }}>Jadual kuliah bulan ini belum dibuat</div>
              <div style={{ fontSize: 15, color: C.txtMuted, marginBottom: 14 }}>Buat jadual daripada templat untuk mula.</div>
              <Butang ikon={Plus} onClick={onKeKuliah} style={{ fontSize: 16, minHeight: 50 }}>Buat jadual</Butang>
            </section>
          )}

          {(bilLog > 0 || ingatSalinan) && <Kumpulan>
            {bilLog > 0 && <button type="button" aria-haspopup="dialog" onClick={() => setBukaLog(true)} style={barisWang}>
              <PetakIkon ikon={History} rona="ungu" />
              <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: "700" }}>{bilLog > 99 ? "Lebih 99" : bilLog} perubahan baharu oleh pegawai</span><span style={{ fontSize: 14, color: C.txtMuted }}>Jadual imam dan bilal</span></span>
              <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
            </button>}
            {ingatSalinan && <button type="button" aria-haspopup="dialog" onClick={() => setBukaSalinan(true)} style={barisWang}>
              <PetakIkon ikon={Download} rona="hijau" />
              <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: "700" }}>{ingatSalinan}</span><span style={{ fontSize: 14, color: C.txtMuted }}>Tekan untuk muat turun semua data</span></span>
              <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
            </button>}
          </Kumpulan>}

          {senarai("Hari ini", hariIni)}
          {senarai("Semalam", semalam, "Tekan jika tidak hadir")}
          {senarai("Esok", esok)}

          <section>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <h2 style={{ ...tajukSeksyen, marginBottom: 0 }}>Imam dan bilal hari ini</h2>
              <button type="button" onClick={onKePegawai} aria-label="Ubah jadual imam dan bilal" style={{ minWidth: 48, minHeight: 44, border: "none", background: "none", padding: 0, color: C.navyTxt, fontSize: 15, fontWeight: "700", fontFamily: "inherit", textAlign: "right", cursor: "pointer" }}>Ubah</button>
            </div>
            <Kumpulan>{pegawai?.waktu.length ? pegawai.waktu.map(s => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, borderTop: `1px solid ${C.border}`, padding: "9px 0", color: C.txt }}>
                <LencanaWaktu besar neutral waktu={s.waktu} />
                <NamaSlot slot={s} tim={pegawai.tim} />
              </div>
            )) : (
              <button type="button" onClick={onKePegawai} style={barisWang}>
                <span style={{ flex: 1 }}><span style={{ display: "block", fontWeight: "600" }}>Belum ada jadual pegawai</span><span style={{ fontSize: 14, color: C.txtMuted }}>Tekan untuk isi</span></span>
                <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
              </button>
            )}</Kumpulan>
          </section>

          {rekodIni && (
            <section>
              <h2 style={tajukSeksyen}>{rekodIni.label}</h2>
              <Kumpulan>
              <button type="button" onClick={() => bukaBulan(rekodIni.id, { tab: "kewangan" })} style={barisWang}>
                <PetakIkon ikon={Wallet} rona="hijau" />
                <span style={{ flex: 1, minWidth: 0, fontWeight: "600" }}>{wang.label}</span>
                <span style={{ fontWeight: "800", whiteSpace: "nowrap", color: wang.jenis === "tuntutan" || wang.jumlah < 0 ? C.warningTxt : C.txt }}>{wang.jumlah < 0 ? "−" : ""}RM {Math.abs(wang.jumlah)}</span>
                <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
              </button>
              {kosong > 0 && (
                <button type="button" onClick={() => bukaBulan(rekodIni.id)} style={barisWang}>
                  <PetakIkon ikon={UserX} rona="kuning" />
                  <span style={{ flex: 1, fontWeight: "600" }}>{kosong} kuliah belum ada penceramah</span>
                  <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
                </button>
              )}
              <button type="button" onClick={() => bukaBulan(rekodIni.id)} style={barisWang}>
                <PetakIkon ikon={CalendarDays} />
                <span style={{ flex: 1, fontWeight: "600" }}>Jadual sebulan</span>
                <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
              </button>
              </Kumpulan>
            </section>
          )}
        </>
      )}

      {dipilih && (
        <HelaianSlot slot={dipilih.slot} data={rekodPilih.data} bulan={rekodPilih.bulan} {...butiran({ ...dipilih, slot: { ...dipilih.slot, ganti: "" } })}
          atas={[...new Set([hariDari(dipilih.iso), tarikhPenuh(dipilih.iso), dipilih.slot.waktu, labelKelas({ ...dipilih.slot, ganti: "" })].filter(x => x && x !== butiran({ ...dipilih, slot: { ...dipilih.slot, ganti: "" } }).tajuk))].join(", ")}
          semuaPenceramah={penceramah} penceramahList={aktif.filter(p => p.nama !== dipilih.slot.penceramah)} posterSedia={!menjana}
          onStatus={v => ubahSlot(pilih.rekodId, pilih.slotId, s => { terapStatus(s, v, sudahBerlangsung(s, dipilih.iso, masaSlot(s, { data: rekodPilih.data, pengisian: pengisianSlot(s, aktif), ...masa }), sekarangMalaysia())) })}
          onSebab={v => ubahSlot(pilih.rekodId, pilih.slotId, s => { if (s.ditangguhJadual) s.ganti = v })}
          onGanti={v => ubahSlot(pilih.rekodId, pilih.slotId, s => { terapGanti(s, v, aktif) })}
          pilihanPengisian={pilihanPengisianGanti(dipilih.slot, aktif)} onPengisianGanti={v => ubahSlot(pilih.rekodId, pilih.slotId, s => { s.pengisianGanti = v })}
          pilihanProgram={pilihanProgramGanti(dipilih.slot, senaraiProgram)} onProgramGanti={v => ubahSlot(pilih.rekodId, pilih.slotId, s => { terapProgramGanti(s, v, aktif) })}
          onPoster={posterBagi(dipilih) ? () => janaPoster(dipilih) : null} posterLabel={LABEL_POSTER[posterBagi(dipilih)]}
          onSerahan={() => bukaBulan(pilih.rekodId, { slotId: pilih.slotId, jenis: "serahan" })}
          onUbah={() => bukaBulan(pilih.rekodId, { slotId: pilih.slotId })}
          onTutup={() => setPilih(null)} />
      )}
      {bukaLog && <LogPerubahan onTutup={() => { setBukaLog(false); setBilLog(0) }} />}
      {bukaSalinan && <SalinanData onTutup={() => setBukaSalinan(false)} onSiap={() => setSalinan(salinanTerakhir())} />}
      <PosterProgram poster={poster} onTutup={() => setPoster(null)} />
      </div>
    </div>
  )
}

/** Slot terkini bagi pilihan helaian (dibaca semula setiap render supaya status sentiasa betul). */
function susunSatu(rekod, pilih) {
  const slot = rekod.data.minggu?.[pilih.mIdx]?.slots?.find(s => s.id === pilih.slotId)
  return slot ? { slot, rekodId: rekod.id, mIdx: pilih.mIdx, iso: pilih.iso } : null
}
