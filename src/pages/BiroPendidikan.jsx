import { useState, useEffect, useRef } from "react"
import { supabase, EMEL_AKAUN } from "../supabase.js"
import { simpanBulan, versiTerkini } from "../simpanBulan.js"
import BannerSimpan from "../components/BannerSimpan.jsx"
import { useUi } from "../context/UiContext.jsx"
import { useTheme } from "../context/ThemeContext.jsx"
import {
  ChevronDown, ChevronRight, Plus, Trash2,
  Users, Calendar, X, Check, MoreVertical, Download,
  BookOpen, ArrowLeft, Zap, FileText, Wallet,
  LayoutList, RotateCcw, Upload, LogOut, Eye, EyeOff, Settings, LayoutGrid
} from "lucide-react"
import { janaPosterId as janaPosterIdImpl } from "../biro/jana/poster.js"
import { janaKadPenceramah as janaKadPenceramahImpl } from "../biro/jana/kadPenceramah.js"
import { janaLaporanPDF as janaLaporanPDFImpl } from "../biro/jana/laporanPdf.js"
import { janaJadualCetak as janaJadualCetakImpl } from "../biro/jana/jadualCetak.js"
import { janaJadualWA as janaJadualWAImpl } from "../biro/jana/jadualWa.js"
import LaporanBendahari from "./LaporanBendahari.jsx"

import { PENCERAMAH_SEDIA_ADA, PENGISIAN_JENIS, KITAB_SEDIA_ADA, STATUS_OPTS, WAKTU_OPTS, WAKTU_MASA_DEFAULT, PROGRAM_MASA_DEFAULT, PROGRAM_OPTS, DEFAULT_PROGRAM, DOW_HARI, WAKTU_CUTOFF_HOUR, TEMPLATE_JADUAL } from "../biro/konstanta.js"
import { kitabTeks, programTopikDariPengisian } from "../biro/program.js"
import { slotKosong, agihKosong, dataKosong, labelDariBulan } from "../biro/kosong.js"
import { hitungAgihanInfo, pecahBaki, kiraBakiHadapan } from "../biro/agihan.js"
import { formatTarikh, tarikhKeISO } from "../biro/tarikh.js"
import { migrasiTemplat, janaJadualDariTemplate } from "../biro/templat.js"

