import { useState, useEffect, useRef } from "react"
import { Calendar, ChevronRight, Lock, Plus, Users2 } from "lucide-react"
import { supabase } from "../supabase.js"
import { simpanBulan, ubahBulan, versiTerkini } from "../simpanBulan.js"
import { batalTukar, bolehBatalTukar } from "../biro/tukarTugas.js"
import { catatGanti, catatTukar, pulih, simpanDahulu } from "../biro/ubahTugas.js"
import { useKembaliSistem } from "../hooks/useKembaliSistem.js"
import { useLintang } from "../hooks/useLintang.js"
import { useSkrinLebar } from "../hooks/useSkrinLebar.js"
import { isiBulanPegawai } from "../ringkasBulan.js"
import { useUi } from "../context/UiContext.jsx"
import { Kumpulan, LencanaWaktu, TajukHari } from "../components/ui/Kumpulan.jsx"
import { useTheme } from "../context/ThemeContext.jsx"
import BannerSimpan from "../components/BannerSimpan.jsx"
import SenaraiBulan from "../components/SenaraiBulan.jsx"
import BarisBulan from "../components/BarisBulan.jsx"
import BarTajuk, { ButangTajuk } from "../components/layout/BarTajuk.jsx"
import BarisTindakan from "../components/ui/BarisTindakan.jsx"
import { Baris } from "../components/ui/Borang.jsx"
import Butang from "../components/ui/Butang.jsx"
import DuaButang from "../components/ui/DuaButang.jsx"
import Helaian from "../components/ui/Helaian.jsx"
import KeadaanKosong from "../components/ui/KeadaanKosong.jsx"
import Lungsur from "../components/ui/Lungsur.jsx"
import Medan from "../components/ui/Medan.jsx"
import TabBaris from "../components/ui/TabBaris.jsx"
import { SkeSenarai } from "../components/ui/Ske.jsx"
import { tarikhPenuh } from "../biro/tarikh.js"
import { sekarangMalaysia } from "../biro/waktuSolat.js"
import { NAMA_WAKTU, adaRancangan, ayatSasaran, belumDiisi, bukaRancangan, kunciRancangan, mingguPaparan, semuaSlot, senaraiBertindih, senaraiGanti } from "../biro/pegawai.js"
import { sesuaikanTim, timBulan, timData } from "../biro/timPegawai.js"
import { ayatSiap, gabung, hariLengkap, ubahan } from "../biro/isiJadual.js"
import { tulisUrus } from "../biro/urusGanti.js"
import { tindihTidakDapat } from "../biro/tidakDapat.js"
import PapanIsi from "./pegawai/PapanIsi.jsx"
import PapanBesar from "./pegawai/PapanBesar.jsx"
import PapanLihat from "./pegawai/PapanLihat.jsx"
import TabMinggu from "../components/TabMinggu.jsx"
import { NamaSlot } from "./pegawai/NamaPegawai.jsx"
import LogPerubahan from "./pegawai/LogPerubahan.jsx"
import RekodPegawai from "./pegawai/RekodPegawai.jsx"
import PratontonPdf from "../components/PratontonPdf.jsx"
import { janaPapanBesar } from "../biro/jana/papanPegawai.js"
import { sediaLaporanPegawai } from "../biro/jana/laporanPegawai.js"

// Bulan semasa dibuka pada hari ini, bukan 1 hb
// (hanya bekas senarai ditatal: scrollIntoView turut menolak kepala skrin keluar)
const keHariIni = el => { if (el) el.parentElement.scrollTop = el.offsetTop - el.parentElement.offsetTop }

