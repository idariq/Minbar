import { useState, useEffect, useRef } from "react"
import { SkeSenarai } from "../components/ui/Ske.jsx"
import BarTajuk from "../components/layout/BarTajuk.jsx"
import { supabase } from "../supabase.js"
import { tukarNamaDalamBulan, tukarNamaDalamTemplat } from "../biro/namaPenceramah.js"
import { sekarangMalaysia } from "../biro/waktuSolat.js"
import { simpanBulan, versiTerkini } from "../simpanBulan.js"
import { useUi } from "../context/UiContext.jsx"
import { useTheme } from "../context/ThemeContext.jsx"
import { janaPosterId as janaPosterIdImpl } from "../biro/jana/poster.js"
import { janaKadPenceramah as janaKadPenceramahImpl } from "../biro/jana/kadPenceramah.js"
import { janaLaporanPDF as janaLaporanPDFImpl } from "../biro/jana/laporanPdf.js"
import { janaJadualCetak as janaJadualCetakImpl } from "../biro/jana/jadualCetak.js"
import { janaJadualWA as janaJadualWAImpl } from "../biro/jana/jadualWa.js"

import { PENCERAMAH_SEDIA_ADA, PENGISIAN_JENIS, KITAB_SEDIA_ADA, WAKTU_MASA_DEFAULT, PROGRAM_MASA_DEFAULT, TEMPLATE_JADUAL, PROGRAM_BUKAN_HELWA } from "../biro/konstanta.js"
import { dataKosong, labelDariBulan } from "../biro/kosong.js"
import { hitungAgihanInfo, pecahBaki, kiraBakiHadapan } from "../biro/agihan.js"
import { formatTarikh, tarikhKeISO } from "../biro/tarikh.js"
import { cariPenceramahDalam, masaSlot, namaSebenar, pengisianSlot, terapHadirAuto } from "../biro/slot.js"
import { segerakBakiLalu } from "../biro/bakiBulan.js"
import SenaraiView from "../biro/views/SenaraiView.jsx"
import RujukanView from "../biro/views/RujukanView.jsx"
import TemplatView from "../biro/views/TemplatView.jsx"
import BulanView from "../biro/views/BulanView.jsx"
import { useKembaliSistem } from "../hooks/useKembaliSistem.js"
import { tanpaHelwa, migrasiTemplat, susunTemplat, janaJadualDariTemplate, janaJadualDariBulanLepas, warisanKewangan, terapkanWarisan } from "../biro/templat.js"
import { adaLejar, isninAhad, kiraLejar, terapkanLejar, bakiBawaHadapan } from "../biro/lejar.js"