export default function BiroPendidikan({ onKembali = () => {}, onSetBack, onTukarModul }) {
  const { C } = useTheme()
  const statusWarna = { "Hadir": C.green, "Ganti": C.primary, "Tangguh": C.warning, "": C.txtMuted }
  const waktuWarna = { Subuh: C.blueLt, Duha: C.warningLt, Asar: C.orangeLt, Jumaat: C.greenLt, Maghrib: C.dangerLt, Isyak: C.purpleLt }
  const waktuText = { Subuh: C.primaryDk, Duha: C.warning, Asar: C.orange, Jumaat: C.green, Maghrib: C.danger, Isyak: C.purple }
  const [view, setView] = useState("senarai")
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
  const [modalLogKeluar, setModalLogKeluar] = useState(false)
  const [passwordLogKeluar, setPasswordLogKeluar] = useState("")
  const [tunjukPasswordLogKeluar, setTunjukPasswordLogKeluar] = useState(false)
  const [ralatLogKeluar, setRalatLogKeluar] = useState("")
  const [loadingLogKeluar, setLoadingLogKeluar] = useState(false)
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
  const [showFabMenu, setShowFabMenu] = useState(false)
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

  useEffect(() => {
    if (!onSetBack) return
    onSetBack(() => {
      if (view !== "senarai") { setView("senarai"); return true }
      return false
    })
  }, [view, onSetBack])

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
  async function simpanSekarang() {
    if (simpanRef.current || !bulanRef.current) return
    simpanRef.current = true
    setSimpanLoading(true)
    try {
      for (;;) {
        const snap = dataRef.current
        const r = await simpanBulan("biro_bulan", bulanRef.current, snap)
        if (!r.ok) { setStatusSimpan(r); return }
        bulanRef.current = { ...bulanRef.current, dikemas_pada: r.dikemas_pada }
        setBulanAktif(bulanRef.current)
        setStatusSimpan(null)
        if (dataRef.current === snap) { setAdaUbah(false); return }
      }
    } catch (e) {
      setStatusSimpan({ jenis: "ralat", mesej: e?.message })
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

  async function muatSemulaBulanAktif() {
    const rekod = bulanRef.current
    setStatusSimpan(null)
    setAdaUbah(false)
    if (rekod) await bukaBulan(rekod)
  }

  async function timpaDenganVersiSaya() {
    const rekod = bulanRef.current
    if (!rekod) return
    const v = await versiTerkini("biro_bulan", rekod.id)
    bulanRef.current = { ...rekod, dikemas_pada: v }
    setStatusSimpan(null)
    simpanSekarang()
  }

  useEffect(() => {
    if (!showFabMenu) return
    const close = () => setShowFabMenu(false)
    const t = setTimeout(() => {
      document.addEventListener("click", close, { once: true })
      window.addEventListener("scroll", close, { once: true, passive: true })
    }, 0)
    return () => { clearTimeout(t); document.removeEventListener("click", close); window.removeEventListener("scroll", close) }
  }, [showFabMenu])

  async function muatSemua() {
    setLoading(true)
    const [{ data: b, error: ralatB }, { data: p }, { data: s }, { data: tetapan }] = await Promise.all([
      supabase.from("biro_bulan").select("id,bulan,label,dikemas_pada").order("bulan", { ascending: false }),
      supabase.from("biro_penceramah").select("*").order("nama"),
      supabase.from("biro_senarai").select("*").order("nilai"),
      supabase.from("tetapan").select("bendahari_token").maybeSingle(),
    ])
    if (ralatB) notis("Gagal memuat senarai bulan: " + ralatB.message)
    if (tetapan?.bendahari_token) setBendahariLink(`${window.location.origin}/?bendahari=${tetapan.bendahari_token}`)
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
          const newData = janaJadualDariTemplate(nextYYYYMM)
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

  async function bukaBulan(rekod) {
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
    // Auto-anjak baki ke bulan ini: kira dari bulan sebelum (Subuh tangguh hujung bulan + lebihan agihan).
    // "Baki Subuh" jadi sumber utama automatik supaya Subuh tangguh akhir bulan lalu masuk Subuh Ahad pertama.
    try {
      const prevRekod = (bulanList || [])
        .filter(x => x.bulan && d.bulan && x.bulan < d.bulan)
        .sort((a, b) => b.bulan.localeCompare(a.bulan))[0]
      if (prevRekod) {
        const { data: prev } = await supabase.from("biro_bulan").select("data,bulan").eq("id", prevRekod.id).single()
        const carry = prev?.data ? kiraBakiHadapan(prev.data, prev.bulan) : null
        if (carry) {
          const bl = dataFinal.bakiLalu || { subuhSet: 0, selainSubuhSet: 0, catatan: "" }
          if ((bl.subuhSet || 0) !== carry.subuhSet || (bl.selainSubuhSet || 0) !== carry.selainSubuhSet) {
            dataFinal = { ...dataFinal, bakiLalu: { ...bl, subuhSet: carry.subuhSet, selainSubuhSet: carry.selainSubuhSet } }
            const r = await simpanBulan("biro_bulan", d, dataFinal)
            if (r.ok) bulanSemasa = { ...d, dikemas_pada: r.dikemas_pada }
            else anjakGagal = true
          }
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
    setMingguBuka({ [_mingguIdx]: true })
    setAdaUbah(anjakGagal) // anjakan baki gagal disimpan → cuba semula melalui auto-simpan
    setExpandSlot(null)
    setTab("jadual")
    setView("bulan")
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
      try { localStorage.setItem("alc_biro_masa_waktu", JSON.stringify(next)) } catch { /* abaikan */ }
      return next
    })
  }

  function kemasMasaProgram(nama, val) {
    setMasaProgram(prev => {
      const next = { ...prev, [nama]: val }
      try { localStorage.setItem("alc_biro_masa_program", JSON.stringify(next)) } catch { /* abaikan */ }
      return next
    })
  }
  function buangMasaProgram(nama) {
    setMasaProgram(prev => {
      const next = { ...prev }; delete next[nama]
      try { localStorage.setItem("alc_biro_masa_program", JSON.stringify(next)) } catch { /* abaikan */ }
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
    if (slot.masaKustom) return slot.masaKustom
    const topik = programTopikDariPengisian(getPengisian(slot))
    if (topik && masaProgram[topik]) return masaProgram[topik]
    return masaWaktu[slot.waktu] || ""
  }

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

  async function buatBulanBaru() {
    if (!formBulan.bulan) return
    setSimpanLoading(true)
    const newData = formBulan.kaedah === "template"
      ? janaJadualDariTemplate(formBulan.bulan)
      : dataKosong(formBulan.bulan)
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
    await muatSemua()
  }

  async function handleLogKeluar(e) {
    e.preventDefault()
    if (!passwordLogKeluar) return setRalatLogKeluar("Sila masuk kata laluan.")
    setLoadingLogKeluar(true)
    setRalatLogKeluar("")
    const { error } = await supabase.auth.signInWithPassword({ email: EMEL_AKAUN, password: passwordLogKeluar })
    setLoadingLogKeluar(false)
    if (error) setRalatLogKeluar("Kata laluan salah.")
    else onKembali()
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
    const { error } = await supabase.from("biro_penceramah").update(changes).eq("id", id)
    if (error) { notis("Gagal simpan: " + error.message); return }
    const semua = semPenceramah.map(p => p.id === id ? { ...p, ...changes } : p)
    setSemPenceramah(semua)
    setPenceramahList(semua.filter(x => x.aktif))
    setEditPenceramah(null)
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
    return janaPosterIdImpl({ bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster }, slot, mingguKe)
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
  const normNama = s => (s || '').replace(/\./g, '').replace(/\s+/g, ' ').trim().toLowerCase()
  const cariPenceramah = nama => penceramahList.find(p => p.nama === nama || normNama(p.nama) === normNama(nama))

  const getPengisian = slot => {
    const pp = cariPenceramah(slot.penceramah)
    const gg = (pp?.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
    if (gg.length === 1 && !slot.programRasmi) {
      return [gg[0].pengisian, kitabTeks(gg[0])].filter(Boolean).join(" – ")
    }
    return slot.pengisian || ""
  }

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
  const bakiLaluTotal = data ? _pb.total : 0       // jumlah penuh — untuk paparan kad & baki akhir
  const bakiBudgetLalu = data ? _pb.selainTotal : 0 // hanya Selain Subuh extend bajet agihan berurutan
  const totalAgihan = (data?.agihan || []).reduce((a, e) => a + (e.jumlah || 0), 0)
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
  const baki = totalAgihan + bakiLaluTotal - totalDibayar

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
    if (templatData.some(g => g.hari === hari && g.waktu === waktu)) return
    setTemplatData(d => [...d, { hari, waktu, minggu: [{ ke: 1, penceramah: "", jenisProgram: "", pengisian: "", kadar: 100, sarapan: 0 }] }])
    setTemplatUbah(true)
    setTemplTunjukFormGrup(false)
  }
  function padamTemplatGrup(gIdx) {
    setTemplatData(d => d.filter((_, i) => i !== gIdx))
    setTemplatUbah(true)
  }
  function simpanTemplat() {
    localStorage.setItem("alc_biro_templat", JSON.stringify(templatData))
    setTemplatUbah(false)
  }
  function resetTemplat() {
    const asal = migrasiTemplat(TEMPLATE_JADUAL.map(g => ({ ...g, minggu: g.minggu.map(m => ({ ...m })) })))
    setTemplatData(asal)
    localStorage.removeItem("alc_biro_templat")
    setTemplatUbah(false)
  }

  const inp = { padding: "6px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, background: C.card, color: C.txt, width: "100%", boxSizing: "border-box" }
  const sel = { ...inp, cursor: "pointer" }

  // ── NAVBAR SHARED ──────────────────────────────────────────────────────────
  const navbarStyle = {
    background: `linear-gradient(135deg, ${C.navy} 0%, ${C.navyDk} 100%)`,
    borderBottom: `2.5px solid ${C.gold}`,
    padding: "0 8px 0 4px",
    height: 56,
    display: "flex",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
  }

  // ── LOADING ────────────────────────────────────────────────────────────────
  if (loading) return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: C.bg }}>
      <div style={navbarStyle}>
        <button onClick={onTukarModul || onKembali} aria-label="Kembali" style={{ background: "none", border: "none", cursor: "pointer", padding: "8px 10px", display: "flex", alignItems: "center", color: "white" }}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ flex: 1, fontWeight: "700", fontSize: 16, color: "white" }}>Biro Pendidikan</div>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 36, height: 36, border: `3px solid ${C.navyTxt}30`, borderTopColor: C.navy, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}@keyframes anjakan-pulse{0%,100%{box-shadow:0 0 0 3px ${C.gold}60}50%{box-shadow:0 0 0 6px ${C.gold}30}}`}</style>
      </div>
    </div>
  )

  // ── SENARAI / DASHBOARD ────────────────────────────────────────────────────
  if (view === "senarai") return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      {/* Navbar */}
      <div style={navbarStyle}>
        <div style={{ flex: 1, padding: "0 6px" }}>
          <div style={{ fontWeight: "700", fontSize: 16, color: "white" }}>Biro Pendidikan</div>
          <div style={{ fontSize: 10, color: C.gold, letterSpacing: 0.5 }}>Masjid Parit Setongkat</div>
        </div>
        {onTukarModul && (
          <button onClick={onTukarModul} aria-label="Tukar modul" style={{ background: "none", border: "none", cursor: "pointer", padding: "8px 10px", display: "flex", alignItems: "center", color: "white" }}>
            <LayoutGrid size={19} />
          </button>
        )}
        <button onClick={() => setModalLogKeluar(true)} aria-label="Log keluar" style={{ background: "none", border: "none", cursor: "pointer", padding: "8px 10px", display: "flex", alignItems: "center", color: "white" }}>
          <LogOut size={20} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", background: C.bg }}>
      {/* Hero header */}
      <div style={{ background: `linear-gradient(135deg, ${C.navy} 0%, ${C.navyDk} 100%)`, padding: "20px 20px 24px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -20, right: -20, width: 120, height: 120, borderRadius: "50%", background: "rgba(201,162,39,0.12)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: -30, right: 30, width: 80, height: 80, borderRadius: "50%", background: "rgba(201,162,39,0.08)", pointerEvents: "none" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <img src="/logo-masjid.jpg" alt="Logo" style={{ width: 52, height: 52, borderRadius: "50%", border: `2px solid ${C.gold}`, objectFit: "cover", flexShrink: 0 }} onError={e => { e.target.style.display = "none" }} />
          <div>
            <div style={{ fontSize: 11, color: C.gold, fontWeight: "600", letterSpacing: 1, textTransform: "uppercase", marginBottom: 2 }}>Biro Pendidikan dan Dakwah</div>
            <div style={{ fontSize: 18, fontWeight: "800", color: "white", lineHeight: 1.2 }}>Masjid Parit Setongkat</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.55)", marginTop: 3 }}>{new Date().toLocaleDateString("ms-MY", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 16px 88px" }}>
        {notisAutoJana && (
          <div style={{ background: C.greenLt, border: `1px solid ${C.green}`, borderRadius: 10, padding: "10px 14px", marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
            <Check size={16} color={C.green} style={{ flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: "700", color: C.green }}>Jadual auto-dijana</div>
              <div style={{ fontSize: 11, color: C.green, marginTop: 1 }}>{notisAutoJana} telah dijana dari templat</div>
            </div>
            <button onClick={() => setNotisAutoJana(null)} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}><X size={14} color={C.green} /></button>
          </div>
        )}

        {/* Pengurusan */}
        <div style={{ fontSize: 11, fontWeight: "700", color: C.txtMuted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>Pengurusan</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 24 }}>
          <button onClick={() => { setView("rujukan"); setTabRujukan("penceramah") }} style={{ padding: "16px 12px", borderRadius: 14, border: `1px solid ${C.border}`, background: C.card, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8, textAlign: "left" }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: C.primaryLt, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Users size={18} color={C.primary} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: "700", color: C.txt }}>Rujukan</div>
              <div style={{ fontSize: 11, color: C.txtMuted, marginTop: 2 }}>Penceramah & kitab</div>
            </div>
          </button>
          <button onClick={() => setView("templat")} style={{ padding: "16px 12px", borderRadius: 14, border: `1px solid ${C.border}`, background: C.card, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8, textAlign: "left" }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: C.greenLt, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <LayoutList size={18} color={C.green} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: "700", color: C.txt }}>Templat Jadual</div>
              <div style={{ fontSize: 11, color: C.txtMuted, marginTop: 2 }}>Jadual tetap mingguan</div>
            </div>
          </button>
        </div>

        {/* Rekod bulan */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: "700", color: C.txtMuted, textTransform: "uppercase", letterSpacing: 1 }}>Rekod Jadual</div>
          <button onClick={() => setModalBulanBaru(true)} style={{ padding: "5px 12px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 11, fontWeight: "700", display: "flex", alignItems: "center", gap: 4 }}>
            <Plus size={13} /> Bulan Baru
          </button>
        </div>

        {bulanList.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 20px", color: C.txtMuted, background: C.card, borderRadius: 14, border: `1px solid ${C.border}` }}>
            <Calendar size={36} color={C.border} style={{ display: "block", margin: "0 auto 10px" }} />
            <div style={{ fontWeight: "600", fontSize: 13, marginBottom: 4 }}>Tiada rekod bulan</div>
            <div style={{ fontSize: 12 }}>Tekan "Bulan Baru" untuk mulakan</div>
          </div>
        ) : <>
          {menuBulan && <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setMenuBulan(null)} />}
          {bulanList.map(b => (
            <div key={b.id} style={{ position: "relative", background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: `linear-gradient(135deg, ${C.navy}, ${C.navyDk})`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Calendar size={18} color="white" />
              </div>
              <div style={{ flex: 1, cursor: "pointer", minWidth: 0 }} onClick={() => bukaBulan(b)}>
                <div style={{ fontWeight: "700", fontSize: 14, color: C.txt }}>{b.label}</div>
                <div style={{ fontSize: 11, color: C.txtMuted, marginTop: 2 }}>Dikemas: {new Date(b.dikemas_pada).toLocaleDateString("ms-MY")}</div>
              </div>
              <button onClick={() => bukaBulan(b)} style={{ padding: "7px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "600", flexShrink: 0 }}>Buka</button>
              <button onClick={e => { e.stopPropagation(); setMenuBulan(menuBulan === b.id ? null : b.id) }} style={{ padding: "6px", background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", flexShrink: 0 }}>
                <MoreVertical size={16} />
              </button>
              {menuBulan === b.id && (
                <div style={{ position: "absolute", right: 8, top: 52, zIndex: 100, background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 4px 12px rgba(0,0,0,0.12)", minWidth: 160, overflow: "hidden" }}>
                  <button onClick={() => { setKonfirmasiPadam(b); setMenuBulan(null) }} style={{ width: "100%", padding: "10px 14px", background: "none", border: "none", cursor: "pointer", fontSize: 12, color: C.danger, display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
                    <Trash2 size={13} /> Padam bulan ini
                  </button>
                </div>
              )}
            </div>
          ))}
        </>}
      </div>
      </div>

      {/* Modal Bulan Baru */}
      {modalBulanBaru && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px" }}>
          <div style={{ background: C.card, borderRadius: 16, padding: 24, width: "100%", maxWidth: 360, maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ fontWeight: "800", fontSize: 16, color: C.txt, marginBottom: 16 }}>Bulan Baru</div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 5 }}>Pilih Bulan</div>
              <input type="month" value={formBulan.bulan} onChange={e => setFormBulan(p => ({ ...p, bulan: e.target.value }))} style={inp} />
              {formBulan.bulan && <div style={{ fontSize: 11, color: C.primary, marginTop: 4, fontWeight: "600" }}>{labelDariBulan(formBulan.bulan)}</div>}
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 7 }}>Kaedah Pengisian</div>
              {[
                { val: "template", icon: <Zap size={14} color={C.navyTxt} />, label: "Jana dari Template", desc: "Isi semua slot automatik berdasarkan jadual tetap masjid" },
                { val: "kosong", icon: <FileText size={14} color={C.navyTxt} />, label: "Mulakan kosong", desc: "Borang kosong tanpa sebarang slot" },
              ].map(opt => (
                <label key={opt.val} onClick={() => setFormBulan(p => ({ ...p, kaedah: opt.val }))} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "9px 11px", borderRadius: 9, border: `1.5px solid ${formBulan.kaedah === opt.val ? C.navyTxt : C.border}`, background: formBulan.kaedah === opt.val ? C.primaryLt : C.bg, cursor: "pointer", marginBottom: 7 }}>
                  <input type="radio" name="kaedah" value={opt.val} checked={formBulan.kaedah === opt.val} onChange={() => {}} style={{ marginTop: 3, accentColor: C.navyTxt }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: "600", color: C.txt, display: "flex", alignItems: "center", gap: 6 }}>{opt.icon} {opt.label}</div>
                    <div style={{ fontSize: 11, color: C.txtMuted, marginTop: 2 }}>{opt.desc}</div>
                  </div>
                </label>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button onClick={() => { setModalBulanBaru(false); setFormBulan({ bulan: "", kaedah: "template" }) }} style={{ flex: 1, padding: "10px", borderRadius: 10, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 13 }}>Batal</button>
              <button
                onClick={buatBulanBaru}
                disabled={!formBulan.bulan || simpanLoading}
                style={{ flex: 2, padding: "10px", borderRadius: 10, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 13, fontWeight: "700", opacity: (!formBulan.bulan || simpanLoading) ? 0.6 : 1 }}
              >
                {simpanLoading ? "Sedang jana..." : formBulan.kaedah === "template" ? <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Zap size={14} /> Jana Jadual</span> : "Buat Bulan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Padam Bulan */}
      {konfirmasiPadam && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px" }}>
          <div style={{ background: C.card, borderRadius: 16, padding: 24, width: "100%", maxWidth: 320, textAlign: "center" }}>
            <Trash2 size={32} color={C.danger} style={{ margin: "0 auto 12px", display: "block" }} />
            <div style={{ fontWeight: "700", fontSize: 15, marginBottom: 8 }}>Padam {konfirmasiPadam.label}?</div>
            <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 20 }}>Semua data slot dan kewangan bulan ini akan dipadam.</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setKonfirmasiPadam(null)} style={{ flex: 1, padding: "10px", borderRadius: 10, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 13 }}>Batal</button>
              <button onClick={() => padamBulan(konfirmasiPadam.id)} style={{ flex: 1, padding: "10px", borderRadius: 10, border: "none", background: C.danger, color: "white", cursor: "pointer", fontSize: 13, fontWeight: "700" }}>Padam</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Log Keluar */}
      {modalLogKeluar && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px" }}>
          <form onSubmit={handleLogKeluar} style={{ background: C.card, borderRadius: 16, padding: 24, width: "100%", maxWidth: 320, textAlign: "center" }}>
            <LogOut size={32} color={C.navyTxt} style={{ margin: "0 auto 12px", display: "block" }} />
            <div style={{ fontWeight: "700", fontSize: 15, marginBottom: 8 }}>Log Keluar?</div>
            <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 16 }}>Sahkan kata laluan untuk log keluar.</div>
            <div style={{ position: "relative", marginBottom: 8 }}>
              <input
                type={tunjukPasswordLogKeluar ? "text" : "password"}
                placeholder="Kata Laluan"
                value={passwordLogKeluar}
                autoFocus
                onChange={e => { setPasswordLogKeluar(e.target.value); setRalatLogKeluar("") }}
                style={{ ...inp, padding: "10px 40px 10px 12px", fontSize: 13 }}
              />
              <button type="button" onClick={() => setTunjukPasswordLogKeluar(v => !v)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 4, color: C.txtMuted, display: "flex" }}>
                {tunjukPasswordLogKeluar ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {ralatLogKeluar && <div style={{ fontSize: 12, color: C.danger, marginBottom: 8 }}>{ralatLogKeluar}</div>}
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button type="button" onClick={() => { setModalLogKeluar(false); setPasswordLogKeluar(""); setRalatLogKeluar("") }} style={{ flex: 1, padding: "10px", borderRadius: 10, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 13 }}>Batal</button>
              <button type="submit" disabled={loadingLogKeluar} style={{ flex: 1, padding: "10px", borderRadius: 10, border: "none", background: C.navy, color: "white", cursor: loadingLogKeluar ? "default" : "pointer", fontSize: 13, fontWeight: "700", opacity: loadingLogKeluar ? 0.7 : 1 }}>
                {loadingLogKeluar ? "Menyemak…" : "Log Keluar"}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  )

  // ── RUJUKAN ────────────────────────────────────────────────────────────────
  if (view === "rujukan") return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <div style={navbarStyle}>
        <button onClick={() => setView("senarai")} aria-label="Kembali" style={{ background: "none", border: "none", cursor: "pointer", padding: "8px 10px", display: "flex", alignItems: "center", color: "white" }}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "700", fontSize: 16, color: "white" }}>Rujukan</div>
          <div style={{ fontSize: 10, color: C.gold, letterSpacing: 0.5 }}>Penceramah & Pengisian</div>
        </div>
      </div>
      <div style={{ display: "flex", background: C.card, borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
        {[{ key: "penceramah", icon: <Users size={14} />, label: "Penceramah" }, { key: "pengisian", icon: <BookOpen size={14} />, label: "Pengisian & Kitab" }].map(({ key, icon, label }) => (
          <button key={key} onClick={() => setTabRujukan(key)} style={{ flex: 1, padding: "11px 0", border: "none", background: "none", cursor: "pointer", fontSize: 13, fontWeight: "700", color: tabRujukan === key ? C.navyTxt : C.txtMuted, borderBottom: tabRujukan === key ? `3px solid ${C.navyTxt}` : "3px solid transparent", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
            {icon} {label}
          </button>
        ))}
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px 88px" }}>
        {tabRujukan === "penceramah" && (<>
          {semPenceramah.length === 0 && (
            <button onClick={muatPenceramahSediaAda} style={{ width: "100%", padding: "10px", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, marginBottom: 10 }}>
              Muat Senarai Penceramah Sedia Ada ({PENCERAMAH_SEDIA_ADA.length} orang)
            </button>
          )}
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <input value={penceramahBaru} onChange={e => setPenceramahBaru(e.target.value)} placeholder="Nama penceramah baru..." onKeyDown={e => e.key === "Enter" && tambahPenceramah()} style={{ ...inp, flex: 1 }} />
            <button onClick={tambahPenceramah} style={{ padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>+ Tambah</button>
          </div>
          {semPenceramah.map(p => {
            const isEdit = editPenceramah?.id === p.id
            return (
              <div key={p.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", alignItems: "center", padding: "10px 4px", gap: 8, cursor: "pointer" }} onClick={() => setEditPenceramah(isEdit ? null : { id: p.id, nama: p.nama, gambar_url: p.gambar_url || "", no_tel: p.no_tel || "", pengisian_list: p.pengisian_list?.length ? [...p.pengisian_list] : [{ pengisian: "", kitab: "" }] })}>
                  <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8 }}>
                    {p.gambar_url && <img src={p.gambar_url} alt="" style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 6, border: `1px solid ${C.border}`, flexShrink: 0 }} />}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: "600", color: p.aktif ? C.txt : C.txtMuted, textDecoration: p.aktif ? "none" : "line-through" }}>{p.nama}</div>
                      {!isEdit && p.pengisian_list?.filter(x => x.pengisian || kitabTeks(x)).map((x, i) => <div key={i} style={{ fontSize: 10, color: C.txtMuted, marginTop: i === 0 ? 2 : 1 }}>{[x.pengisian, kitabTeks(x)].filter(Boolean).join(" – ")}</div>)}
                    </div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); togolPenceramah(p.id, p.aktif) }} style={{ padding: "4px 10px", borderRadius: 6, border: `1px solid ${p.aktif ? C.border : C.primary}`, background: p.aktif ? C.card : `${C.primary}15`, cursor: "pointer", fontSize: 11, color: p.aktif ? C.txtMuted : C.primary, fontWeight: "600", flexShrink: 0 }}>
                    {p.aktif ? "Nyahaktif" : "Aktifkan"}
                  </button>
                  {isEdit ? <ChevronDown size={14} color={C.txtMuted} style={{ flexShrink: 0 }} /> : <ChevronRight size={14} color={C.txtMuted} style={{ flexShrink: 0 }} />}
                </div>
                {isEdit && (
                  <div style={{ padding: "8px 4px 12px", background: C.bg, borderTop: `1px solid ${C.border}` }}>
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Nama</div>
                      <input value={editPenceramah.nama} onChange={e => setEditPenceramah(p => ({ ...p, nama: e.target.value }))} style={inp} />
                    </div>
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 4 }}>Gambar Penceramah</div>
                      {editPenceramah.gambar_url ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <img src={editPenceramah.gambar_url} alt="" style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 8, border: `1px solid ${C.border}` }} />
                          <button onClick={() => setEditPenceramah(p => ({ ...p, gambar_url: "" }))} style={{ fontSize: 11, color: C.danger, background: "none", border: "none", cursor: "pointer" }}>Buang gambar</button>
                        </div>
                      ) : (
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, border: `1.5px dashed ${C.border}`, borderRadius: 8, padding: "7px 12px", cursor: gambarUploadLoading ? "not-allowed" : "pointer", fontSize: 12, color: C.primary }}>
                          <Upload size={13} />{gambarUploadLoading === editPenceramah.id ? "Memuat naik..." : "Muat naik gambar"}
                          <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleGambarUpload(e, editPenceramah.id)} disabled={!!gambarUploadLoading} />
                        </label>
                      )}
                    </div>
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 4 }}>No. Telefon</div>
                      <input value={editPenceramah.no_tel || ""} onChange={e => setEditPenceramah(p => ({ ...p, no_tel: e.target.value }))} placeholder="cth: 0123456789" style={inp} />
                    </div>
                    <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 5 }}>Pengisian &amp; Kitab</div>
                    <datalist id="biro-pengisian-jenis-ruj">{senaraiPengisian.map(x => <option key={x.id} value={x.nilai} />)}</datalist>
                    <datalist id="biro-kitab-list-ruj">{senaraiKitab.map(x => <option key={x.id} value={x.nilai} />)}</datalist>
                    {editPenceramah.pengisian_list.map((item, idx) => (
                      <div key={idx} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px", marginBottom: 6 }}>
                        <div style={{ display: "flex", gap: 6, marginBottom: 5 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 9, color: C.txtMuted, marginBottom: 2 }}>Pengisian</div>
                            <input value={item.pengisian} onChange={e => editPgList(idx, "pengisian", e.target.value)} placeholder="cth: Tasauf" list="biro-pengisian-jenis-ruj" style={{ ...inp, fontSize: 12 }} />
                          </div>
                          <button onClick={() => removePgList(idx)} style={{ padding: "4px", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0, alignSelf: "flex-end", marginBottom: 2 }}><X size={14} /></button>
                        </div>
                        <div style={{ fontSize: 9, color: C.txtMuted, marginBottom: 2 }}>Kitab / Nota</div>
                        {(Array.isArray(item.kitab) ? item.kitab : [item.kitab || ""]).map((k, kIdx, arr) => (
                          <div key={kIdx} style={{ display: "flex", gap: 6, marginBottom: 4 }}>
                            <input value={k} onChange={e => editPgKitab(idx, kIdx, e.target.value)} placeholder="cth: Kitab Mukashafah Al-Qulub" list="biro-kitab-list-ruj" style={{ ...inp, fontSize: 12, flex: 1 }} />
                            {arr.length > 1 && <button onClick={() => removePgKitab(idx, kIdx)} style={{ padding: "4px", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0 }}><X size={14} /></button>}
                          </div>
                        ))}
                        <button onClick={() => addPgKitab(idx)} style={{ padding: "3px 8px", borderRadius: 6, border: `1px dashed ${C.border}`, background: "none", cursor: "pointer", fontSize: 11, color: C.primary }}>+ Tambah Kitab</button>
                      </div>
                    ))}
                    <button onClick={addPgList} style={{ width: "100%", padding: "7px", borderRadius: 8, border: `1.5px dashed ${C.border}`, background: "none", cursor: "pointer", fontSize: 12, color: C.primary, marginBottom: 10 }}>+ Tambah Pengisian</button>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={async () => { if (await sahkan({ tajuk: "Padam penceramah?", mesej: `Padam "${editPenceramah.nama}"?`, labelYa: "Padam", bahaya: true })) padamPenceramah(editPenceramah.id) }} style={{ padding: "7px 10px", borderRadius: 8, border: "none", background: "none", cursor: "pointer", color: C.danger, display: "flex", alignItems: "center" }}><Trash2 size={14} /></button>
                      <button onClick={() => setEditPenceramah(null)} style={{ flex: 1, padding: "7px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12 }}>Batal</button>
                      <button onClick={() => kemasKiniPenceramah(editPenceramah.id, { nama: editPenceramah.nama, pengisian_list: editPenceramah.pengisian_list, gambar_url: editPenceramah.gambar_url || null, no_tel: editPenceramah.no_tel || null })} style={{ flex: 2, padding: "7px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700" }}>Simpan</button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </>)}
        {tabRujukan === "pengisian" && (<>
          {[["pengisian", "Pengisian", senaraiPengisian, "cth: Tasauf"], ["kitab", "Kitab", senaraiKitab, "cth: Kitab Mukashafah Al-Qulub"]].map(([jenis, label, senarai, ph]) => (
            <div key={jenis} style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 12, fontWeight: "700", color: C.navyTxt, marginBottom: 8 }}>{label} <span style={{ color: C.txtMuted, fontWeight: "400" }}>({senarai.length})</span></div>
              <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                <input value={inputSenarai[jenis]} onChange={e => setInputSenarai(p => ({ ...p, [jenis]: e.target.value }))} onKeyDown={e => e.key === "Enter" && tambahSenarai(jenis)} placeholder={ph} style={{ ...inp, flex: 1 }} />
                <button onClick={() => tambahSenarai(jenis)} style={{ padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>+ Tambah</button>
              </div>
              {senarai.map(item => {
                const isEdit = editSenarai?.id === item.id
                return (
                  <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 4px", borderBottom: `1px solid ${C.border}` }}>
                    {isEdit ? (<>
                      <input value={editSenarai.nilai} onChange={e => setEditSenarai(p => ({ ...p, nilai: e.target.value }))} onKeyDown={e => e.key === "Enter" && kemasSenarai(item.id, jenis, editSenarai.nilai)} autoFocus style={{ ...inp, flex: 1, fontSize: 12 }} />
                      <button onClick={() => kemasSenarai(item.id, jenis, editSenarai.nilai)} style={{ padding: "5px 10px", borderRadius: 6, border: "none", background: C.green, color: "white", cursor: "pointer", fontSize: 11, fontWeight: "700" }}>Simpan</button>
                      <button onClick={() => setEditSenarai(null)} style={{ padding: "5px 8px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 11 }}>Batal</button>
                    </>) : (<>
                      <div style={{ flex: 1, fontSize: 13, color: C.txt }}>{item.nilai}</div>
                      <button onClick={() => setEditSenarai({ id: item.id, nilai: item.nilai })} style={{ padding: "4px 8px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 11, color: C.primary, fontWeight: "600" }}>Edit</button>
                      <button onClick={() => padamSenarai(item.id, jenis)} style={{ padding: "4px 6px", borderRadius: 6, border: "none", background: "none", cursor: "pointer", color: C.danger, display: "flex", alignItems: "center" }}><Trash2 size={14} /></button>
                    </>)}
                  </div>
                )
              })}
            </div>
          ))}
        </>)}
      </div>
    </div>
  )

  // ── TEMPLAT JADUAL ─────────────────────────────────────────────────────────
  if (view === "templat") return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <div style={navbarStyle}>
        <button onClick={() => setView("senarai")} aria-label="Kembali" style={{ background: "none", border: "none", cursor: "pointer", padding: "8px 10px", display: "flex", alignItems: "center", color: "white" }}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "700", fontSize: 16, color: "white" }}>Templat Jadual</div>
          <div style={{ fontSize: 10, color: C.gold, letterSpacing: 0.5 }}>{templatUbah ? "● Belum disimpan" : "Jadual tetap mingguan"}</div>
        </div>
        {templatUbah && (
          <button onClick={simpanTemplat} style={{ padding: "6px 14px", borderRadius: 8, border: "none", background: C.green, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700", flexShrink: 0 }}>Simpan</button>
        )}
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px 88px" }}>
        <datalist id="biro-penceramah-tmpl">{semPenceramah.map(p => <option key={p.id} value={p.nama} />)}</datalist>
        {templatData.map((grup, gIdx) => {
          const gKey = `${grup.hari}-${grup.waktu}`
          const terbuka = !!templatExpandGrup[gKey]
          return (
            <div key={gKey} style={{ marginBottom: 10, borderRadius: 10, overflow: "hidden", border: `1px solid ${terbuka ? `${C.navy}40` : C.border}` }}>
              <div style={{ background: terbuka ? C.navyTxt : C.card, padding: "12px 14px", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => setTemplatExpandGrup(p => ({ ...p, [gKey]: !terbuka }))}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: "700", fontSize: 13, color: terbuka ? "white" : C.txt }}>{grup.hari} — {grup.waktu}</div>
                  <div style={{ fontSize: 10, color: terbuka ? "rgba(255,255,255,0.6)" : C.txtMuted, marginTop: 1 }}>{grup.minggu.length} slot minggu</div>
                </div>
                {terbuka ? <ChevronDown size={16} color="white" /> : <ChevronRight size={16} color={C.txtMuted} />}
              </div>
              {terbuka && (
                <div style={{ background: C.bg }}>
                  {grup.minggu.map((m, mIdx) => (
                    <div key={mIdx} style={{ padding: "10px 12px", borderTop: `1px solid ${C.border}`, background: C.card }}>
                      <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
                        <div style={{ fontSize: 10, color: C.navyTxt, fontWeight: "700", background: C.primaryLt, padding: "2px 7px", borderRadius: 4 }}>Minggu {m.ke}</div>
                        <button onClick={() => padamTemplatMinggu(gIdx, mIdx)} style={{ marginLeft: "auto", padding: "3px 6px", borderRadius: 6, border: "none", background: "none", cursor: "pointer", color: C.danger, display: "flex", alignItems: "center" }}><Trash2 size={13} /></button>
                      </div>
                      <input value={m.penceramah} onChange={e => {
                        const nama = e.target.value
                        kemasTemplatSlot(gIdx, mIdx, "penceramah", nama)
                        const profil = cariPenceramah(nama)
                        const pgl = (profil?.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
                        if (pgl.length === 1) kemasTemplatSlot(gIdx, mIdx, "pengisian", [pgl[0].pengisian, kitabTeks(pgl[0])].filter(Boolean).join(" – "))
                        else if (pgl.length > 1) kemasTemplatSlot(gIdx, mIdx, "pengisian", "")
                      }} placeholder="Penceramah..." list="biro-penceramah-tmpl" style={{ ...inp, marginBottom: 5 }} />
                      <select value={m.jenisProgram || ""} onChange={e => kemasTemplatSlot(gIdx, mIdx, "jenisProgram", e.target.value)} style={{ ...inp, marginBottom: 5 }}>
                        <option value="">— {DEFAULT_PROGRAM[grup.waktu] || "Pilih Program"} —</option>
                        {PROGRAM_OPTS.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                      {(() => {
                        const profil = cariPenceramah(m.penceramah)
                        const pgl = (profil?.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
                        if (pgl.length === 1) return <div style={{ padding: "6px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, background: C.bg, color: C.txt, marginBottom: 5 }}>{[pgl[0].pengisian, kitabTeks(pgl[0])].filter(Boolean).join(" – ") || "—"}</div>
                        if (pgl.length > 1) return (
                          <select value={m.pengisian} onChange={e => kemasTemplatSlot(gIdx, mIdx, "pengisian", e.target.value)} style={{ ...inp, marginBottom: 5 }}>
                            <option value="">— Pilih pengisian —</option>
                            {pgl.map((x, i) => { const v = [x.pengisian, kitabTeks(x)].filter(Boolean).join(" – "); return <option key={i} value={v}>{v}</option> })}
                          </select>
                        )
                        return <input value={m.pengisian} onChange={e => kemasTemplatSlot(gIdx, mIdx, "pengisian", e.target.value)} placeholder="Pengisian / Topik..." style={{ ...inp, marginBottom: 5 }} />
                      })()}
                      <div style={{ display: "flex", gap: 8 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 9, color: C.txtMuted, marginBottom: 2 }}>Saguhati (RM)</div>
                          <input type="number" value={m.kadar} onChange={e => kemasTemplatSlot(gIdx, mIdx, "kadar", e.target.value)} onFocus={e => e.target.select()} style={{ ...inp, fontSize: 12 }} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 9, color: C.txtMuted, marginBottom: 2 }}>Sarapan (RM)</div>
                          <input type="number" value={m.sarapan} onChange={e => kemasTemplatSlot(gIdx, mIdx, "sarapan", e.target.value)} onFocus={e => e.target.select()} style={{ ...inp, fontSize: 12 }} />
                        </div>
                      </div>
                    </div>
                  ))}
                  <button onClick={() => tambahTemplatMinggu(gIdx)} style={{ width: "100%", padding: "9px", border: "none", borderTop: `1px solid ${C.border}`, background: C.bg, cursor: "pointer", fontSize: 12, color: C.navyTxt, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                    <Plus size={13} /> Tambah Minggu
                  </button>
                  <button onClick={async () => { if (await sahkan({ tajuk: "Padam slot templat?", mesej: `Padam slot ${grup.hari} — ${grup.waktu}?`, labelYa: "Padam", bahaya: true })) padamTemplatGrup(gIdx) }} style={{ width: "100%", padding: "7px", border: "none", borderTop: `1px solid ${C.border}`, background: C.dangerLt, cursor: "pointer", fontSize: 11, color: C.danger }}>
                    Padam Slot Ini
                  </button>
                </div>
              )}
            </div>
          )
        })}

        <div style={{ marginTop: 16 }}>
          {templTunjukFormGrup ? (
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ fontWeight: "700", fontSize: 13, color: C.txt, marginBottom: 12 }}>Tambah Slot Tetap Baru</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 4 }}>Hari</div>
                  <select value={templFormGrup.hari} onChange={e => setTemplFormGrup(p => ({ ...p, hari: e.target.value }))} style={{ ...sel, width: "100%" }}>
                    {["Ahad","Isnin","Selasa","Rabu","Khamis","Jumaat","Sabtu"].map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 4 }}>Waktu</div>
                  <select value={templFormGrup.waktu} onChange={e => setTemplFormGrup(p => ({ ...p, waktu: e.target.value }))} style={{ ...sel, width: "100%" }}>
                    {["Subuh","Duha","Jumaat","Maghrib","Isyak"].map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setTemplTunjukFormGrup(false)} style={{ flex: 1, padding: "9px", borderRadius: 9, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 13 }}>Batal</button>
                <button onClick={tambahTemplatGrup} style={{ flex: 2, padding: "9px", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 13, fontWeight: "700" }}>+ Tambah</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setTemplTunjukFormGrup(true)} style={{ width: "100%", padding: "12px", borderRadius: 10, border: `2px dashed ${C.navyTxt}50`, background: "transparent", cursor: "pointer", fontSize: 13, color: C.navyTxt, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Plus size={16} /> Tambah Slot Tetap Baru
            </button>
          )}
        </div>

        <button onClick={async () => { if (await sahkan({ tajuk: "Reset templat?", mesej: "Reset semua templat ke asal? Perubahan yang dibuat akan hilang.", labelYa: "Reset", bahaya: true })) resetTemplat() }} style={{ width: "100%", padding: "10px", marginTop: 10, borderRadius: 10, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12, color: C.txtMuted, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <RotateCcw size={13} /> Reset ke Templat Asal
        </button>
      </div>
    </div>
  )

  // ── BULAN EDIT ─────────────────────────────────────────────────────────────
  if (view === "bulan" && data) return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {pratontonPoster && (
        <div
          onClick={() => setPratontonPoster(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", zIndex: 10000,
                   display: "flex", flexDirection: "column", alignItems: "center",
                   justifyContent: "center", gap: 16 }}
        >
          <img
            src={pratontonPoster.dataUrl}
            alt="Preview Poster"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: "92vw", maxHeight: "78vh", borderRadius: 8,
                     boxShadow: "0 8px 40px rgba(0,0,0,0.6)", display: "block" }}
          />
          <div onClick={e => e.stopPropagation()} style={{ fontSize: 11, color: "rgba(255,255,255,0.55)", maxWidth: "92vw", textAlign: "center", wordBreak: "break-all" }}>
            {pratontonPoster.filename}
          </div>
          <div onClick={e => e.stopPropagation()} style={{ display: "flex", gap: 12 }}>
            <button
              onClick={() => setPratontonPoster(null)}
              style={{ padding: "10px 28px", borderRadius: 8, border: "1.5px solid #6b7280",
                       background: "#374151", color: "#fff", cursor: "pointer",
                       fontSize: 14, fontWeight: 600 }}
            >
              Tutup
            </button>
            <a
              href={pratontonPoster.dataUrl}
              download={pratontonPoster.filename}
              onClick={() => setPratontonPoster(null)}
              style={{ padding: "10px 28px", borderRadius: 8, border: "none",
                       background: "#7c3aed", color: "#fff", cursor: "pointer",
                       fontSize: 14, fontWeight: 700, textDecoration: "none",
                       display: "flex", alignItems: "center", gap: 6 }}
            >
              ⬇ Muat Turun
            </a>
            {pratontonPoster.isKad && (
              <button
                onClick={() => {
                  const { namaPenceramah: np, noTel, bulanLabel, takwimLabel: tl, dataUrl, filename: fn } = pratontonPoster
                  const sapaanPrefix = np.includes("Ustazah") ? "Ustazah" : "Ustaz"
                  const jenisTakwim = (tl || "TAKWIM KULIAH").replace("TAKWIM ", "").toLowerCase()
                  const mesej = `Assalamualaikum ${sapaanPrefix}, berikut disertakan takwim ${jenisTakwim} bulan ${bulanLabel} sebagai rujukan. Jika terdapat sebarang perubahan, mohon maklumkan kepada saya lebih awal. Terima kasih ${sapaanPrefix}.`
                  const no = (noTel || "").replace(/[^0-9]/g, "").replace(/^0/, "60")
                  if (!no) { notis("Sila tambah no. telefon dalam profil penceramah."); return }
                  // Buka chat ustaz terus dengan teks pre-filled
                  window.open(`https://wa.me/${no}?text=${encodeURIComponent(mesej)}`, "_blank")
                  // Auto-download image supaya boleh dilampirkan dalam chat
                  const a = document.createElement("a"); a.href = dataUrl; a.download = fn
                  document.body.appendChild(a); a.click(); document.body.removeChild(a)
                }}
                style={{ padding: "10px 20px", borderRadius: 8, border: "none",
                         background: "#25D366", color: "#fff", cursor: "pointer",
                         fontSize: 14, fontWeight: 700 }}
              >
                📲 Kongsi
              </button>
            )}
          </div>
        </div>
      )}
      {pratontonBendahari && bendahariLink && (
        <div style={{ position: "fixed", inset: 0, zIndex: 600, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "#1e3a5f", flexShrink: 0 }}>
            <button onClick={() => setPratontonBendahari(false)} aria-label="Kembali" style={{ background: "rgba(255,255,255,0.15)", border: "none", borderRadius: 7, color: "white", cursor: "pointer", padding: "5px 10px", fontSize: 12, fontWeight: "600", display: "flex", alignItems: "center", gap: 5 }}>
              <ArrowLeft size={14} /> Tutup Pratonton
            </button>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.65)", fontStyle: "italic" }}>Paparan Bendahari</span>
          </div>
          <div style={{ flex: 1, overflow: "auto" }}>
            <LaporanBendahari
              token={bendahariLink.split("bendahari=")[1]}
              onAdminLogin={() => setPratontonBendahari(false)}
              hideFab
            />
          </div>
        </div>
      )}
      {/* Navbar */}
      <div style={navbarStyle}>
        <button onClick={() => { setView("senarai"); setData(null); setBulanAktif(null) }} aria-label="Kembali" style={{ background: "none", border: "none", cursor: "pointer", padding: "8px 10px", display: "flex", alignItems: "center", color: "white" }}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "700", fontSize: 15, color: "white" }}>{bulanAktif?.label}</div>
          <div style={{ fontSize: 10, color: C.gold, letterSpacing: 0.5 }}>Biro Pendidikan dan Dakwah</div>
        </div>
        <div style={{ fontSize: 11, fontWeight: "600", paddingRight: 8, color: statusSimpan ? C.danger : simpanLoading ? C.gold : adaUbah ? C.gold : C.green }}>
          {statusSimpan ? "⚠ Gagal simpan" : simpanLoading ? "Menyimpan..." : adaUbah ? "● Belum simpan" : "✓ Tersimpan"}
        </div>
        <button onClick={() => setModalTetapanMasa(true)} aria-label="Tetapan masa waktu" style={{ background: "none", border: "none", cursor: "pointer", padding: "8px 10px", display: "flex", alignItems: "center", color: "white" }}>
          <Settings size={18} />
        </button>
      </div>

      <BannerSimpan status={statusSimpan} onCubaLagi={() => { setStatusSimpan(null); simpanSekarang() }} onMuatSemula={muatSemulaBulanAktif} onTimpa={timpaDenganVersiSaya} />

      {/* Tab selector */}
      <div style={{ display: "flex", background: C.card, borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
        {[{ key: "jadual", icon: <Calendar size={14} />, label: "Jadual" }, { key: "kewangan", icon: <Wallet size={14} />, label: "Laporan" }].map(({ key, icon, label }) => (
          <button key={key} onClick={() => setTab(key)} style={{ flex: 1, padding: "11px 0", border: "none", background: "none", cursor: "pointer", fontSize: 13, fontWeight: "700", color: tab === key ? C.navyTxt : C.txtMuted, borderBottom: tab === key ? `3px solid ${C.navyTxt}` : "3px solid transparent", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
            {icon} {label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "12px 12px 88px" }}>

        {/* ── TAB JADUAL ── */}
        {tab === "jadual" && (
          <>
          {data.minggu.map((minggu, mIdx) => {
          const buka = !!mingguBuka[mIdx]
          return (
            <div key={minggu.id || mIdx} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 12, overflow: "hidden" }}>
              <div style={{ background: C.navy, display: "flex", alignItems: "center", padding: "8px 12px", gap: 8 }}>
                <div style={{ flex: 1, cursor: "pointer" }} onClick={() => setMingguBuka(p => ({ ...p, [mIdx]: !buka }))}>
                  <div style={{ color: "white", fontWeight: "700", fontSize: 13 }}>Minggu {mIdx + 1}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.65)", marginTop: 1 }}>{minggu.slots.filter(s => !s.kewanganSahaja).length} slot kuliah</div>
                </div>
                <div style={{ display: "flex", alignItems: "center" }}>
                  {buka ? <ChevronDown size={16} color="white" style={{ cursor: "pointer" }} onClick={() => setMingguBuka(p => ({ ...p, [mIdx]: false }))} />
                        : <ChevronRight size={16} color="white" style={{ cursor: "pointer" }} onClick={() => setMingguBuka(p => ({ ...p, [mIdx]: true }))} />}
                </div>
              </div>
              {buka && (
                <div style={{ padding: "10px 10px 6px" }}>
                  {minggu.slots.map((slot, sIdx) => {
                    const isExp = expandSlot === slot.id
                    const isLepas = (() => {
                      if (slot.ditangguhJadual) return false
                      const iso = tarikhKeISO(slot.tarikh, bulanAktif?.bulan)
                      if (!iso) return false
                      const now = new Date()
                      const slotDay = new Date(iso + "T00:00:00")
                      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
                      if (slotDay < todayStart) return true
                      if (slotDay > todayStart) return false
                      return now.getHours() >= (WAKTU_CUTOFF_HOUR[slot.waktu] || 23)
                    })()
                    return (
                      <div key={slot.id} style={{ border: isExp ? `1.5px solid ${C.navyTxt}` : isLepas ? `1px solid ${C.green}80` : `1px solid ${C.border}`, borderRadius: 8, marginBottom: 8, overflow: "hidden", background: slot.kewanganSahaja ? C.warningLt : isLepas ? C.greenLt : C.bg }}>
                        <div style={{ display: "flex", alignItems: "center", padding: "8px 10px", gap: 8, background: isExp ? C.primaryLt : isLepas ? C.greenLt : "transparent", borderBottom: isExp ? `1px solid ${C.border}` : "none" }}>
                          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, cursor: "pointer", minWidth: 0 }} onClick={() => { setExpandSlot(isExp ? null : slot.id); setMenuSlot(null) }}>
                            <div style={{ minWidth: 38 }}>
                              <div style={{ fontSize: 11, fontWeight: "700", color: C.navyTxt }}>{formatTarikh(slot.tarikh) || "—"}</div>
                              <div style={{ fontSize: 9, color: C.txtMuted }}>{slot.hari}</div>
                            </div>
                            <span style={{ fontSize: 10, fontWeight: "600", padding: "1px 5px", borderRadius: 4, background: waktuWarna[slot.waktu] || C.bg, color: waktuText[slot.waktu] || C.txtMuted, whiteSpace: "nowrap" }}>{slot.waktu}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                <div style={{ fontSize: 11, fontWeight: "600", color: slot.ditangguhJadual ? C.danger : C.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{slot.penceramah || <span style={{ color: C.txtMuted }}>Penceramah...</span>}</div>
                                {isLepas && <span style={{ fontSize: 9, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: C.greenLt, color: C.green, whiteSpace: "nowrap", flexShrink: 0 }}>✓ Lepas</span>}
                                {slot.ditangguhJadual && <span style={{ fontSize: 9, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: C.dangerLt, color: C.danger, whiteSpace: "nowrap", flexShrink: 0 }}>Tangguh</span>}
                                {slot.kewanganSahaja && <span style={{ fontSize: 9, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: C.warningLt, color: C.warning, whiteSpace: "nowrap", flexShrink: 0 }}>Kew.</span>}
                              </div>
                              <div style={{ fontSize: 10, color: C.txtMuted, wordBreak: "break-word" }}>{getPengisian(slot) || "—"}</div>
                            </div>
                            {isExp ? <ChevronDown size={14} color={C.navyTxt} /> : <ChevronRight size={14} color={C.txtMuted} />}
                          </div>
                          <button onClick={e => { e.stopPropagation(); if (menuSlot === slot.id) { setMenuSlot(null); setPadamKonfirmSlot(null) } else { setMenuSlot(slot.id); setPadamKonfirmSlot(null) } }} style={{ padding: "4px", background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", flexShrink: 0 }}>
                            <MoreVertical size={15} />
                          </button>
                        </div>

                        {menuSlot === slot.id && (
                          padamKonfirmSlot === slot.id ? (
                            <div style={{ borderTop: `1px solid ${C.border}`, padding: "8px 12px", background: C.dangerLt, display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ flex: 1, fontSize: 12, color: C.danger }}>Padam slot ini?</span>
                              <button onClick={() => { kemas(d => { d.minggu[mIdx].slots.splice(sIdx, 1) }); setMenuSlot(null); setPadamKonfirmSlot(null); setExpandSlot(null) }} style={{ padding: "4px 12px", borderRadius: 6, border: "none", background: C.danger, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700" }}>Padam</button>
                              <button onClick={() => { setMenuSlot(null); setPadamKonfirmSlot(null) }} style={{ padding: "4px 10px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12 }}>Batal</button>
                            </div>
                          ) : (
                            <div style={{ borderTop: `1px solid ${C.border}`, background: C.bg }}>
                              <button onClick={() => { const baru = slotKosong(); kemas(d => { d.minggu[mIdx].slots.splice(sIdx + 1, 0, baru) }); setExpandSlot(baru.id); setMenuSlot(null) }} style={{ width: "100%", padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontSize: 12, color: C.navyTxt, display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
                                <Plus size={13} /> Tambah slot di bawah
                              </button>
                              <div style={{ height: 1, background: C.border, margin: "0 12px" }} />
                              <button onClick={() => setPadamKonfirmSlot(slot.id)} style={{ width: "100%", padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontSize: 12, color: C.danger, display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
                                <Trash2 size={13} /> Padam slot ini
                              </button>
                            </div>
                          )
                        )}

                        {isExp && (
                          <div style={{ padding: "10px", borderTop: `1px solid ${C.border}`, background: C.card, display: "flex", flexDirection: "column", gap: 8 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                              <div>
                                <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Tarikh</div>
                                <input type="date" value={tarikhKeISO(slot.tarikh, bulanAktif?.bulan)} onChange={e => { const v = e.target.value; kemas(d => { const s = d.minggu[mIdx].slots.find(s => s.id === slot.id); if (s) { s.tarikh = v; if (v) s.hari = DOW_HARI[new Date(v + "T00:00:00").getDay()] } }) }} style={inp} />
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Waktu</div>
                                <select value={slot.waktu} onChange={e => { kemasSlot(mIdx, slot.id, "waktu", e.target.value); kemasSlot(mIdx, slot.id, "jenisProgram", "") }} style={sel}>
                                  {WAKTU_OPTS.map(w => <option key={w}>{w}</option>)}
                                </select>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Jenis Program</div>
                                <select value={slot.jenisProgram || ""} onChange={e => kemasSlot(mIdx, slot.id, "jenisProgram", e.target.value)} style={sel}>
                                  <option value="">— {DEFAULT_PROGRAM[slot.waktu] || "Pilih Program"} —</option>
                                  {PROGRAM_OPTS.map(p => <option key={p} value={p}>{p}</option>)}
                                </select>
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Masa (pilihan — kosongkan untuk guna tetapan lalai {slot.waktu})</div>
                              <input value={slot.masaKustom || ""} onChange={e => kemasSlot(mIdx, slot.id, "masaKustom", e.target.value)} placeholder={getMasaSlot({ ...slot, masaKustom: "" })} style={inp} />
                            </div>
                            <div>
                              <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Penceramah</div>
                              <select value={cariPenceramah(slot.penceramah)?.nama ?? slot.penceramah} onChange={e => {
                                if (e.target.value === "__baru__") { setModalPenceramah(true); return }
                                const nama = e.target.value
                                kemasSlot(mIdx, slot.id, "penceramah", nama)
                                const profil = cariPenceramah(nama)
                                const pgl = (profil?.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
                                if (pgl.length === 1) {
                                  kemasSlot(mIdx, slot.id, "pengisian", [pgl[0].pengisian, kitabTeks(pgl[0])].filter(Boolean).join(" – "))
                                } else if (pgl.length > 1) {
                                  kemasSlot(mIdx, slot.id, "pengisian", "")
                                }
                              }} style={sel}>
                                <option value="">— Pilih penceramah —</option>
                                {slot.penceramah && !cariPenceramah(slot.penceramah) && <option value={slot.penceramah}>{slot.penceramah} ⚠️</option>}
                                {penceramahList.map(p => <option key={p.id} value={p.nama}>{p.nama}</option>)}
                                <option value="__baru__">＋ Tambah Penceramah Baru...</option>
                              </select>
                            </div>
                            {(() => {
                              const profil = cariPenceramah(slot.penceramah)
                              const pgl = (profil?.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
                              if (pgl.length === 1 && !slot.programRasmi) {
                                return (
                                  <div>
                                    <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Pengisian / Kitab</div>
                                    <div style={{ padding: "6px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, background: C.bg, color: C.txt }}>
                                      {[pgl[0].pengisian, kitabTeks(pgl[0])].filter(Boolean).join(" – ") || "—"}
                                    </div>
                                  </div>
                                )
                              }
                              if (pgl.length > 1 && !slot.programRasmi) {
                                return (
                                  <div>
                                    <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Pengisian / Kitab</div>
                                    <select value={slot.pengisian} onChange={e => kemasSlot(mIdx, slot.id, "pengisian", e.target.value)} style={sel}>
                                      <option value="">— Pilih pengisian —</option>
                                      {pgl.map((x, i) => { const v = [x.pengisian, kitabTeks(x)].filter(Boolean).join(" – "); return <option key={i} value={v}>{v}</option> })}
                                    </select>
                                  </div>
                                )
                              }
                              return (
                                <div>
                                  <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Tajuk Pengisian / Kitab</div>
                                  <input value={slot.pengisian} onChange={e => kemasSlot(mIdx, slot.id, "pengisian", e.target.value)} placeholder="cth: Sirah Nabawiyah" style={inp} />
                                </div>
                              )
                            })()}
                            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: C.txtMuted, cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!slot.muslimat} onChange={e => kemasSlot(mIdx, slot.id, "muslimat", e.target.checked)} style={{ width: 14, height: 14 }} />
                              Tiada Saguhati
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: C.txtMuted, cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!slot.solatTasbih} onChange={e => kemasSlot(mIdx, slot.id, "solatTasbih", e.target.checked)} style={{ width: 14, height: 14 }} />
                              Ada Solat Tasbih Sebelum Kuliah
                            </label>

                            <div style={{ borderTop: `1px dashed ${C.border}`, paddingTop: 8 }}>
                              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: slot.ditangguhJadual ? C.danger : C.txtMuted, cursor: "pointer", userSelect: "none", fontWeight: slot.ditangguhJadual ? "600" : "normal" }}>
                                <input type="checkbox" checked={!!slot.ditangguhJadual} onChange={e => kemasSlot(mIdx, slot.id, "ditangguhJadual", e.target.checked)} style={{ width: 14, height: 14, accentColor: "#b91c1c" }} />
                                Ditangguhkan
                              </label>
                              {slot.ditangguhJadual && (
                                <div style={{ marginTop: 6 }}>
                                  <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Nota (jika perlu)</div>
                                  <input value={slot.ganti || ""} onChange={e => kemasSlot(mIdx, slot.id, "ganti", e.target.value)} placeholder="Sebab atau catatan penangguhan..." style={{ ...inp, borderColor: "#fca5a5" }} />
                                </div>
                              )}
                            </div>

                            <div style={{ borderTop: `1px dashed ${C.border}`, paddingTop: 8 }}>
                              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: slot.kewanganSahaja ? "#854d0e" : C.txtMuted, cursor: "pointer", userSelect: "none", fontWeight: slot.kewanganSahaja ? "600" : "normal" }}>
                                <input type="checkbox" checked={!!slot.kewanganSahaja} onChange={e => kemasSlot(mIdx, slot.id, "kewanganSahaja", e.target.checked)} style={{ width: 14, height: 14, accentColor: "#854d0e" }} />
                                Laporan Kewangan Sahaja
                              </label>
                              {slot.kewanganSahaja && <div style={{ marginTop: 4, fontSize: 10, color: "#854d0e", paddingLeft: 8 }}>Slot ini tidak akan muncul dalam Jadual PDF</div>}
                            </div>

                            {!slot.programRasmi && !slot.ditangguhJadual && !slot.kewanganSahaja && (
                              <div style={{ borderTop: `1px dashed ${C.border}`, paddingTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                                {semPenceramah.find(p => p.nama === slot.penceramah)?.gambar_url && (
                                  <button
                                    onClick={() => janaPosterId(slot, mIdx + 1)}
                                    style={{
                                      width: "100%", padding: "8px", borderRadius: 8,
                                      border: "1.5px solid #7c3aed",
                                      background: "#f5f3ff", color: "#6d28d9",
                                      cursor: "pointer", fontSize: 12, fontWeight: "700",
                                      display: "flex", alignItems: "center", justifyContent: "center", gap: 7
                                    }}
                                  >
                                    🎨 Jana Poster
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
          })}
          </>
        )}

        {/* ── TAB KEWANGAN ── */}
        {tab === "kewangan" && (
          <>
            {bendahariLink && (
              <div style={{ background: C.greenLt, border: "1.5px solid #86efac", borderRadius: 10, padding: "9px 12px", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 10, color: C.green, fontWeight: "700", marginBottom: 2 }}>Link Laporan Bendahari</div>
                  <div style={{ fontSize: 10, color: C.green, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{bendahariLink}</div>
                </div>
                <button
                  onClick={() => setPratontonBendahari(true)}
                  style={{ padding: "6px 10px", borderRadius: 7, border: `1.5px solid ${C.navyTxt}`, background: "white", color: C.navyTxt, cursor: "pointer", fontSize: 11, fontWeight: "700", flexShrink: 0, whiteSpace: "nowrap" }}
                >
                  Pratonton
                </button>
                <button
                  onClick={() => { navigator.clipboard.writeText(bendahariLink); setSalinLink(true); setTimeout(() => setSalinLink(false), 2500) }}
                  style={{ padding: "6px 12px", borderRadius: 7, border: `1.5px solid ${C.wa}`, background: salinLink ? C.wa : "white", color: salinLink ? "white" : C.green, cursor: "pointer", fontSize: 11, fontWeight: "700", flexShrink: 0, whiteSpace: "nowrap" }}
                >
                  {salinLink ? "✓ Disalin!" : "Salin Link"}
                </button>
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 7, marginBottom: 12 }}>
              {[["Baki Lalu", `RM ${bakiLaluTotal}`, C.purple], ["Diagihkan", `RM ${totalAgihan}`, C.navyTxt], ["Tersedia", `RM ${bakiLaluTotal + totalAgihan}`, C.green], ["Dibayar", `RM ${totalDibayar}`, C.green], ["Anjakan", `RM ${totalGanjak}`, C.warning], ["Baki Akhir", `RM ${baki}`, baki >= 0 ? C.green : C.danger]].map(([l, v, c]) => (
                <div key={l} style={{ background: C.card, border: `1.5px solid ${c}20`, borderRadius: 9, padding: "7px 9px" }}>
                  <div style={{ fontSize: 9, color: C.txtMuted, fontWeight: "600", marginBottom: 1 }}>{l}</div>
                  <div style={{ fontSize: 13, fontWeight: "700", color: c }}>{v}</div>
                </div>
              ))}
            </div>

            <div style={{ background: C.purpleLt, border: `1.5px solid ${C.purple}`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
              <div style={{ fontWeight: "700", color: C.purple, fontSize: 12, marginBottom: 10 }}>Baki Anjakan Bulan Lalu</div>
              {/* Baris Subuh */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                <input type="checkbox" id="bakiSubuhChk" checked={(data.bakiLalu.subuhSet || 0) > 0} onChange={e => kemas(d => { d.bakiLalu.subuhSet = e.target.checked ? (d.bakiLalu.subuhSet > 0 ? d.bakiLalu.subuhSet : 1) : 0 })} style={{ width: 15, height: 15, cursor: "pointer", accentColor: C.purple, flexShrink: 0 }} />
                <label htmlFor="bakiSubuhChk" style={{ fontSize: 11, color: C.purple, fontWeight: "600", minWidth: 80, cursor: "pointer" }}>Subuh</label>
                <input type="number" min={0} value={data.bakiLalu.subuhSet || 0} onChange={e => kemas(d => { d.bakiLalu.subuhSet = Math.max(0, Number(e.target.value) || 0) })} onFocus={e => e.target.select()} style={{ ...inp, width: 52, textAlign: "center" }} />
                <span style={{ fontSize: 10, color: C.purple }}>slot</span>
                <span style={{ fontSize: 10, color: "#94a3b8", flex: 1 }}>× RM150</span>
                <span style={{ fontSize: 12, fontWeight: "800", color: C.purple }}>RM {(data.bakiLalu.subuhSet || 0) * 150}</span>
              </div>
              {/* Baris Selain Subuh */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <input type="checkbox" id="bakiSelainChk" checked={(data.bakiLalu.selainSubuhSet || 0) > 0} onChange={e => kemas(d => { d.bakiLalu.selainSubuhSet = e.target.checked ? (d.bakiLalu.selainSubuhSet > 0 ? d.bakiLalu.selainSubuhSet : 1) : 0 })} style={{ width: 15, height: 15, cursor: "pointer", accentColor: C.purple, flexShrink: 0 }} />
                <label htmlFor="bakiSelainChk" style={{ fontSize: 11, color: C.purple, fontWeight: "600", minWidth: 80, cursor: "pointer" }}>Selain Subuh</label>
                <input type="number" min={0} value={data.bakiLalu.selainSubuhSet || 0} onChange={e => kemas(d => { d.bakiLalu.selainSubuhSet = Math.max(0, Number(e.target.value) || 0) })} onFocus={e => e.target.select()} style={{ ...inp, width: 52, textAlign: "center" }} />
                <span style={{ fontSize: 10, color: C.purple }}>slot</span>
                <span style={{ fontSize: 10, color: "#94a3b8", flex: 1 }}>× RM100</span>
                <span style={{ fontSize: 12, fontWeight: "800", color: C.purple }}>RM {(data.bakiLalu.selainSubuhSet || 0) * 100}</span>
              </div>
              {/* Jumlah auto */}
              <div style={{ borderTop: `1px solid ${C.purple}40`, paddingTop: 8, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 10, color: C.purple, fontWeight: "600" }}>Jumlah Baki:</span>
                <span style={{ fontSize: 15, fontWeight: "800", color: C.purple }}>RM {bakiLaluTotal}</span>
              </div>
              <input value={data.bakiLalu.catatan} onChange={e => kemas(d => { d.bakiLalu.catatan = e.target.value })} placeholder="Catatan baki lalu..." style={{ ...inp, fontSize: 11 }} />
            </div>

            <div style={{ background: C.card, border: `1.5px solid ${C.navyTxt}30`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontWeight: "700", color: C.navyTxt, fontSize: 12 }}>Agihan Bendahari</div>
                <div style={{ fontSize: 13, fontWeight: "800", color: C.navyTxt }}>RM {totalAgihan}</div>
              </div>
              {(data.agihan || []).map((a, aIdx) => {
                const sp = slotPermulaan[aIdx]
                const spLabel = sp ? `${formatTarikh(sp.tarikh)||sp.tarikh} ${sp.hari} ${sp.waktu}` : (aIdx === 0 ? "Slot pertama bulan ini" : "—")
                return (
                  <div key={a.id} style={{ marginBottom: 7 }}>
                    <div style={{ fontSize: 10, color: C.navyTxt, marginBottom: 3, fontStyle: "italic" }}>Bermula: {spLabel}</div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="number" value={a.jumlah} onChange={e => kemas(d => { d.agihan[aIdx].jumlah = Number(e.target.value) || 0 })} onFocus={e => e.target.select()} placeholder="RM" style={{ ...inp, flex: 1, fontSize: 12 }} />
                      <button onClick={() => kemas(d => { d.agihan.splice(aIdx, 1) })} style={{ padding: "6px 8px", borderRadius: 7, border: "none", background: "none", cursor: "pointer", color: C.danger, flexShrink: 0 }}><Trash2 size={14} /></button>
                    </div>
                  </div>
                )
              })}
              <button onClick={() => kemas(d => { d.agihan.push(agihKosong()) })} style={{ width: "100%", padding: "7px", borderRadius: 8, border: `1px dashed ${C.navyTxt}50`, background: "transparent", cursor: "pointer", fontSize: 12, color: C.navyTxt, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}><Plus size={13} /> Tambah Agihan</button>
            </div>

            {data.minggu.map((minggu, mIdx) => {
              const buka = !!mingguBuka[mIdx]
              const dibayarMinggu = minggu.slots.filter(s => !s.muslimat && !s.ditangguhJadual).reduce((a, s) => s.sebenar ? a + (s.kadar || 0) + (s.sarapan || 0) : a, 0)
              return (
                <div key={minggu.id || mIdx} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 12, overflow: "hidden" }}>
                  <div style={{ background: C.navy, display: "flex", alignItems: "center", padding: "8px 12px", gap: 8 }}>
                    <div style={{ flex: 1, cursor: "pointer" }} onClick={() => setMingguBuka(p => ({ ...p, [mIdx]: !buka }))}>
                      <div style={{ color: "white", fontWeight: "700", fontSize: 13 }}>Minggu {mIdx + 1}</div>
                      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.65)", marginTop: 1 }}>Dibayar: RM {dibayarMinggu}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center" }}>
                      {buka ? <ChevronDown size={16} color="white" style={{ cursor: "pointer" }} onClick={() => setMingguBuka(p => ({ ...p, [mIdx]: false }))} />
                            : <ChevronRight size={16} color="white" style={{ cursor: "pointer" }} onClick={() => setMingguBuka(p => ({ ...p, [mIdx]: true }))} />}
                    </div>
                  </div>
                  {buka && (
                    <div style={{ padding: "10px 10px 6px" }}>
                      {minggu.slots.filter(s => !s.muslimat && !s.ditangguhJadual).map((slot) => {
                        const isExp = expandSlot === slot.id
                        const dibayar = slot.sebenar ? (slot.kadar || 0) + (slot.sarapan || 0) : 0
                        return (
                          <div key={slot.id} style={{ border: isExp ? `1.5px solid ${C.navyTxt}` : `1px solid ${C.border}`, borderRadius: 8, marginBottom: 8, overflow: "hidden", background: slot.dariGanjak ? C.warningLt : C.bg }}>
                            <div style={{ display: "flex", alignItems: "center", padding: "8px 10px", gap: 8, background: isExp ? C.primaryLt : "transparent", borderBottom: isExp ? `1px solid ${C.border}` : "none" }}>
                              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, cursor: "pointer", minWidth: 0 }} onClick={() => { setExpandSlot(isExp ? null : slot.id); setMenuSlot(null) }}>
                                <div style={{ minWidth: 38 }}>
                                  <div style={{ fontSize: 11, fontWeight: "700", color: C.navyTxt }}>{formatTarikh(slot.tarikh) || "—"}</div>
                                  <div style={{ fontSize: 9, color: C.txtMuted }}>{slot.hari}</div>
                                </div>
                                {slot.kewanganSahaja && <span style={{ fontSize: 9, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: "#fef9c3", color: "#854d0e", whiteSpace: "nowrap", flexShrink: 0 }}>Kew.</span>}
                                <span style={{ fontSize: 10, fontWeight: "600", padding: "1px 5px", borderRadius: 4, background: waktuWarna[slot.waktu] || C.bg, color: waktuText[slot.waktu] || C.txtMuted, whiteSpace: "nowrap" }}>{slot.waktu}</span>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: 11, fontWeight: "600", color: C.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{slot.penceramah || <span style={{ color: C.txtMuted }}>Penceramah...</span>}</div>
                                </div>
                                {slot.status && <span style={{ fontSize: 10, fontWeight: "600", color: statusWarna[slot.status] || C.txtMuted, whiteSpace: "nowrap" }}>{slot.status}</span>}
                                {(slot.anjakanKe || slot.anjakanDari) && <span style={{ fontSize: 9, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: "#fef3c7", color: "#92400e", whiteSpace: "nowrap", flexShrink: 0 }}>Anjakan</span>}
                                <div style={{ fontSize: 11, fontWeight: "700", color: dibayar > 0 ? C.green : C.txtMuted, minWidth: 36, textAlign: "right" }}>{dibayar > 0 ? `RM${dibayar}` : slot.kadar > 0 ? "—" : ""}</div>
                                {isExp ? <ChevronDown size={14} color={C.navyTxt} /> : <ChevronRight size={14} color={C.txtMuted} />}
                              </div>
                              <button onClick={e => { e.stopPropagation(); if (menuSlot === slot.id) { setMenuSlot(null); setPadamKonfirmSlot(null) } else { setMenuSlot(slot.id); setPadamKonfirmSlot(null) } }} style={{ padding: "4px", background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", flexShrink: 0 }}>
                                <MoreVertical size={15} />
                              </button>
                            </div>

                            {menuSlot === slot.id && (
                              padamKonfirmSlot === slot.id ? (
                                <div style={{ borderTop: `1px solid ${C.border}`, padding: "8px 12px", background: C.dangerLt, display: "flex", alignItems: "center", gap: 8 }}>
                                  <span style={{ flex: 1, fontSize: 12, color: C.danger }}>Padam slot ini?</span>
                                  <button onClick={() => { kemas(d => { const real = d.minggu[mIdx].slots.findIndex(x => x.id === slot.id); if (real >= 0) d.minggu[mIdx].slots.splice(real, 1) }); setMenuSlot(null); setPadamKonfirmSlot(null); setExpandSlot(null) }} style={{ padding: "4px 12px", borderRadius: 6, border: "none", background: C.danger, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700" }}>Padam</button>
                                  <button onClick={() => { setMenuSlot(null); setPadamKonfirmSlot(null) }} style={{ padding: "4px 10px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12 }}>Batal</button>
                                </div>
                              ) : (
                                <div style={{ borderTop: `1px solid ${C.border}`, background: C.bg }}>
                                  <button onClick={() => setPadamKonfirmSlot(slot.id)} style={{ width: "100%", padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontSize: 12, color: C.danger, display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
                                    <Trash2 size={13} /> Padam slot ini
                                  </button>
                                </div>
                              )
                            )}

                            {isExp && (
                              <div style={{ padding: "10px", borderTop: `1px solid ${C.border}`, background: C.card, display: "flex", flexDirection: "column", gap: 8 }}>
                                <div style={{ background: C.bg, borderRadius: 7, padding: "7px 10px", fontSize: 11 }}>
                                  <span style={{ fontWeight: "600", color: C.txt }}>{formatTarikh(slot.tarikh) || "—"} {slot.hari} · {slot.waktu}</span>
                                  {slot.pengisian && <span style={{ color: C.txtMuted, marginLeft: 6 }}>{slot.pengisian.split(" – ")[0]}</span>}
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: slot.waktu === "Subuh" ? "1fr 1fr 1fr" : "1fr 1fr", gap: 8 }}>
                                  <div>
                                    <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Status</div>
                                    <select value={slot.status} onChange={e => {
                                      const val = e.target.value
                                      kemasSlot(mIdx, slot.id, "status", val)
                                      if (val === "Hadir" || val === "Ganti") kemasSlot(mIdx, slot.id, "sebenar", true)
                                      if (val !== "Hadir" && val !== "Ganti") kemasSlot(mIdx, slot.id, "sebenar", false)
                                      if (val === "Tangguh") kemasSlot(mIdx, slot.id, "ganti", "Tiada Pengganti")
                                      if (val !== "Tangguh" && slot.ganti === "Tiada Pengganti") kemasSlot(mIdx, slot.id, "ganti", "")
                                    }} style={sel}>
                                      {STATUS_OPTS.map(o => <option key={o} value={o}>{o || "— Belum isi —"}</option>)}
                                    </select>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Sagu Hati (RM)</div>
                                    <input type="number" value={slot.kadar} onChange={e => kemasSlot(mIdx, slot.id, "kadar", Number(e.target.value) || 0)} onFocus={e => e.target.select()} style={inp} />
                                  </div>
                                  {slot.waktu === "Subuh" && (
                                    <div>
                                      <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Sarapan (RM)</div>
                                      <input type="number" value={slot.sarapan} onChange={e => kemasSlot(mIdx, slot.id, "sarapan", Number(e.target.value) || 0)} onFocus={e => e.target.select()} style={inp} />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  {slot.status === "Ganti" && (
                                    <>
                                      <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Nama Pengganti</div>
                                      <select value={slot.ganti} onChange={e => kemasSlot(mIdx, slot.id, "ganti", e.target.value)} style={sel}>
                                        <option value="">— Pilih pengganti —</option>
                                        {slot.ganti && !cariPenceramah(slot.ganti) && <option value={slot.ganti}>{slot.ganti}</option>}
                                        {penceramahList.map(p => <option key={p.id} value={p.nama}>{p.nama}</option>)}
                                      </select>
                                    </>
                                  )}
                                  {slot.status === "Tangguh" && (
                                    <>
                                      <div style={{ fontSize: 10, color: "#d97706", marginTop: 2, marginBottom: 6 }}>Saguhati akan dianjakkan ke slot seterusnya</div>
                                      <div style={{ fontSize: 10, color: "#d97706", marginBottom: 3 }}>Anjakan ke slot (auto-kira atau isi manual)</div>
                                      <input value={slot.anjakanKe || ""} onChange={e => kemasSlot(mIdx, slot.id, "anjakanKe", e.target.value)} placeholder="cth: 8 Jun Isnin Maghrib" style={{ ...inp, borderColor: slot.anjakanKe ? "#d97706" : undefined }} />
                                    </>
                                  )}
                                  {slot.status !== "Ganti" && slot.status !== "Tangguh" && (
                                    <>
                                      <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Nota</div>
                                      <input value={slot.ganti} onChange={e => kemasSlot(mIdx, slot.id, "ganti", e.target.value)} placeholder="Catatan tambahan..." style={inp} />
                                    </>
                                  )}
                                </div>
                                <div style={{ display: "flex", gap: 16 }}>
                                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer" }}>
                                    <input type="checkbox" checked={slot.sebenar} onChange={e => kemasSlot(mIdx, slot.id, "sebenar", e.target.checked)} style={{ accentColor: C.green, width: 15, height: 15 }} />
                                    <span style={{ color: slot.sebenar ? "#16a34a" : C.txt, fontWeight: slot.sebenar ? "700" : "400" }}>Sagu hati diberikan</span>
                                  </label>
                                </div>
                                {slot.sebenar && (
                                  <div style={{ marginTop: 8 }}>
                                    <div style={{ fontSize: 10, color: "#d97706", marginBottom: 3 }}>Anjakan dari slot tangguh (jika ada)</div>
                                    <input value={slot.anjakanDari || ""} onChange={e => kemasSlot(mIdx, slot.id, "anjakanDari", e.target.value)} placeholder="cth: 1 Jun Isnin Maghrib" style={{ ...inp, borderColor: slot.anjakanDari ? "#d97706" : undefined }} />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                      <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 8px", background: C.primaryLt, borderRadius: 7, marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: C.navyTxt }}>Dibayar minggu ini:</span>
                        <span style={{ fontSize: 11, fontWeight: "700", color: C.green }}>RM {dibayarMinggu}</span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

          </>
        )}
      </div>

      {/* Modal pratonton Laporan PDF */}
      {praLaporanState && (
        <div style={{ position: "fixed", inset: 0, zIndex: 20000, background: "rgba(0,0,0,0.92)", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: C.navy, flexShrink: 0 }}>
            <span style={{ fontSize: 14, fontWeight: "700", color: "white" }}>Pratonton Laporan PDF</span>
            <button onClick={() => { URL.revokeObjectURL(praLaporanState.url); setPraLaporanState(null) }} style={{ background: "none", border: "none", cursor: "pointer", padding: 4, display: "flex" }}>
              <X size={20} color="white" />
            </button>
          </div>
          <div style={{ flex: 1, overflow: "auto", background: "#94a3b8", padding: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            {(praLaporanState.pages || []).map((src, i) => (
              <img
                key={i}
                src={src}
                alt={`Halaman ${i + 1}`}
                style={{ width: "100%", maxWidth: 1000, height: "auto", boxShadow: "0 2px 12px rgba(0,0,0,0.3)", background: "#fff" }}
              />
            ))}
          </div>
          <div style={{ padding: "12px 16px", background: C.navy, display: "flex", gap: 10, flexShrink: 0 }}>
            <button onClick={() => { URL.revokeObjectURL(praLaporanState.url); setPraLaporanState(null) }} style={{ flex: 1, padding: "12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.3)", background: "none", color: "white", cursor: "pointer", fontSize: 14, fontWeight: "600" }}>
              Tutup
            </button>
            <button onClick={() => { const a = document.createElement("a"); a.href = praLaporanState.url; a.download = praLaporanState.namaFail; a.click() }} style={{ flex: 2, padding: "12px", borderRadius: 10, border: "none", background: C.green, color: "white", cursor: "pointer", fontSize: 14, fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Download size={16} /> Muat Turun
            </button>
          </div>
        </div>
      )}

      {/* Modal pratonton PDF */}
      {praState && (
        <div style={{ position: "fixed", inset: 0, zIndex: 20000, background: "rgba(0,0,0,0.92)", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: C.navy, flexShrink: 0 }}>
            <span style={{ fontSize: 14, fontWeight: "700", color: "white" }}>Pratonton PDF</span>
            <button onClick={() => { URL.revokeObjectURL(praState.url); setPraState(null) }} style={{ background: "none", border: "none", cursor: "pointer", padding: 4, display: "flex" }}>
              <X size={20} color="white" />
            </button>
          </div>
          <div style={{ flex: 1, overflow: "auto", background: "#94a3b8", padding: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            {(praState.pages || []).map((src, i) => (
              <img key={i} src={src} alt={`Halaman ${i + 1}`}
                style={{ width: "100%", maxWidth: 1587, height: "auto", boxShadow: "0 2px 12px rgba(0,0,0,0.3)", background: "#fff" }} />
            ))}
          </div>
          <div style={{ padding: "12px 16px", background: C.navy, display: "flex", gap: 10, flexShrink: 0 }}>
            <button onClick={() => { URL.revokeObjectURL(praState.url); setPraState(null) }} style={{ flex: 1, padding: "12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.3)", background: "none", color: "white", cursor: "pointer", fontSize: 14, fontWeight: "600" }}>
              Tutup
            </button>
            <button onClick={() => { const a = document.createElement("a"); a.href = praState.url; a.download = praState.namaFail; a.click() }} style={{ flex: 2, padding: "12px", borderRadius: 10, border: "none", background: C.green, color: "white", cursor: "pointer", fontSize: 14, fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Download size={16} /> Muat Turun
            </button>
          </div>
        </div>
      )}

      {/* Speed-dial FAB — tab jadual */}
      {data && bulanAktif && tab === "jadual" && (
        <>
          <div style={{ position: "fixed", bottom: 24, right: 16, zIndex: 9000, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
            {showFabMenu && (
              <button
                onClick={() => { setShowFabMenu(false); janaJadualCetak() }}
                disabled={cetakLoading}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 24, border: "none", background: cetakLoading ? C.txtMuted : C.navy, color: "white", cursor: cetakLoading ? "not-allowed" : "pointer", fontSize: 13, fontWeight: "700", boxShadow: "0 4px 14px rgba(0,0,0,0.25)", whiteSpace: "nowrap" }}
              >
                <FileText size={15} />
                {cetakLoading ? "Menjana..." : "Jadual A2"}
              </button>
            )}
            {showFabMenu && (
              <button
                onClick={() => { setShowFabMenu(false); janaJadualWA() }}
                disabled={waLoading}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 24, border: "none", background: waLoading ? C.txtMuted : "#0d9488", color: "white", cursor: waLoading ? "not-allowed" : "pointer", fontSize: 13, fontWeight: "700", boxShadow: "0 4px 14px rgba(0,0,0,0.25)", whiteSpace: "nowrap" }}
              >
                <FileText size={15} />
                {waLoading ? "Menjana..." : "Jadual WA"}
              </button>
            )}
            {showFabMenu && (
              <button
                onClick={() => { setShowFabMenu(false); setShowSenaraiKad(true) }}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 24, border: "none", background: "#0891b2", color: "white", cursor: "pointer", fontSize: 13, fontWeight: "700", boxShadow: "0 4px 14px rgba(0,0,0,0.25)", whiteSpace: "nowrap" }}
              >
                🗓️ Jana Kad
              </button>
            )}
            <button
              onClick={() => setShowFabMenu(v => !v)}
              style={{ width: 52, height: 52, borderRadius: "50%", border: "none", background: showFabMenu ? "#64748b" : C.navy, color: "white", cursor: "pointer", fontSize: 22, boxShadow: "0 4px 18px rgba(0,0,0,0.30)", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              {showFabMenu ? "✕" : "+"}
            </button>
          </div>
        </>
      )}

      {/* FAB Laporan PDF — tab laporan sahaja */}
      {data && bulanAktif && tab !== "jadual" && (
        <button
          onClick={janaLaporanPDF}
          disabled={laporanLoading}
          style={{ position: "fixed", bottom: 24, right: 16, display: "flex", alignItems: "center", gap: 8, padding: "12px 18px", borderRadius: 28, border: "none", background: laporanLoading ? C.txtMuted : C.navy, color: "white", cursor: laporanLoading ? "not-allowed" : "pointer", fontSize: 13, fontWeight: "700", boxShadow: "0 4px 18px rgba(0,0,0,0.28)", whiteSpace: "nowrap", zIndex: 9000 }}
        >
          <FileText size={16} />
          {laporanLoading ? "Menjana..." : "Laporan PDF"}
        </button>
      )}

      {/* Senarai kad penceramah modal */}
      {showSenaraiKad && data && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={() => setShowSenaraiKad(false)}>
          <div style={{ background: C.card, borderRadius: "16px 16px 0 0", width: "100%", maxWidth: 480, maxHeight: "75vh", display: "flex", flexDirection: "column" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 16px 14px", flexShrink: 0 }}>
              <div style={{ fontWeight: "800", fontSize: 15, color: C.txt }}>Jana Kad Penceramah</div>
              <button onClick={() => setShowSenaraiKad(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={20} color={C.txtMuted} /></button>
            </div>
            <div style={{ overflowY: "auto", flex: 1, padding: "0 16px 40px" }}>
              {(() => {
                const unikPenceramah = Object.entries(
                  (data.minggu || []).flatMap(mg => mg.slots || [])
                    .filter(s => s.penceramah && !s.ditangguhJadual && !s.kewanganSahaja)
                    .reduce((acc, s) => { acc[s.penceramah] = (acc[s.penceramah] || 0) + 1; return acc }, {})
                ).sort(([a], [b]) => a.localeCompare(b))
                if (!unikPenceramah.length) return <div style={{ color: C.txtMuted, fontSize: 13, textAlign: "center", padding: "24px 0" }}>Tiada penceramah dalam bulan ini.</div>
                return unikPenceramah.map(([nama, bilSlot]) => (
                  <button key={nama} onClick={async () => { setShowSenaraiKad(false); await janaKadPenceramah(nama) }} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", borderRadius: 9, border: `1px solid ${C.border}`, background: C.bg, cursor: "pointer", marginBottom: 8, textAlign: "left" }}>
                    <div style={{ fontWeight: "700", fontSize: 14, color: C.txt }}>{nama}</div>
                    <div style={{ fontSize: 12, color: C.txtMuted, whiteSpace: "nowrap", marginLeft: 8 }}>{bilSlot} slot</div>
                  </button>
                ))
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Tetapan Masa Waktu modal */}
      {modalTetapanMasa && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ background: C.card, borderRadius: "16px 16px 0 0", width: "100%", maxWidth: 480, maxHeight: "75vh", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 16px 14px", flexShrink: 0 }}>
              <div style={{ fontWeight: "800", fontSize: 15, color: C.txt }}>Tetapan Masa Waktu</div>
              <button onClick={() => setModalTetapanMasa(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={20} color={C.txtMuted} /></button>
            </div>
            <div style={{ overflowY: "auto", flex: 1, padding: "0 16px 40px" }}>
              <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 14 }}>
                Teks masa ini dipapar pada poster, kad penceramah dan mesej WhatsApp bagi setiap waktu. Ubah mengikut keperluan masjid.
              </div>
              {WAKTU_OPTS.map(w => (
                <div key={w} style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>{w}</div>
                  <input value={masaWaktu[w] ?? ""} onChange={e => kemasMasaWaktu(w, e.target.value)} placeholder={WAKTU_MASA_DEFAULT[w]} style={inp} />
                </div>
              ))}
              <button onClick={() => { setMasaWaktu({ ...WAKTU_MASA_DEFAULT }); try { localStorage.removeItem("alc_biro_masa_waktu") } catch { /* abaikan */ } }} style={{ width: "100%", padding: "9px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", color: C.txtMuted, cursor: "pointer", fontSize: 12, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <RotateCcw size={13} /> Set semula ke lalai
              </button>

              <div style={{ height: 1, background: C.border, margin: "20px 0 16px" }} />
              <div style={{ fontWeight: "800", fontSize: 14, color: C.txt, marginBottom: 6 }}>Tetapan Masa Program</div>
              <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 14 }}>
                Sesetengah program (cth Khujakan, Kelas Jenazah, Tahsin) ada masa tersendiri yang lari daripada masa lalai waktu di atas. Dipadankan ikut nama topik pengisian — kosongkan untuk guna masa lalai waktu.
              </div>
              {Object.keys(masaProgram).map(nama => (
                <div key={nama} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 3 }}>
                    <div style={{ fontSize: 10, color: C.txtMuted }}>{nama}</div>
                    {!(nama in PROGRAM_MASA_DEFAULT) && (
                      <button onClick={() => buangMasaProgram(nama)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: C.danger }}><X size={13} /></button>
                    )}
                  </div>
                  <input value={masaProgram[nama] ?? ""} onChange={e => kemasMasaProgram(nama, e.target.value)} placeholder={PROGRAM_MASA_DEFAULT[nama] || ""} style={inp} />
                </div>
              ))}
              <datalist id="biro-masa-program-cadangan">{PENGISIAN_JENIS.map(p => <option key={p} value={p} />)}</datalist>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <input value={programBaruNama} onChange={e => setProgramBaruNama(e.target.value)} placeholder="Nama topik pengisian (cth: Tajwid & Tafsir)" list="biro-masa-program-cadangan" onKeyDown={e => e.key === "Enter" && tambahMasaProgram()} style={{ ...inp, flex: 1 }} />
                <button onClick={tambahMasaProgram} style={{ padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>+ Tambah</button>
              </div>
              <button onClick={() => { setMasaProgram({ ...PROGRAM_MASA_DEFAULT }); try { localStorage.removeItem("alc_biro_masa_program") } catch { /* abaikan */ } }} style={{ width: "100%", padding: "9px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", color: C.txtMuted, cursor: "pointer", fontSize: 12, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <RotateCcw size={13} /> Set semula ke lalai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Penceramah modal */}
      {modalPenceramah && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ background: C.card, borderRadius: "16px 16px 0 0", width: "100%", maxWidth: 480, maxHeight: "75vh", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 16px 14px", flexShrink: 0 }}>
              <div style={{ fontWeight: "800", fontSize: 15, color: C.txt }}>Senarai Penceramah</div>
              <button onClick={() => setModalPenceramah(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={20} color={C.txtMuted} /></button>
            </div>
            <div style={{ overflowY: "auto", flex: 1, padding: "0 16px 40px" }}>
            {semPenceramah.length === 0 && (
              <button onClick={muatPenceramahSediaAda} style={{ width: "100%", padding: "10px", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, marginBottom: 10 }}>
                Muat Senarai Penceramah Sedia Ada ({PENCERAMAH_SEDIA_ADA.length} orang)
              </button>
            )}
            <div style={{ display: "flex", gap: 8, marginBottom: semPenceramah.length > 0 ? 6 : 14 }}>
              <input value={penceramahBaru} onChange={e => setPenceramahBaru(e.target.value)} placeholder="Nama penceramah baru..." onKeyDown={e => e.key === "Enter" && tambahPenceramah()} style={{ ...inp, flex: 1 }} />
              <button onClick={tambahPenceramah} style={{ padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>+ Tambah</button>
            </div>
            {semPenceramah.length === 0 && (
              <button onClick={muatPenceramahSediaAda} style={{ width: "100%", padding: "10px", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, marginBottom: 10 }}>
                Muat Senarai Penceramah Lalai ({PENCERAMAH_SEDIA_ADA.length} orang)
              </button>
            )}
            {semPenceramah.map(p => {
              const isEdit = editPenceramah?.id === p.id
              return (
                <div key={p.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ display: "flex", alignItems: "center", padding: "10px 4px", gap: 8, cursor: "pointer" }} onClick={() => setEditPenceramah(isEdit ? null : { id: p.id, nama: p.nama, gambar_url: p.gambar_url || "", no_tel: p.no_tel || "", pengisian_list: p.pengisian_list?.length ? [...p.pengisian_list] : [{ pengisian: "", kitab: "" }] })}>
                    <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8 }}>
                      {p.gambar_url && <img src={p.gambar_url} alt="" style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 6, border: `1px solid ${C.border}`, flexShrink: 0 }} />}
                      <div>
                        <div style={{ fontSize: 13, fontWeight: "600", color: p.aktif ? C.txt : C.txtMuted, textDecoration: p.aktif ? "none" : "line-through" }}>{p.nama}</div>
                        {!isEdit && p.pengisian_list?.filter(x => x.pengisian || kitabTeks(x)).map((x, i) => <div key={i} style={{ fontSize: 10, color: C.txtMuted, marginTop: i === 0 ? 2 : 1 }}>{[x.pengisian, kitabTeks(x)].filter(Boolean).join(" – ")}</div>)}
                      </div>
                    </div>
                    <button onClick={e => { e.stopPropagation(); togolPenceramah(p.id, p.aktif) }} style={{ padding: "4px 10px", borderRadius: 6, border: `1px solid ${p.aktif ? C.border : C.primary}`, background: p.aktif ? C.card : `${C.primary}15`, cursor: "pointer", fontSize: 11, color: p.aktif ? C.txtMuted : C.primary, fontWeight: "600", flexShrink: 0 }}>
                      {p.aktif ? "Nyahaktif" : "Aktifkan"}
                    </button>
                    {isEdit ? <ChevronDown size={14} color={C.txtMuted} style={{ flexShrink: 0 }} /> : <ChevronRight size={14} color={C.txtMuted} style={{ flexShrink: 0 }} />}
                  </div>
                  {isEdit && (
                    <div style={{ padding: "8px 4px 12px", background: C.bg, borderTop: `1px solid ${C.border}` }}>
                      <div style={{ marginBottom: 8 }}>
                        <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 3 }}>Nama</div>
                        <input value={editPenceramah.nama} onChange={e => setEditPenceramah(p => ({ ...p, nama: e.target.value }))} style={inp} />
                      </div>
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 4 }}>Gambar Penceramah</div>
                        {editPenceramah.gambar_url ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <img src={editPenceramah.gambar_url} alt="" style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 8, border: `1px solid ${C.border}` }} />
                            <button onClick={() => setEditPenceramah(p => ({ ...p, gambar_url: "" }))} style={{ fontSize: 11, color: C.danger, background: "none", border: "none", cursor: "pointer" }}>Buang gambar</button>
                          </div>
                        ) : (
                          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, border: `1.5px dashed ${C.border}`, borderRadius: 8, padding: "7px 12px", cursor: gambarUploadLoading ? "not-allowed" : "pointer", fontSize: 12, color: C.primary }}>
                            <Upload size={13} />{gambarUploadLoading === editPenceramah.id ? "Memuat naik..." : "Muat naik gambar"}
                            <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleGambarUpload(e, editPenceramah.id)} disabled={!!gambarUploadLoading} />
                          </label>
                        )}
                      </div>
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 4 }}>No. Telefon</div>
                        <input value={editPenceramah.no_tel || ""} onChange={e => setEditPenceramah(p => ({ ...p, no_tel: e.target.value }))} placeholder="cth: 0123456789" style={inp} />
                      </div>
                      <div style={{ fontSize: 10, color: C.txtMuted, marginBottom: 5 }}>Pengisian &amp; Kitab</div>
                      <datalist id="biro-pengisian-jenis-modal">{senaraiPengisian.map(x => <option key={x.id} value={x.nilai} />)}</datalist>
                      <datalist id="biro-kitab-list-modal">{senaraiKitab.map(x => <option key={x.id} value={x.nilai} />)}</datalist>
                      {editPenceramah.pengisian_list.map((item, idx) => (
                        <div key={idx} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px", marginBottom: 6 }}>
                          <div style={{ display: "flex", gap: 6, marginBottom: 5 }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 9, color: C.txtMuted, marginBottom: 2 }}>Pengisian</div>
                              <input value={item.pengisian} onChange={e => editPgList(idx, "pengisian", e.target.value)} placeholder="cth: Tasauf" list="biro-pengisian-jenis-modal" style={{ ...inp, fontSize: 12 }} />
                            </div>
                            <button onClick={() => removePgList(idx)} style={{ padding: "4px", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0, alignSelf: "flex-end", marginBottom: 2 }}><X size={14} /></button>
                          </div>
                          <div style={{ fontSize: 9, color: C.txtMuted, marginBottom: 2 }}>Kitab / Nota</div>
                          {(Array.isArray(item.kitab) ? item.kitab : [item.kitab || ""]).map((k, kIdx, arr) => (
                            <div key={kIdx} style={{ display: "flex", gap: 6, marginBottom: 4 }}>
                              <input value={k} onChange={e => editPgKitab(idx, kIdx, e.target.value)} placeholder="cth: Kitab Mukashafah Al-Qulub" list="biro-kitab-list-modal" style={{ ...inp, fontSize: 12, flex: 1 }} />
                              {arr.length > 1 && <button onClick={() => removePgKitab(idx, kIdx)} style={{ padding: "4px", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0 }}><X size={14} /></button>}
                            </div>
                          ))}
                          <button onClick={() => addPgKitab(idx)} style={{ padding: "3px 8px", borderRadius: 6, border: `1px dashed ${C.border}`, background: "none", cursor: "pointer", fontSize: 11, color: C.primary }}>+ Tambah Kitab</button>
                        </div>
                      ))}
                      <button onClick={addPgList} style={{ width: "100%", padding: "7px", borderRadius: 8, border: `1.5px dashed ${C.border}`, background: "none", cursor: "pointer", fontSize: 12, color: C.primary, marginBottom: 10 }}>+ Tambah Pengisian</button>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button onClick={async () => { if (await sahkan({ tajuk: "Padam penceramah?", mesej: `Padam "${editPenceramah.nama}"?`, labelYa: "Padam", bahaya: true })) padamPenceramah(editPenceramah.id) }} style={{ padding: "7px 10px", borderRadius: 8, border: "none", background: "none", cursor: "pointer", color: C.danger, display: "flex", alignItems: "center" }}><Trash2 size={14} /></button>
                        <button onClick={() => setEditPenceramah(null)} style={{ flex: 1, padding: "7px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12 }}>Batal</button>
                        <button onClick={() => kemasKiniPenceramah(editPenceramah.id, { nama: editPenceramah.nama, pengisian_list: editPenceramah.pengisian_list, gambar_url: editPenceramah.gambar_url || null, no_tel: editPenceramah.no_tel || null })} style={{ flex: 2, padding: "7px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700" }}>Simpan</button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            </div>
          </div>
        </div>
      )}
    </div>
  )


  return null
}