const NAMA_BULAN = ["", "Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]

function labelDariBulan(yyyymm) {
  if (!yyyymm) return ""
  const [tahun, bulan] = yyyymm.split("-").map(Number)
  return `${NAMA_BULAN[bulan]} ${tahun}`
}

function bulanDepan(iso) {
  const [t, b] = iso.split("-").map(Number)
  return b === 12 ? `${t + 1}-01` : `${t}-${String(b + 1).padStart(2, "0")}`
}

function mingguKosong(n) {
  return { id: crypto.randomUUID(), label: `Minggu ${n}`, slots: [] }
}

// Setiap bulan jadual pegawai dibuat unik (bukan ikut templat berulang) — jadi
// bulan baharu sentiasa mula sebagai grid kosong (semua hari x waktu ada slot,
// tapi Imam/Bilal kosong) untuk admin isi terus.
function dataKosongPegawai(yyyymm) {
  const [tahun, bulan] = yyyymm.split("-").map(Number)
  const jumlahHari = new Date(tahun, bulan, 0).getDate()
  const HARI_NAMA = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"]
  // Satu tab = satu baris papan fizikal (Ahad–Sabtu)
  const mula = new Date(tahun, bulan - 1, 1).getDay()
  const jumlahMinggu = Math.ceil((mula + jumlahHari) / 7)
  const minggu = Array.from({ length: jumlahMinggu }, (_, i) => mingguKosong(i + 1))

  for (let h = 1; h <= jumlahHari; h++) {
    const dow = new Date(tahun, bulan - 1, h).getDay()
    const idx = Math.floor((mula + h - 1) / 7)
    for (const waktu of NAMA_WAKTU) {
      minggu[idx].slots.push({
        id: crypto.randomUUID(),
        tarikh: `${tahun}-${String(bulan).padStart(2, "0")}-${String(h).padStart(2, "0")}`,
        hari: HARI_NAMA[dow],
        waktu,
        imam: "",
        bilal: "",
      })
    }
  }
  return { minggu: minggu.filter(m => m.slots.length > 0) }
}

export default function JadualPegawai({ daftarPenjaga, onSorokNav, onPintas, buka, onBukaDiguna }) {
  const { C } = useTheme()
  const [view, setView] = useState("senarai") // senarai | bulan
  const [bulanList, setBulanList] = useState([])
  const dataTerkini = useRef(null)
  const asas = useRef(null) // versi yang dimuat atau disimpan terakhir, untuk menggabungkan isian Imam 1 dan Bilal 1
  const pertukaran = useRef(null) // pertukaran pegawai daripada Tetapan; null = tidak dapat dimuat (tim dalam jadual dikekalkan)
  const [bulanAktif, setBulanAktif] = useState(null)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [simpanLoading, setSimpanLoading] = useState(false)
  const [adaUbah, setAdaUbah] = useState(false)
  const [mingguKe, setMingguKe] = useState(0)
  const [pilih, setPilih] = useState(null) // id waktu yang sedang diisi (bulan lama tanpa rancangan)
  const [undurUbah, setUndurUbah] = useState(null) // fungsi yang membatalkan perubahan terakhir pada jadual yang dikunci
  const [log, setLog] = useState(false)
  const [hariBuka, setHariBuka] = useState(null)
  const [tab, setTab] = useState("jadual") // dikunci: papan | rekod; belum dikunci: jadual
  const [modalBulanBaru, setModalBulanBaru] = useState(false)
  const [formBulan, setFormBulan] = useState({ bulan: "" })
  const [pegawaiList, setPegawaiList] = useState([])
  const [papan, setPapan] = useState(null) // gambar papan yang sedang dilihat
  const [laporan, setLaporan] = useState(null) // laporan PDF yang sedang dilihat
  const [menjana, setMenjana] = useState(false)
  const [tidakDapat, setTidakDapat] = useState([]) // tandaan pegawai bagi bulan yang sedang dirancang
  const [lalu, setLalu] = useState([]) // keadaan sebelum setiap isian papan, untuk Undur
  useEffect(() => { dataTerkini.current = data }, [data])
  const [statusSimpan, setStatusSimpan] = useState(null) // null | { jenis: "ralat" | "konflik", mesej? }
  const { notis, sahkan } = useUi()
  const hariIni = sekarangMalaysia().iso

  // Tab ini dibuka terus pada bulan semasa atau yang terdekat; senarai bulan dicapai melalui nama bulan
  // eslint-disable-next-line react-hooks/exhaustive-deps -- sekali sahaja semasa tab dibuka
  useEffect(() => { muatSemua(!buka?.senarai, buka?.ubah); onBukaDiguna?.() }, [])

  // Bar bawah kekal seperti tab lain; disorok hanya semasa telefon dipusing melintang untuk mengisi
  const skrinLebar = useSkrinLebar()
  const mengisi = view === "bulan" && !!data && adaRancangan(bulanAktif?.bulan) && !data.dikunci
  const lintang = useLintang(mengisi)
  const sorok = mengisi && lintang.aktif
  useEffect(() => { onSorokNav?.(sorok) }, [onSorokNav, sorok])
  useEffect(() => () => onSorokNav?.(false), [onSorokNav])

  // Daftar penjaga kepada shell (App): tekan tab bar bawah → sahkan perubahan belum simpan dahulu
  useEffect(() => { daftarPenjaga?.(sebelumTukarTab) })
  useEffect(() => () => daftarPenjaga?.(null), [daftarPenjaga])

  const bolehTutup = async () => !adaUbah || await sahkan({ tajuk: "Tutup tanpa simpan?", mesej: "Perubahan pada jadual ini belum disimpan dan akan hilang.", labelYa: "Tutup", bahaya: true })
  async function sebelumTukarTab(tabSama) {
    if (!tabSama) return bolehTutup()
    // Tekan "Pegawai" sekali lagi = pulang ke jadual, pada minggu ini
    if (!data) return
    const kini = mingguPaparan(data).findIndex(m => m.slots.some(s => s.tarikh === hariIni))
    if (kini >= 0) setMingguKe(kini)
    if (data.dikunci) setTab("papan")
    setView("bulan")
  }
  async function keSenarai() {
    if (!(await bolehTutup())) return
    if (adaUbah) { // bulan ini masih boleh dibuka semula dari senarai: kembali kepada yang tersimpan
      setData(asas.current)
      setLalu([])
      setAdaUbah(false)
      setStatusSimpan(null)
    }
    setPilih(null)
    setView("senarai")
  }
  const keBulan = () => setView("bulan")
  useKembaliSistem(view === "senarai" && !!data, keBulan)
  useKembaliSistem(!!papan, () => setPapan(null))
  useKembaliSistem(!!laporan, () => setLaporan(null))

  async function muatSemua(keBulanIni = false, ubah = false) {
    setLoading(true)
    const [{ data: b }, { data: p }, t] = await Promise.all([
      supabase.from("pegawai_bulan").select("id,bulan,label,dikemas_pada").order("bulan", { ascending: false }),
      supabase.from("pegawai_senarai").select("*").order("nama"),
      supabase.from("tetapan").select("pertukaran_pegawai").maybeSingle(),
    ])
    pertukaran.current = t.error ? (/column|schema cache/i.test(t.error.message) ? [] : null) : t.data?.pertukaran_pegawai || []
    setBulanList(b || [])
    setPegawaiList(p || [])
    // Tiada jadual bulan ini (cth. akhir Disember, jadual bermula Januari): buka bulan akan datang yang terdekat, atau yang terakhir
    const ini = hariIni.slice(0, 7)
    const kini = keBulanIni && b && (b.find(x => x.bulan === ini) || (!ubah && (b.filter(x => x.bulan > ini).at(-1) || b[0])))
    if (kini) return bukaBulan(kini, ubah ? hariIni : null)
    setLoading(false)
  }

  /** Tandaan "tidak dapat bertugas" sebulan; [] jika tiada atau SQL 00000027 belum dijalankan. */
  async function muatTidakDapat(rekod, kunci) {
    if (kunci || !adaRancangan(rekod.bulan)) return setTidakDapat([])
    const { data: t } = await supabase.from("pegawai_tidak_dapat").select("nama,tarikh,waktu").gte("tarikh", `${rekod.bulan}-01`).lt("tarikh", `${bulanDepan(`${rekod.bulan}-01`)}-01`).order("tarikh").then(r => r, () => ({}))
    setTidakDapat(Array.isArray(t) ? t : [])
  }

  /** `hari` = tarikh yang butirannya terus dibuka pada papan (jadual yang sudah dikunci). */
  async function bukaBulan(rekod, hari = null) {
    setLoading(true)
    const { data: d, error: ralatBuka } = await supabase.from("pegawai_bulan").select("*").eq("id", rekod.id).single()
    if (ralatBuka || !d) {
      notis("Gagal membuka bulan: " + (ralatBuka?.message || "tidak ditemui"))
      setLoading(false)
      return
    }
    if (adaRancangan(d.bulan) && pertukaran.current) sesuaikanTim(d.data, timBulan(pertukaran.current, d.bulan))
    setStatusSimpan(null)
    setBulanAktif(d)
    asas.current = d.data
    setData(d.data)
    muatTidakDapat(d, d.data.dikunci)
    setAdaUbah(false)
    setPilih(null)
    setUndurUbah(null)
    setLalu([])
    setTab(d.data.dikunci ? "papan" : "jadual")
    setHariBuka(d.data.dikunci ? hari : null)
    if (bulanAktif?.id !== rekod.id) setMingguKe(Math.max(0, mingguPaparan(d.data).findIndex(m => m.slots.some(s => s.tarikh === hariIni))))
    setView("bulan")
    setLoading(false)
  }

  // Senarai bulan: terbaharu dahulu
  function bulanSebelah(arah) {
    const i = bulanList.findIndex(b => b.id === bulanAktif?.id)
    return i < 0 ? undefined : bulanList[i - arah]
  }
  async function tukarBulan(b) { if (await bolehTutup()) bukaBulan(b) }

  async function buatBulanBaru() {
    if (!formBulan.bulan) return
    setSimpanLoading(true)
    const newData = dataKosongPegawai(formBulan.bulan)
    if (adaRancangan(formBulan.bulan) && pertukaran.current) newData.tim = timBulan(pertukaran.current, formBulan.bulan)
    const { data: baru, error } = await supabase.from("pegawai_bulan")
      .insert({ bulan: formBulan.bulan, label: labelDariBulan(formBulan.bulan), data: newData })
      .select().single()
    setSimpanLoading(false)
    if (error) {
      notis(error.code === "23505" ? "Bulan itu sudah wujud." : "Gagal membuat bulan: " + error.message)
      return
    }
    setModalBulanBaru(false)
    setFormBulan({ bulan: "" })
    await muatSemua()
    if (baru) bukaBulan(baru)
  }

  async function padamBulan(id) {
    const { error } = await supabase.from("pegawai_bulan").delete().eq("id", id)
    if (error) { notis("Gagal memadam bulan: " + error.message); return }
    if (bulanAktif?.id === id) { setData(null); setBulanAktif(null) }
    await muatSemua()
  }

  function kemas(fn) {
    setLalu(l => [...l.slice(-49), data])
    setData(prev => {
      const next = JSON.parse(JSON.stringify(prev))
      fn(next)
      return next
    })
    setAdaUbah(true)
    setStatusSimpan(s => (s?.jenis === "ralat" ? null : s))
  }

  function kemasSlot(id, field, val) {
    kemas(d => { const s = semuaSlot(d).find(s => s.id === id); if (s) s[field] = val })
  }

  function isiPapan(isi, peranan) {
    const nama = new Map(isi.map(x => [x.id, x.nama]))
    kemas(d => { for (const s of semuaSlot(d)) if (nama.has(s.id)) s[peranan] = nama.get(s.id) })
  }

  function undur() {
    setData(lalu[lalu.length - 1])
    setLalu(l => l.slice(0, -1))
    setAdaUbah(true)
  }

  async function lihatPapan() {
    setMenjana(true)
    try { setPapan(await janaPapanBesar({ bulan: bulanAktif.bulan, data, hariIni, draf: adaRancangan(bulanAktif.bulan) && !data.dikunci })) }
    catch { notis("Jadual tidak dapat dipaparkan. Cuba lagi.") }
    finally { setMenjana(false) }
  }

  // Papan yang dibesarkan dilukis semula selepas jadualnya diubah dari situ
  const papanDibuka = !!papan
  useEffect(() => {
    if (!papanDibuka || !data?.dikunci) return undefined
    let batal = false
    janaPapanBesar({ bulan: bulanAktif.bulan, data, hariIni }).then(p => { if (!batal) setPapan(q => q && { ...p, tengah: q.tengah }) }, () => {})
    return () => { batal = true }
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Rancangan: daripada papan ke minggu hari itu. */
  function keUbah(tarikh) {
    setPapan(null)
    setMingguKe(Math.max(0, mingguPaparan(data).findIndex(m => m.slots.some(s => s.tarikh === tarikh))))
    setTab("jadual")
  }

  async function lihatLaporan() {
    // Laporan mesti sepadan dengan jadual yang tersimpan
    if (adaUbah && !((await sahkan({ tajuk: "Simpan dahulu?", mesej: "Ada perubahan yang belum disimpan. Laporan dibuat selepas jadual disimpan.", labelYa: "Simpan" })) && (await simpan()))) return
    setMenjana(true)
    try {
      setLaporan(await sediaLaporanPegawai({ bulan: bulanAktif.bulan, label: bulanAktif.label, data }))
    } catch { notis("Laporan tidak dapat disediakan. Semak talian internet, kemudian cuba lagi.") }
    finally { setMenjana(false) }
  }

  // Kunci/buka rancangan disimpan terus, supaya jadual asal tidak tergantung pada butang Simpan
  async function ubahKunci(fn) {
    const baru = structuredClone(data)
    fn(baru)
    dataTerkini.current = baru
    setData(baru)
    setAdaUbah(true)
    setLalu([])
    setTab("jadual")
    if ((await simpan(null, baru)) && baru.dikunci) setTab("papan") // kunci boleh ditahan jika pegawai baru sahaja mengisi
  }

  async function kunci() {
    const kosong = belumDiisi(data)
    if (kosong) { notis(`Rancangan belum lengkap: ${kosong} waktu belum diisi.`); return }
    const tindih = senaraiBertindih(data), lebih = tindih.length - 5, halangan = tindihTidakDapat(data, tidakDapat)
    const tidak = halangan.length ? `Tidak dapat bertugas tetapi namanya ada: ${halangan.slice(0, 5).join("; ")}${halangan.length > 5 ? `; dan ${halangan.length - 5} hari lagi` : ""}. ` : ""
    const amaran = tindih.length ? `Nama imam dan bilal sama pada ${tindih.slice(0, 5).join("; ")}${lebih > 0 ? `; dan ${lebih} hari lagi` : ""}. Semak dengan papan magnet dahulu. ` : ""
    const belumSiap = ayatSiap(data) ? ["imam", "bilal"].filter(p => !data.siap[p]).map(p => `Bahagian ${p} belum ditanda siap oleh pegawai. `).join("") : ""
    if (await sahkan({ tajuk: "Kunci rancangan?", mesej: `${tidak}${amaran}${belumSiap}Rancangan ini disimpan sebagai Jadual Asal. Perubahan selepas ini direkod sebagai penggantian.`, labelYa: "Kunci" })) ubahKunci(d => kunciRancangan(d, hariIni))
  }

  async function bukaSemula() {
    const n = senaraiGanti(data).length, t = data.tukaran?.length || 0
    if (await sahkan({ tajuk: "Buka semula rancangan?", mesej: n || t ? `${[n && `${n} rekod penggantian`, t && `${t} rekod tukar tugas`].filter(Boolean).join(" dan ")} akan dibuang dan jadual kembali kepada rancangan asal.` : "Jadual boleh dirancang semula, kemudian dikunci.", labelYa: "Buka", bahaya: n + t > 0 })) ubahKunci(d => { bukaRancangan(d); if (pertukaran.current) sesuaikanTim(d, timBulan(pertukaran.current, bulanAktif.bulan)) })
  }

  /** Batalkan tukaran yang dibuat oleh pegawai di pautan mereka; terus disimpan. */
  async function batalkanTukar(t) {
    if (!(await sahkan({ tajuk: "Batalkan tukaran?", mesej: `Tugas ${t.a} dan ${t.b} akan kembali seperti sebelum ditukar.`, labelYa: "Ya, batalkan", labelBatal: "Kekalkan" }))) return
    const baru = structuredClone(data)
    batalTukar(baru, t.id)
    if (!(await simpan(null, baru))) return
    setData(baru)
    setAdaUbah(false)
    setLalu([])
  }

  /** Jadual dikunci: `fn(data)` dikenakan pada versi terkini di pelayan, jadi tanda "Saya ganti" yang dibuat serentak tidak ditimpa. */
  async function simpanKunci(fn) {
    setSimpanLoading(true)
    const r = await ubahBulan("pegawai_bulan", bulanAktif.id, fn).catch(() => ({ ok: false }))
    setSimpanLoading(false)
    if (!r.ok) return r.jenis === "tiada" ? "berubah" : "gagal"
    pakai(r.rekod, r.rekod.data)
    setAdaUbah(false)
    return "ok"
  }

  /** Simpan daripada ruang kerja UbahTugas, dan sediakan Undur. */
  async function simpanUbah({ jenis, peranan, ubah: senarai, ...tukar }) {
    let batal, fn
    if (jenis === "tukar") {
      const t = { id: crypto.randomUUID(), peranan, ...tukar, oleh: "Biro", pada: new Date().toISOString() }
      fn = d => catatTukar(d, t)
      batal = d => { const x = (d.tukaran || []).find(y => y.id === t.id); return x && bolehBatalTukar(d, x) ? batalTukar(d, t.id) : false }
    } else {
      const kini = Object.fromEntries(senarai.map(u => [u.id, u.nama]))
      let dahulu
      fn = d => { dahulu = simpanDahulu(d, peranan, senarai.map(u => u.id)); return catatGanti(d, peranan, senarai) }
      batal = d => pulih(d, peranan, dahulu, kini)
    }
    const status = await simpanKunci(fn)
    if (status === "ok") { setUndurUbah(() => batal); notis("Disimpan", "ok") }
    return status
  }
  async function undurkan() {
    const status = await simpanKunci(undurUbah)
    if (status === "gagal") return notis("Belum diundur. Semak sambungan internet, kemudian cuba lagi.")
    setUndurUbah(null)
    if (status === "ok") return notis("Perubahan tadi dibatalkan", "ok")
    notis("Jadual sudah berubah selepas itu, jadi tidak dapat diundur. Tekan hari itu pada jadual untuk membetulkannya.")
    bukaBulan(bulanAktif)
  }

  /** Betulkan jawapan "dimaklumkan awal"; terus disimpan. */
  async function urusGanti(x, cara) {
    const baru = structuredClone(data)
    tulisUrus(semuaSlot(baru).find(s => s.id === x.slot), x.p, cara, "Biro", !!x.janji)
    if (!(await simpan(null, baru))) return "gagal"
    setData(baru)
    setAdaUbah(false)
    setLalu([])
    return "ok"
  }

  /** Rancangan terkini dari pelayan; null jika tiada atau sudah dikunci. */
  async function rancanganTerkini(rekod) {
    const { data: t } = await supabase.from("pegawai_bulan").select("data,dikemas_pada").eq("id", rekod.id).maybeSingle()
    if (!t || t.data.dikunci) return null
    if (pertukaran.current) sesuaikanTim(t.data, timBulan(pertukaran.current, rekod.bulan))
    return t
  }
  // Undur dikosongkan: langkah lama tidak mengandungi isian pegawai yang baru diterima
  function pakai(versi, paparan) {
    asas.current = versi.data
    dataTerkini.current = paparan
    setBulanAktif(b => ({ ...b, dikemas_pada: versi.dikemas_pada }))
    setData(paparan)
    setLalu([])
  }
  // Kembali ke aplikasi semasa merancang: tunjukkan isian terbaru pegawai
  useEffect(() => {
    if (!mengisi || adaUbah) return undefined
    const kembali = async () => {
      if (document.visibilityState !== "visible") return
      muatTidakDapat(bulanAktif)
      const dulu = dataTerkini.current, t = await rancanganTerkini(bulanAktif).catch(() => null)
      if (t && t.dikemas_pada !== bulanAktif.dikemas_pada && dataTerkini.current === dulu) pakai(t, t.data)
    }
    document.addEventListener("visibilitychange", kembali)
    return () => document.removeEventListener("visibilitychange", kembali)
  })

  async function simpan(rekodOverride, dataBaru) {
    const rekod = rekodOverride?.id ? rekodOverride : bulanAktif
    if (!rekod || simpanLoading) return
    setSimpanLoading(true)
    const snap = dataBaru || data
    let r
    try {
      r = await simpanBulan("pegawai_bulan", rekod, snap)
      // Imam 1 atau Bilal 1 menyimpan serentak: ambil isian mereka, letak perubahan di sini di atasnya, kemudian simpan semula
      for (let cuba = 0; cuba < 3 && r.jenis === "konflik" && adaRancangan(rekod.bulan); cuba++) {
        const baru = await rancanganTerkini(rekod)
        if (!baru) break
        if (dataBaru) { // sedang mengunci: jadual yang belum dilihat tidak dikunci
          const g = gabung(asas.current, data, baru.data)
          setSimpanLoading(false); pakai(baru, g)
          setAdaUbah(Object.keys(ubahan(baru.data, g)).length > 0)
          notis("Jadual baru sahaja diisi oleh pegawai. Semak semula, kemudian tekan Kunci sekali lagi.")
          return false
        }
        const g = gabung(asas.current, snap, baru.data)
        r = await simpanBulan("pegawai_bulan", { id: rekod.id, dikemas_pada: baru.dikemas_pada }, g)
        if (r.ok) {
          const bersih = dataTerkini.current === snap
          setSimpanLoading(false); setStatusSimpan(null); pakai({ data: g, dikemas_pada: r.dikemas_pada }, gabung(snap, dataTerkini.current, g))
          setAdaUbah(!bersih)
          return true
        }
      }
    } catch (e) { r = { ok: false, jenis: "ralat", mesej: e?.message } }
    setSimpanLoading(false)
    if (!r.ok) { setStatusSimpan(r); return false }
    setStatusSimpan(null)
    asas.current = snap
    setBulanAktif(b => ({ ...b, dikemas_pada: r.dikemas_pada }))
    // jangan tandakan "tersimpan" jika pengguna mengedit lagi semasa menyimpan
    setAdaUbah(dataTerkini.current !== snap)
    return true
  }

  async function muatSemulaBulanAktif() {
    setStatusSimpan(null)
    setAdaUbah(false)
    if (bulanAktif) await bukaBulan(bulanAktif)
  }

  async function timpaDenganVersiSaya() {
    if (!bulanAktif) return
    const v = await versiTerkini("pegawai_bulan", bulanAktif.id)
    const rekod = { ...bulanAktif, dikemas_pada: v }
    setBulanAktif(rekod)
    setStatusSimpan(null)
    simpan(rekod)
  }

  const namaCadangan = Array.from(new Set(pegawaiList.map(p => p.nama).filter(Boolean)))

  // ── MEMUAT ──
  if (loading) return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: C.bg }}>
      <BarTajuk tajuk="Pegawai" sub="Jadual imam dan bilal" />
      <SkeSenarai />
    </div>
  )

  // ── SENARAI BULAN ──
  if (view === "senarai") return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Semua bulan" sub="Jadual imam dan bilal" onKembali={data ? keBulan : undefined} />
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 20px 32px" }}>
        <DuaButang style={{ marginBottom: 16 }} senarai={[{ label: "Bulan baharu", ikon: Plus, klik: () => { setFormBulan({ bulan: bulanDepan(hariIni) }); setModalBulanBaru(true) } }, { label: "Tukar pegawai", ikon: Users2, klik: () => onPintas("pautan", { senarai: true }) }]} />
        {bulanList.length === 0
          ? <KeadaanKosong ikon={Calendar} mesej="Belum ada jadual" petunjuk={"Tekan \"Bulan baharu\" untuk mula."} />
          : <SenaraiBulan bulanList={bulanList} onBuka={b => bukaBulan(b)} onPadam={padamBulan} jadual="pegawai_bulan" isi={isiBulanPegawai} amaranPadam="Jika dipadam, jadual imam dan bilal bulan ini hilang dan tidak boleh dikembalikan." />}
      </div>
      {modalBulanBaru && (
        <Helaian tajuk="Bulan baharu" sub={adaRancangan(formBulan.bulan) ? "Isi jadual ikut papan magnet, kemudian kunci rancangan." : "Jadual bermula kosong. Isi imam dan bilal bagi setiap waktu."} onTutup={() => setModalBulanBaru(false)}>
          <Medan label="Bulan" type="month" jarak={0} value={formBulan.bulan} onChange={e => setFormBulan({ bulan: e.target.value })} />
          <Butang disabled={!formBulan.bulan || simpanLoading} onClick={buatBulanBaru}>{simpanLoading ? "Sedang dibuat…" : "Buat jadual"}</Butang>
        </Helaian>
      )}
    </div>
  )

  // ── SATU BULAN ──
  const senaraiMinggu = mingguPaparan(data), minggu = senaraiMinggu[mingguKe] || senaraiMinggu[0]
  const hari = []
  for (const s of minggu?.slots || []) {
    if (hari[hari.length - 1]?.tarikh !== s.tarikh) hari.push({ tarikh: s.tarikh, hari: s.hari, slots: [] })
    hari[hari.length - 1].slots.push(s)
  }
  const semua = senaraiMinggu.flatMap((m, mIdx) => m.slots.map(slot => ({ slot, mIdx }))).sort((a, b) => (a.slot.tarikh || "").localeCompare(b.slot.tarikh || ""))
  const iPilih = semua.findIndex(x => x.slot.id === pilih)
  const dipilih = semua[iPilih]
  const seterusnya = dipilih && semua[iPilih + 1]
  const sudahIsi = semua.filter(x => x.slot.imam && x.slot.bilal).length
  const dikunci = !!data.dikunci, merancang = adaRancangan(bulanAktif?.bulan) && !dikunci
  const papanIsi = merancang || dikunci
  const tindih = merancang ? senaraiBertindih(data) : []
  const halangan = merancang ? tindihTidakDapat(data, tidakDapat) : []
  const { siap: hariSiap, jumlah: jumlahHari } = hariLengkap(data)

  const ubahHari = { simpan: simpanUbah, undur: undurUbah && undurkan, sibuk: simpanLoading, muatSemula: tarikh => { setPapan(null); bukaBulan(bulanAktif, tarikh) } }
  const tabMinggu = <TabMinggu minggu={senaraiMinggu} ke={mingguKe} onKe={setMingguKe} />
  const atasan = <>
    <BarisBulan label={bulanAktif?.label} sebelah={bulanSebelah} onTukar={tukarBulan} onSenarai={keSenarai} style={{ margin: "0 auto", padding: "2px 20px 6px" }} />
    {dikunci && <TabBaris label="Paparan" aktif={tab === "rekod" ? "rekod" : "papan"} onTukar={t => { setHariBuka(null); setTab(t) }} tab={[{ kunci: "papan", label: "Jadual" }, { kunci: "rekod", label: "Rekod" }]} />}
  </>
  // Di telefon, baris ini ditatal bersama papan jika skrin terlalu pendek untuk lima waktu
  const dalamPapan = merancang && !skrinLebar

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Pegawai" kanan={dikunci ? undurUbah && <ButangTajuk aria-label="Undur perubahan tadi" disabled={simpanLoading} onClick={undurkan}>Undur</ButangTajuk> : <ButangTajuk aria-label="Lihat jadual penuh" disabled={menjana} onClick={lihatPapan}>Jadual</ButangTajuk>}
        amaran={!!statusSimpan} sub={statusSimpan ? "Gagal simpan" : simpanLoading ? "Menyimpan…" : adaUbah ? "Belum disimpan" : merancang ? ayatSiap(data) || "Rancangan disimpan" : dikunci ? (tab === "papan" ? "Tekan hari untuk lihat atau ubah" : "Sudah dikunci") : `${sudahIsi} daripada ${semua.length} waktu diisi`} />
      <BannerSimpan status={statusSimpan} onCubaLagi={() => { setStatusSimpan(null); simpan() }} onMuatSemula={muatSemulaBulanAktif} onTimpa={timpaDenganVersiSaya} />

      {!dalamPapan && atasan}
      {dikunci && tab !== "rekod" ? <PapanLihat data={data} bulan={bulanAktif.bulan} hariIni={hariIni} ubah={ubahHari} mula={hariBuka} onBesarkan={lihatPapan} sibuk={menjana} /> : dikunci ? <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 32px" }}><RekodPegawai data={data} kini={sekarangMalaysia()} menjana={menjana} onLaporan={lihatLaporan} onBukaRancangan={bukaSemula} onBatalTukar={batalkanTukar} onLog={() => setLog(true)} onUrus={urusGanti} sibuk={simpanLoading} /></div> : <>
      {merancang ? (
        <PapanIsi data={data} mingguKe={mingguKe} onMinggu={setMingguKe} hariIni={hariIni} tidakDapat={tidakDapat} onIsi={isiPapan} onUndur={undur} bolehUndur={lalu.length > 0} onSimpan={adaUbah ? () => simpan() : undefined} menyimpan={simpanLoading} tabMinggu={dalamPapan ? <>{atasan}{tabMinggu}</> : tabMinggu}
          lintang={lintang}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <p style={{ flex: 1, margin: 0, fontSize: 14, lineHeight: 1.35, color: C.txtMuted }}><strong style={{ color: C.txt }}>{hariSiap} daripada {jumlahHari} hari siap</strong>{skrinLebar ? <><br />{ayatSasaran(data)}</> : hariSiap < jumlahHari && ` · ${ayatSasaran(data, true)}`}</p>
            {(skrinLebar || hariSiap === jumlahHari) && <Butang varian={hariSiap === jumlahHari ? "utama" : "sekunder"} saiz="sm" ikon={Lock} penuh={false} aria-label="Kunci sebagai Jadual Asal" disabled={simpanLoading} onClick={kunci} style={{ flexShrink: 0, fontSize: 15 }}>Kunci</Butang>}
          </div>
          {halangan.length > 0 && <p role="status" style={{ margin: "8px 0 0", padding: "8px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 15, lineHeight: 1.45 }}>Tidak dapat bertugas tetapi namanya ada: {halangan.slice(0, 5).join("; ")}{halangan.length > 5 && `; dan ${halangan.length - 5} hari lagi`}.</p>}
          {tindih.length > 0 && <p role="status" style={{ margin: "8px 0 0", padding: "8px 12px", borderRadius: 14, background: C.warningLt, color: C.warningTxt, fontSize: 15, lineHeight: 1.45 }}>Nama imam dan bilal sama: {tindih.slice(0, 5).join("; ")}{tindih.length > 5 && `; dan ${tindih.length - 5} hari lagi`}.</p>}
        </PapanIsi>
      ) : <>
      {tabMinggu}
      <div key={mingguKe} style={{ flex: 1, overflowY: "auto", padding: "0 20px 32px" }}>
        {hari.map(h => (
          <section key={h.tarikh} ref={h.tarikh === hariIni ? keHariIni : undefined} style={{ marginTop: 18, scrollMarginTop: 0 }}>
            <TajukHari hariIni={h.tarikh === hariIni}>{h.hari}, {tarikhPenuh(h.tarikh)}</TajukHari>
            <Kumpulan tonjol={h.tarikh === hariIni}>{h.slots.map(s => (
              <button key={s.id} type="button" onClick={() => setPilih(s.id)} style={{ width: "100%", minHeight: 56, display: "flex", alignItems: "center", gap: 6, padding: "9px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", fontSize: 15, lineHeight: 1.35, textAlign: "left", cursor: "pointer" }}>
                <LencanaWaktu neutral waktu={s.waktu} />
                {s.imam || s.bilal ? <NamaSlot slot={s} tim={timData(data)} style={{ padding: "6px 5px", fontSize: 15 }} />
                  : <span style={{ flex: 1, paddingLeft: 6, color: C.txtMuted }}>Belum diisi</span>}
                <ChevronRight size={16} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
              </button>
            ))}</Kumpulan>
          </section>
        ))}
        {!hari.length && <p style={{ margin: "26px 0", textAlign: "center", fontSize: 16, color: C.txtMuted }}>Tiada tarikh dalam minggu ini.</p>}
      </div>
      </>}
      </>}
      {adaUbah && !merancang && <BarisTindakan onBatal={keSenarai} batalLabel="Tutup" onSimpan={() => simpan()} memuat={simpanLoading} simpanLabel={simpanLoading ? "Menyimpan…" : "Simpan"} />}

      {log && <LogPerubahan bulan={bulanAktif.bulan} label={bulanAktif.label} onTutup={() => setLog(false)} />}
      {laporan && <PratontonPdf dok={laporan} tajuk="Laporan pegawai" onTutup={() => setLaporan(null)} />}
      {papan && <PapanBesar poster={papan} bulan={bulanAktif.bulan} data={data} ubah={dikunci ? ubahHari : undefined} onKeMinggu={dikunci ? undefined : keUbah} onTutup={() => setPapan(null)} />}
      {!papanIsi && dipilih && (
        <Helaian atas={`${dipilih.slot.hari}, ${tarikhPenuh(dipilih.slot.tarikh)}`} tajuk={dipilih.slot.waktu} onTutup={() => setPilih(null)}>
          {[["imam", "Imam"], ["bilal", "Bilal"]].map(([k, l]) => (
            <Baris key={k} label={l}><Lungsur bebas label={l} tajuk={l} nilai={dipilih.slot[k]} onUbah={v => kemasSlot(dipilih.slot.id, k, v)} kosong="Pilih atau taip nama" pilihan={namaCadangan} /></Baris>
          ))}
          <div style={{ display: "flex", gap: 10 }}>
            <Butang varian={seterusnya ? "sekunder" : "utama"} onClick={() => setPilih(null)}>Siap</Butang>
            {seterusnya && <Butang onClick={() => { setMingguKe(seterusnya.mIdx); setPilih(seterusnya.slot.id) }}>{seterusnya.slot.tarikh === dipilih.slot.tarikh ? seterusnya.slot.waktu : `${seterusnya.slot.hari}, ${seterusnya.slot.waktu}`}<ChevronRight size={20} aria-hidden="true" /></Butang>}
          </div>
        </Helaian>
      )}
    </div>
  )
}