export default function BiroPendidikan({ daftarPenjaga, buka, onBukaDiguna }) {
  const { C } = useTheme()
  const statusWarna = { "Hadir": C.green, "Ganti": C.primary, "Tangguh": C.warning, "": C.txtMuted }
  const waktuWarna = { Subuh: C.blueLt, Duha: C.warningLt, Asar: C.orangeLt, Jumaat: C.greenLt, Maghrib: C.dangerLt, Isyak: C.purpleLt }
  const waktuText = { Subuh: C.primaryDk, Duha: C.warning, Asar: C.orange, Jumaat: C.green, Maghrib: C.danger, Isyak: C.purple }
  const [view, setView] = useState(buka?.view || "senarai")
  const [bulanList, setBulanList] = useState([])
  const [bulanAktif, setBulanAktif] = useState(null)
  const [data, setData] = useState(null)
  const [penceramahList, setPenceramahList] = useState([])
  const [semPenceramah, setSemPenceramah] = useState([])
  const [loading, setLoading] = useState(true)
  const [simpanLoading, setSimpanLoading] = useState(false)
  const [cetakLoading, setCetakLoading] = useState(false)
  const [waLoading, setWaLoading] = useState(false)
  const [praState, setPraState] = useState(null)
  const [laporanLoading, setLaporanLoading] = useState(false)
  const [praLaporanState, setPraLaporanState] = useState(null)
  const [adaUbah, setAdaUbah] = useState(false)
  const [mingguBuka, setMingguBuka] = useState({})
  const [expandSlot, setExpandSlot] = useState(null)
  const [menuSlot, setMenuSlot] = useState(null)
  const [padamKonfirmSlot, setPadamKonfirmSlot] = useState(null)
  const [modalBulanBaru, setModalBulanBaru] = useState(false)
  const [modalPenceramah, setModalPenceramah] = useState(false)
  const [formBulan, setFormBulan] = useState({ bulan: "", kaedah: "template" })
  const [penceramahBaru, setPenceramahBaru] = useState("")
  const [editPenceramah, setEditPenceramah] = useState(null)
  const [konfirmasiPadam, setKonfirmasiPadam] = useState(null)
  const [menuBulan, setMenuBulan] = useState(null)
  const [tab, setTab] = useState("jadual")
  const [notisAutoJana, setNotisAutoJana] = useState(null)
  const [senaraiPengisian, setSenaraiPengisian] = useState([])
  const [senaraiKitab, setSenaraiKitab] = useState([])
  const [inputSenarai, setInputSenarai] = useState({ pengisian: "", kitab: "" })
  const [editSenarai, setEditSenarai] = useState(null)
  const [tabRujukan, setTabRujukan] = useState("penceramah")
  const [templatData, setTemplatData] = useState(() => {
    try { const s = localStorage.getItem("alc_biro_templat"); return migrasiTemplat(s ? JSON.parse(s) : TEMPLATE_JADUAL.map(g => ({ ...g, minggu: g.minggu.map(m => ({ ...m })) }))) }
    catch { return migrasiTemplat(TEMPLATE_JADUAL.map(g => ({ ...g, minggu: g.minggu.map(m => ({ ...m })) }))) }
  })
  const [templatUbah, setTemplatUbah] = useState(false)
  const [masaWaktu, setMasaWaktu] = useState(() => {
    try { const s = localStorage.getItem("alc_biro_masa_waktu"); return { ...WAKTU_MASA_DEFAULT, ...(s ? JSON.parse(s) : {}) } }
    catch { return { ...WAKTU_MASA_DEFAULT } }
  })
  const [masaProgram, setMasaProgram] = useState(() => {
    try { const s = localStorage.getItem("alc_biro_masa_program"); return { ...PROGRAM_MASA_DEFAULT, ...(s ? JSON.parse(s) : {}) } }
    catch { return { ...PROGRAM_MASA_DEFAULT } }
  })
  const [programBaruNama, setProgramBaruNama] = useState("")
  const [modalTetapanMasa, setModalTetapanMasa] = useState(false)
  const [gambarUploadLoading, setGambarUploadLoading] = useState(null)
  const [bendahariLink, setBendahariLink] = useState("")
  const [salinLink, setSalinLink] = useState(false)
  const [pratontonBendahari, setPratontonBendahari] = useState(false)
  const [pratontonPoster, setPratontonPoster] = useState(null)
  const [showSenaraiKad, setShowSenaraiKad] = useState(false)
  const [hariPilih, setHariPilih] = useState("")  // ISO: hari (dan minggu) yang dipapar dalam Jadual
  const [helai, setHelai] = useState(null)        // helaian terbuka dalam Jadual: { jenis: "slot" | "borang" | "kongsi", slotId? }
  const [templatExpandGrup, setTemplatExpandGrup] = useState({})
  const [templFormGrup, setTemplFormGrup] = useState({ hari: "Isnin", waktu: "Maghrib" })
  const [templTunjukFormGrup, setTemplTunjukFormGrup] = useState(false)
  const autoJanaRan = useRef(false)
  const [statusSimpan, setStatusSimpan] = useState(null) // null | { jenis: "ralat" | "konflik", mesej? }
  const { notis, sahkan } = useUi()
  const dataRef = useRef(null)    // data terkini (elak closure lapuk semasa simpan)
  const bulanRef = useRef(null)   // rekod bulan aktif + versi dikemas_pada terkini
  const simpanRef = useRef(false) // sedang menyimpan?
  useEffect(() => { dataRef.current = data }, [data])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { muatSemua() }, [])

  // Daftar penjaga kepada shell (App): tekan tab bar bawah → simpan / sahkan perubahan belum simpan dahulu
  useEffect(() => { daftarPenjaga?.(sebelumTukarTab) })
  useEffect(() => () => daftarPenjaga?.(null), [daftarPenjaga])

  // Mula: terus buka jadual bulan ini, atau bulan/skrin yang diminta oleh halaman lain (`buka`)
  const mulaRef = useRef(false)
  const [mulaSiap, setMulaSiap] = useState(false)
  useEffect(() => {
    if (loading || mulaRef.current) return
    mulaRef.current = true
    const ini = sekarangMalaysia().iso.slice(0, 7)
    // bulanList disusun terbaharu dahulu: bulan ini, atau bulan lepas terdekat, atau yang terawal
    const rekod = bulanList.find(b => b.id === buka?.id) || bulanList.find(b => b.bulan <= ini) || bulanList[bulanList.length - 1]
    if (rekod) bukaBulan(rekod, buka).finally(() => setMulaSiap(true))
    onBukaDiguna?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading])

  // Auto-simpan ke localStorage bila senarai berubah (mod tempatan sahaja)
  useEffect(() => {
    if (!senaraiPengisian.length && !senaraiKitab.length) return
    if (senaraiPengisian.some(x => isLocalId(x.id)) || senaraiKitab.some(x => isLocalId(x.id))) {
      localStorage.setItem("biro_senarai_local", JSON.stringify([...senaraiPengisian, ...senaraiKitab]))
    }
  }, [senaraiPengisian, senaraiKitab])

  // Auto-fetch senarai dari DB bila view rujukan dibuka (jika masih dalam mod tempatan)
  useEffect(() => {
    if (view !== "rujukan") return
    if (!senaraiPengisian.some(x => x.id?.startsWith("_L_"))) return
    supabase.from("biro_senarai").select("*").order("nilai").then(({ data: s }) => {
      if (s !== null) muatSenarai(s)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view])

  // Simpan bulan aktif. Selamat daripada: (1) ralat rangkaian/sesi — kekal "belum simpan" + sepanduk,
  // (2) edit semasa simpan sedang berjalan — ulang sehingga data terkini tersimpan,
  // (3) orang lain sudah menyimpan bulan sama — berhenti & tanya (bukan timpa senyap).
  // Mengembalikan true bila semua perubahan sudah tersimpan, false bila gagal/konflik.
  async function simpanSekarang() {
    if (simpanRef.current || !bulanRef.current) return false
    simpanRef.current = true
    setSimpanLoading(true)
    try {
      for (;;) {
        const snap = dataRef.current
        const r = await simpanBulan("biro_bulan", bulanRef.current, snap)
        if (!r.ok) { setStatusSimpan(r); return false }
        bulanRef.current = { ...bulanRef.current, dikemas_pada: r.dikemas_pada }
        setBulanAktif(bulanRef.current)
        setStatusSimpan(null)
        if (dataRef.current === snap) { setAdaUbah(false); return true }
      }
    } catch (e) {
      setStatusSimpan({ jenis: "ralat", mesej: e?.message })
      return false
    } finally {
      simpanRef.current = false
      setSimpanLoading(false)
    }
  }

  // Auto-save 1.5s selepas sebarang perubahan (berhenti bila ada ralat/konflik sehingga pengguna bertindak atau mengedit semula)
  useEffect(() => {
    if (!adaUbah || !bulanAktif?.id || statusSimpan) return
    const t = setTimeout(simpanSekarang, 1500)
    return () => clearTimeout(t)
  }, [data, adaUbah, bulanAktif?.id, statusSimpan])

  // Amaran sebelum tutup tab bila ada perubahan belum tersimpan
  useEffect(() => {
    if (!adaUbah) return
    const h = (e) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", h)
    return () => window.removeEventListener("beforeunload", h)
  }, [adaUbah])

  // Simpan perubahan tertunggak sebelum meninggalkan bulan (auto-simpan 1.5s belum tentu sempat);
  // jika gagal/konflik, tanya sebelum membuang. Mengembalikan false jika pengguna mahu kekal.
  async function simpanDahulu() {
    if (!adaUbah) return true
    for (let i = 0; simpanRef.current && i < 50; i++) await new Promise(r => setTimeout(r, 100)) // tunggu simpan yang sedang berjalan
    if (await simpanSekarang()) return true
    const ya = await sahkan({ tajuk: "Perubahan belum disimpan", mesej: "Perubahan terakhir gagal disimpan. Keluar dan buang perubahan itu?", labelYa: "Buang & keluar", bahaya: true })
    if (ya) { setStatusSimpan(null); setAdaUbah(false) }
    return ya
  }
  async function tukarBulan(rekod, sasaran) {
    if (await simpanDahulu()) await bukaBulan(rekod, sasaran)
  }
  /** Bulan bersebelahan dalam senarai (arah −1 / +1), atau undefined. */
  function bulanSebelah(arah) {
    const i = bulanList.findIndex(b => b.id === bulanAktif?.id)
    return i < 0 ? undefined : bulanList[i - arah] // senarai: terbaharu dahulu
  }
  const keAkar = () => { setTab("jadual"); setView(dataRef.current ? "bulan" : "senarai") }
  async function kembaliTemplat() {
    if (templatUbah && !(await sahkan({ tajuk: "Tutup tanpa simpan?", mesej: "Templat ada perubahan belum disimpan. Tutup tanpa simpan?", labelYa: "Tutup", bahaya: true }))) return false
    keAkar()
  }
  function kembaliDalam() {
    if (view === "templat") return kembaliTemplat()
    keAkar()
  }
  async function sebelumTukarTab(tabSama) {
    if (view === "templat" && (await kembaliTemplat()) === false) return false
    if (!tabSama) return simpanDahulu()
    const kini = sekarangMalaysia().iso // tekan "Jadual" sekali lagi = pulang ke jadual, pada hari ini
    if (bulanAktif && kini.startsWith(bulanAktif.bulan)) setHariPilih(kini)
    keAkar()
  }
  useKembaliSistem(pratontonPoster, () => setPratontonPoster(null))
  useKembaliSistem(!!praState, () => setPraState(null))
  useKembaliSistem(!!praLaporanState, () => setPraLaporanState(null))
  useKembaliSistem(pratontonBendahari, () => setPratontonBendahari(false))
  useKembaliSistem(view === "bulan" ? tab !== "jadual" : view !== "senarai" || !!data, kembaliDalam)

  async function muatSemulaBulanAktif() {
    const rekod = bulanRef.current
    setStatusSimpan(null)
    setAdaUbah(false)
    if (rekod) await bukaBulan(rekod, { hari: hariPilih, tab })
  }

  async function timpaDenganVersiSaya() {
    const rekod = bulanRef.current
    if (!rekod) return
    const v = await versiTerkini("biro_bulan", rekod.id)
    bulanRef.current = { ...rekod, dikemas_pada: v }
    setStatusSimpan(null)
    simpanSekarang()
  }

  // ── Tetapan Biro dikongsi (templat, masa waktu, masa program) dalam jadual `tetapan` ──
  // Jika migration 00000012 belum dijalankan, lajur tiada → jatuh balik ke bendahari_token sahaja + localStorage.
  async function muatTetapanBiro() {
    const penuh = await supabase.from("tetapan").select("bendahari_token,templat_jadual,masa_waktu,masa_program").maybeSingle()
    if (!penuh.error) return { data: { ...penuh.data, _dbSedia: true } }
    const asas = await supabase.from("tetapan").select("bendahari_token").maybeSingle()
    return { data: { ...asas.data, _dbSedia: false } }
  }
  // Terapkan nilai DB ke state. Jika DB masih kosong tetapi peranti ini ada nilai lama dalam localStorage,
  // hantar sekali ke DB (migrasi automatik) supaya peranti lain turut menerimanya. Mengembalikan templat semasa.
  function terapkanTetapanBiro(t) {
    const bacaLocal = kunci => { try { const x = localStorage.getItem(kunci); return x ? JSON.parse(x) : null } catch { return null } }
    const naik = {}
    let templat = t?.templat_jadual
    if (Array.isArray(templat) && templat.length) { templat = migrasiTemplat(templat); setTemplatData(templat); setTemplatUbah(false) }
    else {
      const lokal = bacaLocal("alc_biro_templat")
      templat = migrasiTemplat(lokal || TEMPLATE_JADUAL.map(g => ({ ...g, minggu: g.minggu.map(m => ({ ...m })) })))
      if (lokal && t?._dbSedia) naik.templat_jadual = lokal
    }
    const terapkanMasa = (nilaiDb, kunci, lalai, setter, lajur) => {
      if (nilaiDb && typeof nilaiDb === "object") { setter({ ...lalai, ...nilaiDb }); return }
      const lokal = bacaLocal(kunci)
      if (lokal) { setter({ ...lalai, ...lokal }); if (t?._dbSedia) naik[lajur] = lokal }
    }
    terapkanMasa(t?.masa_waktu, "alc_biro_masa_waktu", WAKTU_MASA_DEFAULT, setMasaWaktu, "masa_waktu")
    terapkanMasa(t?.masa_program, "alc_biro_masa_program", PROGRAM_MASA_DEFAULT, setMasaProgram, "masa_program")
    if (Object.keys(naik).length) simpanTetapanBiro(naik)
    return templat
  }
  // Tulis ke DB (jadual `tetapan` baris tunggal). Mengembalikan true jika berjaya.
  async function simpanTetapanBiro(patch) {
    const { data: ada, error: e0 } = await supabase.from("tetapan").select("id").maybeSingle()
    if (e0) { notis("Gagal menyimpan tetapan: " + e0.message); return false }
    const { error } = ada
      ? await supabase.from("tetapan").update(patch).eq("id", true)
      : await supabase.from("tetapan").insert({ id: true, ...patch })
    if (error) {
      notis(/column|schema cache/i.test(error.message) ? "Tetapan belum boleh dikongsi — jalankan migration 00000012_tetapan_biro.sql dahulu." : "Gagal menyimpan tetapan: " + error.message)
      return false
    }
    return true
  }
  // Masa waktu/program berubah setiap ketukan kekunci → tunda tulis DB 700ms
  const masaTimer = useRef({})
  function jadualSimpanMasa(lajur, kunci, nilai) {
    try { localStorage.setItem(kunci, JSON.stringify(nilai)) } catch { /* abaikan */ }
    clearTimeout(masaTimer.current[lajur])
    masaTimer.current[lajur] = setTimeout(() => { simpanTetapanBiro({ [lajur]: nilai }) }, 700)
  }

  async function muatSemua() {
    setLoading(true)
    const [{ data: b, error: ralatB }, { data: p }, { data: s }, { data: tetapan }] = await Promise.all([
      supabase.from("biro_bulan").select("id,bulan,label,dikemas_pada").order("bulan", { ascending: false }),
      supabase.from("biro_penceramah").select("*").order("nama"),
      supabase.from("biro_senarai").select("*").order("nilai"),
      muatTetapanBiro(),
    ])
    if (ralatB) notis("Gagal memuat senarai bulan: " + ralatB.message)
    if (tetapan?.bendahari_token) setBendahariLink(`${window.location.origin}/?bendahari=${tetapan.bendahari_token}`)
    const templatSemasa = terapkanTetapanBiro(tetapan)
    let senaraiBulan = b || []
    setBulanList(senaraiBulan)
    setSemPenceramah(p || [])
    setPenceramahList((p || []).filter(x => x.aktif))
    await muatSenarai(s)

    if (!autoJanaRan.current) {
      autoJanaRan.current = true
      const today = new Date()
      if (today.getDate() >= 27) {
        const nextDate = new Date(today.getFullYear(), today.getMonth() + 1, 1)
        const nextYYYYMM = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`
        const sudahAda = senaraiBulan.some(x => x.bulan === nextYYYYMM)
        if (!sudahAda) {
          const warisan = await muatWarisanKewangan(nextYYYYMM, senaraiBulan)
          const newData = terapkanLejar(terapkanWarisan(janaJadualDariTemplate(nextYYYYMM, templatSemasa), warisan), warisan)
          const lbl = labelDariBulan(nextYYYYMM)
          const { error: ralatJana } = await supabase.from("biro_bulan").insert({ bulan: nextYYYYMM, label: lbl, data: newData })
          // 23505 = bulan itu sudah dijana serentak oleh pengguna lain — bukan ralat sebenar
          if (ralatJana && ralatJana.code !== "23505") {
            notis("Jadual bulan depan gagal dijana automatik: " + ralatJana.message)
          } else {
            const { data: b2 } = await supabase.from("biro_bulan").select("id,bulan,label,dikemas_pada").order("bulan", { ascending: false })
            setBulanList(b2 || [])
            if (!ralatJana) {
              setNotisAutoJana(lbl)
              setTimeout(() => setNotisAutoJana(null), 6000)
            }
          }
        }
      }
    }

    setLoading(false)
  }

  // `sasaran` (pilihan): { tab, slotId, view, masa, hari, posisi: "akhir" } — terus ke tab/slot/skrin/minggu itu
  async function bukaBulan(rekod, sasaran) {
    setLoading(true)
    const { data: d, error: ralatBuka } = await supabase.from("biro_bulan").select("*").eq("id", rekod.id).single()
    if (ralatBuka || !d) {
      notis("Gagal membuka bulan: " + (ralatBuka?.message || "tidak ditemui"))
      setLoading(false)
      return
    }
    let bulanSemasa = d
    let anjakGagal = false
    // Migrasi format lama (agihan per-minggu) ke format baru (agihan array di root)
    let dataFinal = d.data
    if (!Array.isArray(dataFinal.agihan)) {
      const jumlahLama = (dataFinal.minggu || []).reduce((a, m) => a + (m.agihan || 0), 0)
      dataFinal = {
        ...dataFinal,
        agihan: jumlahLama > 0 ? [{ id: crypto.randomUUID(), tarikh: "", jumlah: jumlahLama }] : []
      }
    }
    // Majlis Yasin / Kelas Pegawai bukan kuliah muslimat: buang tanda HELWA yang tersalah (data lama) & simpan
    const _ubahHelwa = (dataFinal.minggu || []).some(m => (m.slots || []).some(s => s.muslimat && PROGRAM_BUKAN_HELWA.includes(s.jenisProgram)))
    if (_ubahHelwa) {
      dataFinal = { ...dataFinal, minggu: dataFinal.minggu.map(m => ({ ...m, slots: m.slots.map(s => s.muslimat && PROGRAM_BUKAN_HELWA.includes(s.jenisProgram) ? { ...s, ...tanpaHelwa() } : s) })) }
      const r = await simpanBulan("biro_bulan", d, dataFinal)
      if (r.ok) bulanSemasa = { ...d, dikemas_pada: r.dikemas_pada }
      else anjakGagal = true
    }
    // Auto-anjak baki ke bulan ini: kira dari bulan sebelum (Subuh tangguh hujung bulan + lebihan agihan).
    // "Baki Subuh" jadi sumber utama automatik supaya Subuh tangguh akhir bulan lalu masuk Subuh Ahad pertama.
    try {
      const prevRekod = (bulanList || [])
        .filter(x => x.bulan && d.bulan && x.bulan < d.bulan)
        .sort((a, b) => b.bulan.localeCompare(a.bulan))[0]
      if (prevRekod) {
        const { data: prev } = await supabase.from("biro_bulan").select("data,bulan").eq("id", prevRekod.id).single()
        const segerak = segerakBakiLalu(dataFinal, prev)
        if (segerak !== dataFinal) {
          dataFinal = segerak
          const r = await simpanBulan("biro_bulan", bulanSemasa, dataFinal)
          if (r.ok) bulanSemasa = { ...d, dikemas_pada: r.dikemas_pada }
          else anjakGagal = true
        }
      }
    } catch { /* abaikan ralat auto-anjak — jangan halang buka bulan */ }
    bulanRef.current = bulanSemasa
    dataRef.current = dataFinal
    setBulanAktif(bulanSemasa)
    setData(dataFinal)
    setStatusSimpan(null)
    const _hariIni = new Date().toISOString().slice(0, 10)
    const _bulanYM = d.bulan || ""
    let _mingguIdx = 0
    if (dataFinal.minggu?.length) {
      const _found = dataFinal.minggu.findIndex(m =>
        m.slots.some(s => { const iso = tarikhKeISO(s.tarikh, _bulanYM); return iso && iso >= _hariIni })
      )
      _mingguIdx = _found >= 0 ? _found : dataFinal.minggu.length - 1
    }
    const slotId = sasaran?.slotId
    const _kini = sekarangMalaysia().iso
    const _slotIso = slotId && tarikhKeISO(dataFinal.minggu.flatMap(m => m.slots).find(s => s.id === slotId)?.tarikh, _bulanYM)
    const _akhir = `${_bulanYM}-${String(new Date(+_bulanYM.slice(0, 4), +_bulanYM.slice(5), 0).getDate()).padStart(2, "0")}`
    const _mula = `${_bulanYM}-01`
    setHariPilih((_slotIso && _slotIso.startsWith(_bulanYM) && _slotIso) || sasaran?.hari
      || (sasaran?.posisi === "akhir" ? [isninAhad(_akhir).isnin, _mula].sort()[1] : _kini.startsWith(_bulanYM) ? _kini : _mula))
    setHelai(slotId ? { jenis: "borang", slotId } : null)
    if (sasaran?.masa) setModalTetapanMasa(true)
    setMingguBuka({ [_mingguIdx]: true })
    setAdaUbah(anjakGagal) // anjakan baki gagal disimpan → cuba semula melalui auto-simpan
    setExpandSlot(null)
    setTab(sasaran?.tab || "jadual")
    setView(sasaran?.view || "bulan")
    setLoading(false)
  }

  function kemas(fn) {
    setData(prev => {
      const next = JSON.parse(JSON.stringify(prev))
      fn(next)
      return next
    })
    setAdaUbah(true)
    setStatusSimpan(s => (s?.jenis === "ralat" ? null : s)) // edit baharu → cuba simpan semula
  }

  function kemasSlot(mIdx, id, field, val) {
    kemas(d => { const s = d.minggu[mIdx].slots.find(s => s.id === id); if (s) s[field] = val })
  }

  function kemasMasaWaktu(waktu, val) {
    setMasaWaktu(prev => {
      const next = { ...prev, [waktu]: val }
      jadualSimpanMasa("masa_waktu", "alc_biro_masa_waktu", next)
      return next
    })
  }

  function kemasMasaProgram(nama, val) {
    setMasaProgram(prev => {
      const next = { ...prev, [nama]: val }
      jadualSimpanMasa("masa_program", "alc_biro_masa_program", next)
      return next
    })
  }
  function kemasSemulaMasaWaktu() {
    setMasaWaktu({ ...WAKTU_MASA_DEFAULT })
    try { localStorage.removeItem("alc_biro_masa_waktu") } catch { /* abaikan */ }
    clearTimeout(masaTimer.current.masa_waktu)
    simpanTetapanBiro({ masa_waktu: null })
  }
  function kemasSemulaMasaProgram() {
    setMasaProgram({ ...PROGRAM_MASA_DEFAULT })
    try { localStorage.removeItem("alc_biro_masa_program") } catch { /* abaikan */ }
    clearTimeout(masaTimer.current.masa_program)
    simpanTetapanBiro({ masa_program: null })
  }
  function buangMasaProgram(nama) {
    setMasaProgram(prev => {
      const next = { ...prev }; delete next[nama]
      jadualSimpanMasa("masa_program", "alc_biro_masa_program", next)
      return next
    })
  }
  function tambahMasaProgram() {
    const nama = programBaruNama.trim()
    if (!nama || masaProgram[nama] != null) return
    kemasMasaProgram(nama, "")
    setProgramBaruNama("")
  }

  function getMasaSlot(slot) {
    return masaSlot(slot, { data, pengisian: getPengisian(slot), masaWaktu, masaProgram })
  }

  // Hadir automatik: slot yang masanya sudah lepas (2 jam selepas masuk waktu solat Muar; Duha & kelas HELWA = masa tamat slot)
  // dan masih tiada status (bukan Ganti/Tangguh) ditanda Hadir (auto). Dijalankan bila bulan dibuka & setiap 5 minit.
  const hadirAutoRef = useRef(null)
  hadirAutoRef.current = () => {
    if (!data || !bulanAktif) return
    const sekarang = sekarangMalaysia()
    const n = terapHadirAuto(structuredClone(data), bulanAktif.bulan, getMasaSlot, sekarang)
    if (!n) return
    kemas(d => { terapHadirAuto(d, bulanAktif.bulan, getMasaSlot, sekarang) })
    notis(`${n} slot ditanda Hadir secara automatik (masa sudah lepas). Semak jika ada yang Ganti atau Tangguh.`, "ok")
  }
  useEffect(() => {
    if (view !== "bulan" || !bulanAktif?.id) return undefined
    hadirAutoRef.current?.()
    const t = setInterval(() => hadirAutoRef.current?.(), 5 * 60 * 1000)
    return () => clearInterval(t)
  }, [view, bulanAktif?.id])

  function autoAnjakan() {
    kemas(d => {
      const _pbA = pecahBaki(d.bakiLalu)
      const bakiLaluTotal = _pbA.selainTotal // hanya Selain Subuh extend bajet agihan berurutan
      const agihanArr = d.agihan || []
      if (!agihanArr.length) return

      // Kumpul semua slot eligible, sort by tarikh
      // programRasmi dimasukkan walaupun kadar=0 supaya ia menjadi sasaran anjakan
      const flatAll = []
      d.minggu.forEach(m => {
        m.slots.forEach(s => {
          if ((!s.kadar && !s.programRasmi) || s.muslimat || s.ditangguhJadual) return
          flatAll.push({ s, iso: tarikhKeISO(s.tarikh, bulanAktif?.bulan) || "z" })
        })
      })
      flatAll.sort((a, b) => a.iso.localeCompare(b.iso))
      // Kecualikan slot Subuh earmark supaya agihan tidak bayar berganda (programRasmi dikecualikan dari earmark)
      const _earmarkSubuhAutoA = new Set(
        flatAll.filter(e => e.s.waktu === "Subuh" && !e.s.programRasmi).slice(0, _pbA.subuhSlot).map(e => e.s.id)
      )
      const flat = flatAll.filter(e => !_earmarkSubuhAutoA.has(e.s.id))

      // Bersih anjakan lama
      d.minggu.forEach(m => m.slots.forEach(s => { s.anjakanKe = ""; s.anjakanDari = "" }))

      let cursor = 0 // mula indeks dalam flat untuk setiap period
      for (let p = 0; p < agihanArr.length; p++) {
        const budget = (agihanArr[p].jumlah || 0) + (p === 0 ? bakiLaluTotal : 0)
        if (!budget || cursor >= flat.length) continue

        // Cari natural end period ini (kumulatif ≤ budget, berhenti sebelum slot programRasmi)
        let kum = 0, idxAkhir = cursor - 1
        for (let i = cursor; i < flat.length; i++) {
          if (flat[i].s.programRasmi) break // programRasmi tidak dikira dalam bajet — jadi sempadan semula jadi
          const kos = (flat[i].s.kadar || 0) + (flat[i].s.sarapan || 0)
          if (kum + kos <= budget) { kum += kos; idxAkhir = i } else break
        }
        if (idxAkhir < cursor) continue // budget tak cukup satu slot pun

        // Pisah tangguh (Tiada Pengganti) dalam period: Subuh vs bukan-Subuh
        const tangguhSubuh = [], tangguhLain = []
        for (let i = cursor; i <= idxAkhir; i++) {
          const s = flat[i].s
          if (s.status !== "Tangguh" || s.ganti !== "Tiada Pengganti") continue
          if (s.waktu === "Subuh") tangguhSubuh.push(s)
          else tangguhLain.push(s)
        }

        // Bukan-Subuh: anjak ke slot kronologi seterusnya selepas natural end
        let extCursor = idxAkhir + 1
        for (const ts of tangguhLain) {
          if (extCursor >= flat.length) break
          const cs = flat[extCursor].s
          ts.anjakanKe = `${formatTarikh(cs.tarikh)} ${cs.hari} ${cs.waktu}`
          cs.anjakanDari = `${formatTarikh(ts.tarikh)} ${ts.hari} ${ts.waktu}`
          extCursor++
        }

        // Subuh: anjak ke slot SUBUH seterusnya selepas natural end
        let subuhCari = idxAkhir + 1
        for (const ts of tangguhSubuh) {
          for (let j = subuhCari; j < flat.length; j++) {
            if (flat[j].s.waktu === "Subuh") {
              const cs = flat[j].s
              ts.anjakanKe = `${formatTarikh(cs.tarikh)} ${cs.hari} ${cs.waktu}`
              cs.anjakanDari = `${formatTarikh(ts.tarikh)} ${ts.hari} ${ts.waktu}`
              subuhCari = j + 1
              break
            }
          }
        }

        // Cursor period seterusnya: selepas semua extension, langkau slot programRasmi di hadapan
        cursor = extCursor
        while (cursor < flat.length && flat[cursor].s.programRasmi) cursor++
      }
    })
  }

  // Agihan & kadar baki lalu bulan lepas diwarisi bulan baharu (tak perlu ditaip semula setiap bulan)
  async function muatWarisanKewangan(yyyymm, senarai) {
    const lepas = (senarai || []).filter(x => x.bulan < yyyymm).sort((a, b) => b.bulan.localeCompare(a.bulan))[0]
    if (!lepas) return null
    const { data: rek, error } = await supabase.from("biro_bulan").select("data,bulan").eq("id", lepas.id).single()
    if (error || !rek?.data) return null
    // bukaan = baki (RM, boleh negatif = tuntutan) yang dibawa ke bulan baharu untuk lejar tunai
    return { ...warisanKewangan(rek.data), bukaan: bakiBawaHadapan(rek.data, rek.bulan, kiraBakiHadapan) }
  }

  async function buatBulanBaru() {
    if (!formBulan.bulan || !(await simpanDahulu())) return
    setSimpanLoading(true)
    let newData
    if (formBulan.kaedah === "salin") {
      const lepas = (bulanList || []).filter(x => x.bulan < formBulan.bulan).sort((a, b) => b.bulan.localeCompare(a.bulan))[0]
      if (!lepas) { setSimpanLoading(false); notis("Tiada bulan sebelum ini untuk disalin."); return }
      const { data: rek, error: ralatLepas } = await supabase.from("biro_bulan").select("data,bulan").eq("id", lepas.id).single()
      if (ralatLepas || !rek?.data) { setSimpanLoading(false); notis("Gagal membaca bulan lepas: " + (ralatLepas?.message || "tiada data")); return }
      newData = janaJadualDariBulanLepas(formBulan.bulan, rek.data, rek.bulan)
    } else {
      newData = formBulan.kaedah === "template" ? janaJadualDariTemplate(formBulan.bulan, templatData) : dataKosong(formBulan.bulan)
    }
    const warisan = await muatWarisanKewangan(formBulan.bulan, bulanList)
    newData = terapkanLejar(terapkanWarisan(newData, warisan), warisan)
    const { data: baru, error } = await supabase.from("biro_bulan")
      .insert({ bulan: formBulan.bulan, label: labelDariBulan(formBulan.bulan), data: newData })
      .select().single()
    setSimpanLoading(false)
    if (error) {
      notis(error.code === "23505" ? "Bulan itu sudah wujud." : "Gagal membuat bulan: " + error.message)
      return
    }
    setModalBulanBaru(false)
    setFormBulan({ bulan: "", kaedah: "template" })
    await muatSemua()
    if (baru) bukaBulan(baru)
  }

  async function padamBulan(id) {
    const { error } = await supabase.from("biro_bulan").delete().eq("id", id)
    setKonfirmasiPadam(null)
    if (error) { notis("Gagal memadam bulan: " + error.message); return }
    if (bulanRef.current?.id === id) { // bulan yang sedang dibuka dipadam
      bulanRef.current = null; dataRef.current = null
      setBulanAktif(null); setData(null); setAdaUbah(false); setStatusSimpan(null)
    }
    await muatSemua()
  }

  async function tambahPenceramah() {
    if (!penceramahBaru.trim()) return
    const { data: p, error } = await supabase.from("biro_penceramah").insert({ nama: penceramahBaru.trim(), aktif: true }).select().single()
    if (error) { notis("Gagal tambah: " + error.message); return }
    if (p) {
      const semua = [...semPenceramah, p].sort((a, b) => a.nama.localeCompare(b.nama))
      setSemPenceramah(semua)
      setPenceramahList(semua.filter(x => x.aktif))
      setPenceramahBaru("")
    }
  }

  async function muatPenceramahSediaAda() {
    const namaAda = new Set(semPenceramah.map(p => p.nama))
    const baharu = PENCERAMAH_SEDIA_ADA.filter(n => !namaAda.has(n)).map(nama => ({ nama, aktif: true }))
    if (baharu.length === 0) return
    const { data: hasil, error } = await supabase.from("biro_penceramah").insert(baharu).select()
    if (error) { notis("Gagal import: " + error.message); return }
    if (hasil) {
      const semua = [...semPenceramah, ...hasil].sort((a, b) => a.nama.localeCompare(b.nama))
      setSemPenceramah(semua)
      setPenceramahList(semua.filter(x => x.aktif))
    }
  }

  async function togolPenceramah(id, aktif) {
    const { error } = await supabase.from("biro_penceramah").update({ aktif: !aktif }).eq("id", id)
    if (error) { notis("Gagal menukar status penceramah: " + error.message); return }
    const semua = semPenceramah.map(p => p.id === id ? { ...p, aktif: !aktif } : p)
    setSemPenceramah(semua)
    setPenceramahList(semua.filter(x => x.aktif))
    if (aktif) {
      const nama = semPenceramah.find(p => p.id === id)?.nama
      const n = templatData.reduce((a, g) => a + g.minggu.filter(m => m.penceramah === nama).length, 0)
      if (n) notis(`${nama} dinyahaktifkan, tetapi masih ada ${n} slot dalam Templat. Buka Templat untuk tukar penceramah slot itu.`)
    }
  }

  async function padamPenceramah(id) {
    const { error } = await supabase.from("biro_penceramah").delete().eq("id", id)
    if (error) { notis("Gagal padam: " + error.message); return }
    const semua = semPenceramah.filter(p => p.id !== id)
    setSemPenceramah(semua)
    setPenceramahList(semua.filter(x => x.aktif))
    setEditPenceramah(null)
  }

  async function kemasKiniPenceramah(id, changes) {
    const lama = semPenceramah.find(p => p.id === id)?.nama
    const baru = (changes.nama || "").trim()
    const { error } = await supabase.from("biro_penceramah").update(changes).eq("id", id)
    if (error) { notis("Gagal simpan: " + error.message); return }
    const semua = semPenceramah.map(p => p.id === id ? { ...p, ...changes } : p)
    setSemPenceramah(semua)
    setPenceramahList(semua.filter(x => x.aktif))
    setEditPenceramah(null)
    if (lama && baru && baru !== lama) await rebakNamaPenceramah(id, lama, baru)
  }

  // Selepas nama penceramah ditukar di Rujukan: tawar kemas nama yang sama dalam Templat & semua bulan jadual.
  async function rebakNamaPenceramah(id, lama, baru) {
    const nTmpl = tukarNamaDalamTemplat(templatData, id, lama, baru).n
    const { data: senaraiBulan, error: eb } = await supabase.from("biro_bulan").select("id,bulan,label,data,dikemas_pada")
    if (eb) { notis("Nama ditukar di Rujukan, tetapi gagal menyemak jadual: " + eb.message); return }
    const aktifId = bulanRef.current?.id
    const bulanTerkesan = (senaraiBulan || []).filter(b => tukarNamaDalamBulan(b.data, id, lama, baru).n > 0)
    if (!nTmpl && !bulanTerkesan.length) return
    const ya = await sahkan({
      tajuk: "Kemas nama di jadual juga?",
      mesej: `"${lama}" ditukar kepada "${baru}". Ia masih tertera pada ${nTmpl} slot Templat dan ${bulanTerkesan.length} bulan jadual. Kemas semuanya?`,
      labelYa: "Ya, kemas semua", labelBatal: "Biarkan nama lama",
    })
    if (!ya) return
    let gagal = 0
    if (nTmpl) {
      const { data: tn } = tukarNamaDalamTemplat(templatData, id, lama, baru)
      setTemplatData(tn)
      try { localStorage.setItem("alc_biro_templat", JSON.stringify(tn)) } catch { /* abaikan */ }
      if (!(await simpanTetapanBiro({ templat_jadual: tn }))) { gagal++; setTemplatUbah(true) }
    }
    for (const b of bulanTerkesan) {
      if (b.id === aktifId) { // bulan yang sedang dibuka: kemas dalam memori, simpan automatik
        kemas(d => { Object.assign(d, tukarNamaDalamBulan(d, id, lama, baru).data) })
        continue
      }
      const r = await simpanBulan("biro_bulan", b, tukarNamaDalamBulan(b.data, id, lama, baru).data)
      if (!r.ok) gagal++
    }
    notis(gagal ? `Sebahagian gagal dikemas (${gagal}). Buka bulan itu semula dan cuba tukar nama sekali lagi.` : `Nama dikemas pada Templat dan ${bulanTerkesan.length} bulan jadual.`)
  }

  async function handleGambarUpload(e, penceramahId) {
    const file = e.target.files[0]
    if (!file) return
    setGambarUploadLoading(penceramahId)
    const ext = file.name.split(".").pop().toLowerCase()
    const path = `${penceramahId}.${ext}`
    const { error } = await supabase.storage.from("penceramah").upload(path, file, { upsert: true })
    setGambarUploadLoading(null)
    if (error) { notis("Gagal muat naik: " + error.message); return }
    const { data: { publicUrl } } = supabase.storage.from("penceramah").getPublicUrl(path)
    setEditPenceramah(p => ({ ...p, gambar_url: publicUrl + '?t=' + Date.now() }))
  }

  async function janaPosterId(slot, mingguKe) {
    const pengisian = getPengisian(slot) // tajuk asal kekal walaupun penceramah diganti
    return janaPosterIdImpl({ bulanAktif, data, getMasaSlot, getPengisian: () => pengisian, semPenceramah, setPratontonPoster }, { ...slot, penceramah: namaSebenar(slot) }, mingguKe)
  }

  async function janaKadPenceramah(namaPenceramah) {
    return janaKadPenceramahImpl({ bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster }, namaPenceramah)
  }

  function editPgList(idx, field, value) {
    setEditPenceramah(p => { const list = p.pengisian_list.map((x, i) => i === idx ? { ...x, [field]: value } : x); return { ...p, pengisian_list: list } })
  }
  function removePgList(idx) {
    setEditPenceramah(p => ({ ...p, pengisian_list: p.pengisian_list.filter((_, i) => i !== idx) }))
  }
  function addPgList() {
    setEditPenceramah(p => ({ ...p, pengisian_list: [...p.pengisian_list, { pengisian: "", kitab: "" }] }))
  }
  function editPgKitab(idx, kIdx, value) {
    setEditPenceramah(p => {
      const list = p.pengisian_list.map((x, i) => {
        if (i !== idx) return x
        const arr = Array.isArray(x.kitab) ? [...x.kitab] : [x.kitab || ""]
        arr[kIdx] = value
        return { ...x, kitab: arr }
      })
      return { ...p, pengisian_list: list }
    })
  }
  function addPgKitab(idx) {
    setEditPenceramah(p => {
      const list = p.pengisian_list.map((x, i) => i === idx ? { ...x, kitab: [...(Array.isArray(x.kitab) ? x.kitab : [x.kitab || ""]), ""] } : x)
      return { ...p, pengisian_list: list }
    })
  }
  function removePgKitab(idx, kIdx) {
    setEditPenceramah(p => {
      const list = p.pengisian_list.map((x, i) => {
        if (i !== idx) return x
        const arr = (Array.isArray(x.kitab) ? x.kitab : [x.kitab || ""]).filter((_, ki) => ki !== kIdx)
        return { ...x, kitab: arr.length ? arr : [""] }
      })
      return { ...p, pengisian_list: list }
    })
  }

  // ── Senarai Pengisian & Kitab ──
  // Item dengan ID bermula "_L_" ialah nilai tempatan (jadual DB belum dicipta)
  const isLocalId = id => id?.startsWith("_L_")

  // Cari penceramah dengan nama (sokong perbezaan kecil: titik, spasi berganda)
  const cariPenceramah = nama => cariPenceramahDalam(penceramahList, nama)
  const getPengisian = slot => pengisianSlot(slot, penceramahList)

  async function muatSenarai(rows) {
    if (rows === null) {
      // Cuba muat dari localStorage dahulu
      try {
        const saved = localStorage.getItem("biro_senarai_local")
        if (saved) {
          const parsed = JSON.parse(saved)
          setSenaraiPengisian(parsed.filter(x => x.jenis === "pengisian"))
          setSenaraiKitab(parsed.filter(x => x.jenis === "kitab"))
          return
        }
      } catch { /* abaikan */ }
      // Fallback ke nilai hardcoded
      const lokal = [
        ...PENGISIAN_JENIS.map((nilai, i) => ({ id: `_L_p${i}`, jenis: "pengisian", nilai })),
        ...KITAB_SEDIA_ADA.map((nilai, i) => ({ id: `_L_k${i}`, jenis: "kitab", nilai })),
      ]
      setSenaraiPengisian(lokal.filter(x => x.jenis === "pengisian"))
      setSenaraiKitab(lokal.filter(x => x.jenis === "kitab"))
      return
    }
    let s = rows
    if (s.length === 0) {
      // Jadual wujud tapi kosong — seed terus
      const benih = [
        ...PENGISIAN_JENIS.map(nilai => ({ jenis: "pengisian", nilai })),
        ...KITAB_SEDIA_ADA.map(nilai => ({ jenis: "kitab", nilai })),
      ]
      const { data: hasil } = await supabase.from("biro_senarai").insert(benih).select()
      s = hasil || []
    }
    setSenaraiPengisian(s.filter(x => x.jenis === "pengisian"))
    setSenaraiKitab(s.filter(x => x.jenis === "kitab"))
  }

  async function tambahSenarai(jenis) {
    const nilai = inputSenarai[jenis].trim()
    if (!nilai) return
    const senaraiSemasa = jenis === "pengisian" ? senaraiPengisian : senaraiKitab
    if (senaraiSemasa.some(x => x.nilai.toLowerCase() === nilai.toLowerCase())) { setInputSenarai(p => ({ ...p, [jenis]: "" })); return }
    const modeLokal = senaraiSemasa.some(x => isLocalId(x.id))
    if (modeLokal) {
      const baru = [...senaraiSemasa, { id: `_L_${Date.now()}`, jenis, nilai }].sort((a, b) => a.nilai.localeCompare(b.nilai))
      if (jenis === "pengisian") setSenaraiPengisian(baru); else setSenaraiKitab(baru)
      setInputSenarai(p => ({ ...p, [jenis]: "" }))
      return
    }
    const { data: row, error } = await supabase.from("biro_senarai").insert({ jenis, nilai }).select().single()
    if (error) { notis("Gagal tambah: " + error.message); return }
    const baru = [...senaraiSemasa, row].sort((a, b) => a.nilai.localeCompare(b.nilai))
    if (jenis === "pengisian") setSenaraiPengisian(baru); else setSenaraiKitab(baru)
    setInputSenarai(p => ({ ...p, [jenis]: "" }))
  }

  async function kemasSenarai(id, jenis, nilai) {
    const v = nilai.trim()
    if (!v) return
    const senaraiSemasa = jenis === "pengisian" ? senaraiPengisian : senaraiKitab
    if (!isLocalId(id)) {
      const { error } = await supabase.from("biro_senarai").update({ nilai: v }).eq("id", id)
      if (error) { notis("Gagal kemas kini: " + error.message); return }
    }
    const baru = senaraiSemasa.map(x => x.id === id ? { ...x, nilai: v } : x).sort((a, b) => a.nilai.localeCompare(b.nilai))
    if (jenis === "pengisian") setSenaraiPengisian(baru); else setSenaraiKitab(baru)
    setEditSenarai(null)
  }

  async function padamSenarai(id, jenis) {
    if (!isLocalId(id)) {
      const { error } = await supabase.from("biro_senarai").delete().eq("id", id)
      if (error) { notis("Gagal padam: " + error.message); return }
    }
    const senaraiSemasa = jenis === "pengisian" ? senaraiPengisian : senaraiKitab
    const baru = senaraiSemasa.filter(x => x.id !== id)
    if (jenis === "pengisian") setSenaraiPengisian(baru); else setSenaraiKitab(baru)
  }

  // Financial calcs
  const semuaSlot = (data?.minggu.flatMap(m => m.slots) || []).filter(s => !s.muslimat && !s.ditangguhJadual)
  const _pb = pecahBaki(data?.bakiLalu)
  const modLejar = adaLejar(data)
  const lejar = modLejar ? kiraLejar(data, bulanAktif?.bulan) : null
  const bakiLaluTotal = !data ? 0 : modLejar ? lejar.bukaan : _pb.total       // jumlah penuh — untuk paparan kad & baki akhir
  const bakiBudgetLalu = data ? _pb.selainTotal : 0 // hanya Selain Subuh extend bajet agihan berurutan
  const totalAgihan = modLejar ? lejar.totalTerima : (data?.agihan || []).reduce((a, e) => a + (e.jumlah || 0), 0)
  const eligibleFlat = semuaSlot
    .filter(s => s.kadar > 0 && !s.ditangguhJadual)
    .sort((a, b) => (tarikhKeISO(a.tarikh, bulanAktif?.bulan)||"").localeCompare(tarikhKeISO(b.tarikh, bulanAktif?.bulan)||""))
  // Kecualikan slot Subuh earmark dari jujukan supaya agihan tidak "bayar berganda"
  const _earmarkSubuhFlat = (() => {
    if (!data || _pb.subuhSlot <= 0) return new Set()
    const sorted = eligibleFlat.filter(s => s.waktu === "Subuh")
    return new Set(sorted.slice(0, _pb.subuhSlot).map(s => s.id))
  })()
  // Tangguh + Tiada Pengganti tak pernah dibayar — jangan biar ia makan bajet agihan
  const eligibleFlatForSeq = eligibleFlat.filter(s => !_earmarkSubuhFlat.has(s.id) && !(s.status === "Tangguh" && s.ganti === "Tiada Pengganti"))
  const { permulaan: slotPermulaan } = data ? hitungAgihanInfo(data.agihan || [], eligibleFlatForSeq, bakiBudgetLalu) : { permulaan: [] }
  const totalDibayar = semuaSlot.reduce((a, s) => s.sebenar ? a + (s.kadar || 0) + (s.sarapan || 0) : a, 0)
  const totalGanjak = semuaSlot.filter(s => s.status === "Tangguh" && s.kadar > 0 && !s.ditangguhJadual).reduce((a, s) => a + s.kadar + s.sarapan, 0)
  const baki = totalAgihan + bakiLaluTotal - totalDibayar // lejar: = baki tunai − tuntutan

  // PDF
  async function janaLaporanPDF() {
    return janaLaporanPDFImpl({ autoAnjakan, baki, bakiLaluTotal, bulanAktif, data, laporanLoading, notis, semuaSlot, setLaporanLoading, setPraLaporanState, totalAgihan, totalDibayar, totalGanjak })
  }


  async function janaJadualCetak() {
    return janaJadualCetakImpl({ bulanAktif, cetakLoading, data, notis, semPenceramah, setCetakLoading, setPraState })
  }

  async function janaJadualWA() {
    return janaJadualWAImpl({ bulanAktif, data, getPengisian, notis, semPenceramah, setPraState, setWaLoading, waLoading })
  }

  function kemasTemplatSlot(gIdx, mIdx, field, val) {
    setTemplatData(d => { const c = d.map(g => ({ ...g, minggu: [...g.minggu.map(m => ({ ...m }))] })); c[gIdx].minggu[mIdx] = { ...c[gIdx].minggu[mIdx], [field]: field === "kadar" || field === "sarapan" ? Number(val) || 0 : val }; return c })
    setTemplatUbah(true)
  }
  function tambahTemplatMinggu(gIdx) {
    setTemplatData(d => { const c = d.map(g => ({ ...g, minggu: [...g.minggu.map(m => ({ ...m }))] })); const nextKe = (c[gIdx].minggu[c[gIdx].minggu.length - 1]?.ke || 0) + 1; c[gIdx].minggu.push({ ke: nextKe, penceramah: "", jenisProgram: "", pengisian: "", kadar: 100, sarapan: 0 }); return c })
    setTemplatUbah(true)
  }
  function padamTemplatMinggu(gIdx, mIdx) {
    setTemplatData(d => { const c = d.map(g => ({ ...g, minggu: [...g.minggu.map(m => ({ ...m }))] })); c[gIdx].minggu.splice(mIdx, 1); return c })
    setTemplatUbah(true)
  }
  function tambahTemplatGrup() {
    const { hari, waktu } = templFormGrup
    if (!hari || !waktu) return
    const kunci = `${hari}-${waktu}`
    if (templatData.some(g => g.hari === hari && g.waktu === waktu)) {
      notis(`Slot ${hari} — ${waktu} sudah ada. Dibuka untuk anda.`)
    } else {
      setTemplatData(d => susunTemplat([...d, { hari, waktu, minggu: [{ ke: 1, penceramah: "", jenisProgram: "", pengisian: "", kadar: 100, sarapan: 0 }] }]))
      setTemplatUbah(true)
    }
    setTemplatExpandGrup(p => ({ ...p, [kunci]: true }))
    setTemplTunjukFormGrup(false)
    setTimeout(() => document.getElementById(`tmpl-${kunci}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80)
  }
  function padamTemplatGrup(gIdx) {
    setTemplatData(d => d.filter((_, i) => i !== gIdx))
    setTemplatUbah(true)
  }
  // Salin nilai satu minggu ke semua minggu lain dalam kumpulan yang sama
  function samakanSemuaMinggu(gIdx, mIdx) {
    setTemplatData(d => d.map((g, i) => {
      if (i !== gIdx) return g
      const s = g.minggu[mIdx]
      return { ...g, minggu: g.minggu.map(m => ({ ...m, penceramah: s.penceramah, idPenceramah: s.idPenceramah || "", jenisProgram: s.jenisProgram || "", pengisian: s.pengisian, kadar: s.kadar, sarapan: s.sarapan, muslimat: !!s.muslimat, solatTasbih: !!s.solatTasbih, masaKustom: s.masaKustom || "" })) }
    }))
    setTemplatUbah(true)
  }
  // Ganti nama penceramah merentas seluruh templat. Mengembalikan bilangan slot terkesan.
  function gantiPenceramahTemplat(lama, baru) {
    const n = templatData.reduce((a, g) => a + g.minggu.filter(m => m.penceramah === lama).length, 0)
    if (!n) return 0
    setTemplatData(d => d.map(g => ({ ...g, minggu: g.minggu.map(m => m.penceramah === lama ? { ...m, penceramah: baru, idPenceramah: cariPenceramah(baru)?.id || "" } : m) })))
    setTemplatUbah(true)
    return n
  }
  async function simpanTemplat() {
    const ok = await simpanTetapanBiro({ templat_jadual: templatData })
    if (!ok) return // kekal "belum disimpan" supaya boleh cuba lagi
    try { localStorage.setItem("alc_biro_templat", JSON.stringify(templatData)) } catch { /* abaikan */ }
    setTemplatUbah(false)
    notis("Templat disimpan dan dikongsi ke semua peranti.")
  }
  const inp = { padding: "6px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, background: C.card, color: C.txt, width: "100%", boxSizing: "border-box" }
  const sel = { ...inp, cursor: "pointer" }

  // ── NAVBAR SHARED ──────────────────────────────────────────────────────────

  // ── LOADING ────────────────────────────────────────────────────────────────
  if (loading || (view === "senarai" && !data && bulanList.length > 0 && !mulaSiap)) return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: C.bg }}>
      <BarTajuk tajuk="Jadual" sub="Masjid Parit Setongkat" />
      <SkeSenarai />
    </div>
  )

  // ── SENARAI / DASHBOARD ────────────────────────────────────────────────────
  if (view === "senarai") return <SenaraiView {...{ onKembali: data ? keAkar : undefined, buatBulanBaru, bukaBulan: tukarBulan, bulanList, formBulan, inp, konfirmasiPadam, menuBulan, modalBulanBaru, notisAutoJana, padamBulan, setFormBulan, setKonfirmasiPadam, setMenuBulan, setModalBulanBaru, setNotisAutoJana, setTabRujukan, setView, simpanLoading }} />

  // ── RUJUKAN ────────────────────────────────────────────────────────────────
  if (view === "rujukan") return <RujukanView {...{ addPgKitab, addPgList, editPenceramah, editPgKitab, editPgList, editSenarai, gambarUploadLoading, handleGambarUpload, inp, inputSenarai, kemasKiniPenceramah, kemasSenarai, muatPenceramahSediaAda, padamPenceramah, padamSenarai, penceramahBaru, removePgKitab, removePgList, sahkan, semPenceramah, senaraiKitab, senaraiPengisian, setEditPenceramah, setEditSenarai, setInputSenarai, setPenceramahBaru, setTabRujukan, setView: keAkar, tabRujukan, tambahPenceramah, tambahSenarai, togolPenceramah }} />

  // ── TEMPLAT JADUAL ─────────────────────────────────────────────────────────
  if (view === "templat") return <TemplatView {...{ samakanSemuaMinggu, gantiPenceramahTemplat, kembaliTemplat, cariPenceramah, inp, kemasTemplatSlot, padamTemplatGrup, padamTemplatMinggu, sahkan, sel, semPenceramah, setTemplFormGrup, setTemplTunjukFormGrup, setTemplatExpandGrup, simpanTemplat, tambahTemplatGrup, tambahTemplatMinggu, templFormGrup, templTunjukFormGrup, templatData, templatExpandGrup, templatUbah }} />

  // ── BULAN EDIT ─────────────────────────────────────────────────────────────
  if (view === "bulan" && data) return <BulanView {...{ bulanList, lejar, kemasSemulaMasaWaktu, kemasSemulaMasaProgram, keAkar, bulanSebelah, tukarBulan, hariPilih, setHariPilih, helai, setHelai, bukaSenarai: () => setView("senarai"), adaUbah, addPgKitab, addPgList, baki, bakiLaluTotal, bendahariLink, buangMasaProgram, bulanAktif, cariPenceramah, cetakLoading, data, editPenceramah, editPgKitab, editPgList, expandSlot, gambarUploadLoading, getMasaSlot, getPengisian, handleGambarUpload, inp, janaJadualCetak, janaJadualWA, janaKadPenceramah, janaLaporanPDF, janaPosterId, kemas, kemasKiniPenceramah, kemasMasaProgram, kemasMasaWaktu, kemasSlot, laporanLoading, masaProgram, masaWaktu, menuSlot, mingguBuka, modalPenceramah, modalTetapanMasa, muatPenceramahSediaAda, muatSemulaBulanAktif, notis, padamKonfirmSlot, padamPenceramah, penceramahBaru, penceramahList, praLaporanState, praState, pratontonBendahari, pratontonPoster, programBaruNama, removePgKitab, removePgList, sahkan, salinLink, sel, semPenceramah, senaraiKitab, senaraiPengisian, setEditPenceramah, setExpandSlot, setMasaProgram, setMasaWaktu, setMenuSlot, setMingguBuka, setModalPenceramah, setModalTetapanMasa, setPadamKonfirmSlot, setPenceramahBaru, setPraLaporanState, setPraState, setPratontonBendahari, setPratontonPoster, setProgramBaruNama, setSalinLink, setShowSenaraiKad, setStatusSimpan, setTab, showSenaraiKad, simpanLoading, simpanSekarang, slotPermulaan, statusSimpan, statusWarna, tab, tambahMasaProgram, tambahPenceramah, timpaDenganVersiSaya, togolPenceramah, totalAgihan, totalDibayar, totalGanjak, waLoading, waktuText, waktuWarna }} />


  return null
}
