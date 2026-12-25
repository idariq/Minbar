import { useState, useEffect } from "react"
import { supabase } from "../supabase.js"
import { importSelamat } from "../importSelamat.js"
import { useTheme } from "../context/ThemeContext.jsx"
import { Ske } from "../components/ui/Ske.jsx"
import { useUi } from "../context/UiContext.jsx"
import { FileText, Lock } from "lucide-react"
import { useKembaliSistem } from "../hooks/useKembaliSistem.js"
import PratontonPdf from "../components/PratontonPdf.jsx"
import { Kumpulan } from "../components/ui/Kumpulan.jsx"
import BarTajuk from "../components/layout/BarTajuk.jsx"
import Butang from "../components/ui/Butang.jsx"
import KeadaanKosong from "../components/ui/KeadaanKosong.jsx"
import PilihBulan from "./portal/PilihBulan.jsx"
import { bulanLalai } from "./portal/useBulanPortal.js"
import { rm } from "../biro/ringkasan.js"
import { formatTarikh, tarikhKeISO } from "../biro/tarikh.js"
import RingkasanKewangan from "../components/kewangan/RingkasanKewangan.jsx"
import RingkasanLejar from "../components/kewangan/RingkasanLejar.jsx"
import { adaLejar, kiraLejar } from "../biro/lejar.js"
import { hitungAgihanInfo, pecahBaki } from "../biro/agihan.js"
import { ringkasHelwa, tambahBahagianHelwaPdf, KADAR_HELWA, helwaBerlangsung } from "../biro/helwa.js"


// Mod portal (pautan berasingan + PIN pilihan) → portal_bendahari; mod lama (token kongsi) → get_laporan_bendahari
function ambilLaporan(token, pin, portal, bulanId) {
  if (portal) return supabase.rpc("portal_bendahari", { p_token: token, p_pin: pin || null, p_bulan_id: bulanId || null })
  return supabase.rpc("get_laporan_bendahari", bulanId ? { p_token: token, p_bulan_id: bulanId } : { p_token: token })
}

export default function LaporanBendahari({ token, onAdminLogin, pratonton = false, portal = false, pin = null }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [status, setStatus] = useState("loading") // loading | valid | invalid
  const [bulanList, setBulanList] = useState([])
  const [bulanAktifId, setBulanAktifId] = useState(null)
  // Hasil muat bulan: { id, label, data, ralat } — dikaitkan dengan id supaya respons lapuk
  // (pengguna tukar bulan pantas) tak menimpa bulan yang sedang dipilih.
  const [hasil, setHasil] = useState(null)
  const [cuba, setCuba] = useState(0)
  const sepadan = hasil?.id === bulanAktifId
  const bulanLabel = sepadan ? hasil.label : ""
  const data = sepadan ? hasil.data : null
  const ralatMuat = sepadan ? hasil.ralat : null
  const muatData = status === "valid" && !!bulanAktifId && !sepadan
  const [janaPDF, setJanaPDF] = useState(false)
  const [praState, setPraState] = useState(null)

  useEffect(() => {
    async function init() {
      let result, error
      try { ({ data: result, error } = await ambilLaporan(token, pin, portal)) }
      catch (e) { error = e }
      if (error || !result || !Array.isArray(result)) { setStatus("invalid"); return }
      setBulanList(result)
      setStatus("valid")
      if (result.length > 0) setBulanAktifId(bulanLalai(result))
    }
    init()
  }, [token, pin, portal])

  useEffect(() => {
    if (!bulanAktifId || status !== "valid") return
    let batal = false
    ambilLaporan(token, pin, portal, bulanAktifId)
      .then(({ data: result, error }) => {
        if (batal) return
        if (error || !result) setHasil({ id: bulanAktifId, label: "", data: null, ralat: error?.message || "Data tidak ditemui." })
        else setHasil({ id: bulanAktifId, label: result.label || "", data: result.data, ralat: null })
      })
      .catch(e => { if (!batal) setHasil({ id: bulanAktifId, label: "", data: null, ralat: e?.message || "Sambungan bermasalah." }) })
    return () => { batal = true }
  }, [bulanAktifId, status, token, cuba, pin, portal])

  const semuaSlot   = (data?.minggu?.flatMap(m => m.slots) || []).filter(s => !s.muslimat && !s.ditangguhJadual)
  const _pb         = pecahBaki(data?.bakiLalu)
  const modLejar    = adaLejar(data)
  const lejar       = modLejar ? kiraLejar(data, bulanList.find(b => b.id === bulanAktifId)?.bulan || "") : null
  const bakiLaluTotal = !data ? 0 : modLejar ? lejar.bukaan : _pb.total
  const totalAgihan   = modLejar ? lejar.totalTerima : (data?.agihan || []).reduce((a, e) => a + (e.jumlah || 0), 0)
  const totalDibayar  = semuaSlot.reduce((a, s) => s.sebenar ? a + (s.kadar || 0) + (s.sarapan || 0) : a, 0)
  const totalGanjak   = semuaSlot.filter(s => s.status === "Tangguh" && s.kadar > 0 && !s.ditangguhJadual)
                                  .reduce((a, s) => a + s.kadar + (s.sarapan || 0), 0)
  const baki = totalAgihan + bakiLaluTotal - totalDibayar

  async function downloadPDF() {
    if (!data || janaPDF) return
    setJanaPDF(true)
    try {
      const tarCetak = new Date().toLocaleDateString("ms-MY", { day: "2-digit", month: "long", year: "numeric" })
      const bulanYYYYMM = bulanList.find(b => b.id === bulanAktifId)?.bulan || ""
      const slotLaporan = semuaSlot.filter(s => !(s.penceramah || "").includes("Imam Bertugas"))

      // Compute anjakan links locally so PDF reflects tangguh status without requiring "Kira Anjakan Auto"
      const anjakanMap = new Map()
      // slot Tangguh (id) -> slot gantian sebenar (objek) — untuk atribut kos gantian kepada
      // agihan ASAL tangguh tu (bukan agihan yang aktif pada tarikh gantian sebenar berlaku)
      const tangguhGantianSlot = new Map()
      {
        const _pbA = pecahBaki(data.bakiLalu)
        const flatAllA = []
        data.minggu.forEach(m => m.slots.forEach(s => {
          if ((!s.kadar && !s.programRasmi) || s.muslimat || s.ditangguhJadual) return
          flatAllA.push({ s, iso: tarikhKeISO(s.tarikh, bulanYYYYMM) || "z" })
        }))
        flatAllA.sort((a, b) => a.iso.localeCompare(b.iso))
        const _earA = new Set(flatAllA.filter(e => e.s.waktu === "Subuh" && !e.s.programRasmi).slice(0, _pbA.subuhSlot).map(e => e.s.id))
        const flatA = flatAllA.filter(e => !_earA.has(e.s.id))
        let cur = 0
        for (let p = 0; p < (data.agihan||[]).length; p++) {
          const bgt = ((data.agihan||[])[p].jumlah||0) + (p === 0 ? _pbA.selainTotal : 0)
          if (!bgt || cur >= flatA.length) continue
          let kum = 0, idxA = cur - 1
          for (let i = cur; i < flatA.length; i++) {
            if (flatA[i].s.programRasmi) break
            const kos = (flatA[i].s.kadar||0) + (flatA[i].s.sarapan||0)
            if (kum + kos <= bgt) { kum += kos; idxA = i } else break
          }
          if (idxA < cur) continue
          const tgSubuh = [], tgLain = []
          for (let i = cur; i <= idxA; i++) {
            const s = flatA[i].s
            if (s.status !== "Tangguh" || s.ganti !== "Tiada Pengganti") continue
            if (s.waktu === "Subuh") tgSubuh.push(s); else tgLain.push(s)
          }
          let extC = idxA + 1
          for (const ts of tgLain) {
            if (extC >= flatA.length) break
            const cs = flatA[extC].s
            anjakanMap.set(ts.id, { anjakanKe: `${formatTarikh(cs.tarikh)} ${cs.hari} ${cs.waktu}` })
            anjakanMap.set(cs.id, { anjakanDari: `${formatTarikh(ts.tarikh)} ${ts.hari} ${ts.waktu}` })
            tangguhGantianSlot.set(ts.id, cs)
            extC++
          }
          let sCari = idxA + 1
          for (const ts of tgSubuh) {
            for (let j = sCari; j < flatA.length; j++) {
              if (flatA[j].s.waktu === "Subuh") {
                const cs = flatA[j].s
                anjakanMap.set(ts.id, { anjakanKe: `${formatTarikh(cs.tarikh)} ${cs.hari} ${cs.waktu}` })
                anjakanMap.set(cs.id, { anjakanDari: `${formatTarikh(ts.tarikh)} ${ts.hari} ${ts.waktu}` })
                tangguhGantianSlot.set(ts.id, cs)
                sCari = j + 1; break
              }
            }
          }
          cur = extC
          while (cur < flatA.length && flatA[cur].s.programRasmi) cur++
        }
      }

      const saguhatiTotal = slotLaporan.filter(s => s.sebenar).reduce((a, s) => a + (s.kadar || 0), 0)
      const sarapanTotal  = slotLaporan.filter(s => s.sebenar).reduce((a, s) => a + (s.sarapan || 0), 0)

      const eligibleSorted = slotLaporan
        .filter(s => s.kadar > 0 && !s.ditangguhJadual)
        .slice().sort((a, b) => (tarikhKeISO(a.tarikh, bulanYYYYMM)||"").localeCompare(tarikhKeISO(b.tarikh, bulanYYYYMM)||""))
      const pb = pecahBaki(data.bakiLalu)
      const slotLaporanSorted = slotLaporan.slice().sort((a, b) =>
        (tarikhKeISO(a.tarikh, bulanYYYYMM)||"z").localeCompare(tarikhKeISO(b.tarikh, bulanYYYYMM)||"z"))
      const bakiSubuhIds = new Set(
        slotLaporanSorted.filter(s => s.waktu === "Subuh").slice(0, pb.subuhSlot).map(s => s.id)
      )
      // Tangguh + Tiada Pengganti tak pernah dibayar — jangan biar ia makan bajet agihan. Tapi kos
      // gantian sebenar (anjakan) MESTI tetap dibayar — atribut kepada agihan yang aktif pada tarikh
      // tangguh ASAL (bukan tarikh gantian sebenar berlaku), dengan letak "proksi" kos gantian pada
      // kedudukan kronologi slot tangguh tu, dan buang slot gantian dari kedudukan sebenarnya supaya
      // tidak dikira dua kali.
      const gantianIds = new Set([...tangguhGantianSlot.values()].map(g => g.id))
      // proksi (id gantian) -> id tangguh asal — untuk kembalikan label "Agihan bermula"/pemisah
      // jadual ke kedudukan kronologi tangguh yang betul, bukan kedudukan gantian yang lewat
      const proksiIdKeTangguhId = new Map()
      const eligibleForSeq = eligibleSorted
        .filter(s => !bakiSubuhIds.has(s.id) && !gantianIds.has(s.id))
        .map(s => {
          if (s.status !== "Tangguh" || s.ganti !== "Tiada Pengganti") return s
          const gantian = tangguhGantianSlot.get(s.id)
          if (!gantian) return null
          proksiIdKeTangguhId.set(gantian.id, s.id)
          // kedudukan dalam array (untuk atribusi bajet) dah terkunci ikut tarikh tangguh asal —
          // tapi papar tarikh/hari GANTIAN sebenar supaya label "Bermula" bermakna (sesi sebenar)
          return { id: gantian.id, kadar: gantian.kadar, sarapan: gantian.sarapan, waktu: gantian.waktu, tarikh: gantian.tarikh, hari: gantian.hari }
        })
        .filter(Boolean)
      const { permulaan: slotPermulaanPdf, covered: coveredSeq, sisaSelepas: sisaSelepasPdf } = hitungAgihanInfo(data.agihan || [], eligibleForSeq, pb.selainTotal)
      // Baki yang tak habis dibelanjakan satu agihan bawa terus (cumulative) ke agihan seterusnya —
      // jadi hanya baki SELEPAS AGIHAN TERAKHIR yang jadi "Lebihan" sebenar (dibawa ke bulan depan)
      const surplusAgihan = (data.agihan || []).map((_, i) =>
        i === (data.agihan || []).length - 1 ? Math.max(0, sisaSelepasPdf[i] || 0) : 0)
      const getAgihanLabel = (a, idx) => {
        const sp = slotPermulaanPdf[idx]
        return sp ? `${formatTarikh(sp.tarikh)||sp.tarikh} ${sp.hari} ${sp.waktu}` : "—"
      }
      const agihan0Slice = (data.agihan || []).slice(0, 1)
      const { covered: covA0Baki } = agihan0Slice.length ? hitungAgihanInfo(agihan0Slice, eligibleForSeq, pb.selainTotal) : { covered: new Set() }
      const { covered: covA0Base } = agihan0Slice.length ? hitungAgihanInfo(agihan0Slice, eligibleForSeq, 0) : { covered: new Set() }
      const bakiSaguhatiIds = new Set()
      if (pb.selainTotal > 0) {
        for (const s of eligibleForSeq) {
          if (covA0Baki.has(s.id) && !covA0Base.has(s.id)) bakiSaguhatiIds.add(s.id)
        }
        // Jika baki Selain Subuh belum diserap penuh oleh agihan (cth tiada agihan langsung),
        // earmark slot bukan-Subuh terawal supaya baki ditunjuk (+RM, "Dari Baki Bulan Lalu")
        let terpakai = 0
        for (const s of eligibleForSeq) if (bakiSaguhatiIds.has(s.id)) terpakai += (s.kadar||0)+(s.sarapan||0)
        let bakiSelainBaki = pb.selainTotal - terpakai
        for (const s of eligibleForSeq) {
          if (bakiSelainBaki <= 0) break
          if (s.waktu === "Subuh" || coveredSeq.has(s.id) || bakiSaguhatiIds.has(s.id)) continue
          const kos = (s.kadar||0)+(s.sarapan||0)
          if (kos > 0 && kos <= bakiSelainBaki) { bakiSaguhatiIds.add(s.id); bakiSelainBaki -= kos }
          else if (kos > bakiSelainBaki) break
        }
      }
      const coveredIds = new Set(coveredSeq)
      for (const id of bakiSubuhIds) coveredIds.add(id)
      for (const id of bakiSaguhatiIds) coveredIds.add(id)

      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        importSelamat(() => import("jspdf")), importSelamat(() => import("jspdf-autotable"))
      ])
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
      const pageW = doc.internal.pageSize.getWidth()
      const mg = 10, cW = pageW - mg * 2
      let y = mg

      doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(30, 58, 95)
      doc.text(data.masjid || "Biro Pendidikan", mg, y); y += 4
      doc.setFontSize(8.5); doc.setFont("helvetica", "normal")
      doc.text("Biro Pendidikan — Laporan Sagu Hati Penceramah", mg, y); y += 3
      doc.setFontSize(7.5); doc.setTextColor(107, 114, 128)
      doc.text(`Tempoh: ${bulanLabel}   |   Tarikh Cetak: ${tarCetak}`, mg, y); y += 2
      doc.setDrawColor(30, 58, 95); doc.setLineWidth(0.4)
      doc.line(mg, y, pageW - mg, y); y += 3

      doc.setFillColor(30, 58, 95)
      doc.roundedRect(pageW - mg - 32, mg - 1, 32, 6, 1, 1, "F")
      doc.setFontSize(7); doc.setTextColor(255, 255, 255)
      doc.text("LAPORAN KEWANGAN", pageW - mg - 16, mg + 3.5, { align: "center" })

      doc.setFontSize(7.5); doc.setTextColor(124, 58, 237); doc.setFont("helvetica", "bold")
      const lj = modLejar ? lejar : null
      doc.text(lj ? "Baki Dibawa:" : "Baki Anjakan:", mg, y)
      doc.setTextColor(50, 50, 50); doc.setFont("helvetica", "normal")
      if (lj) doc.text(lj.bukaan < 0 ? `Tuntutan bulan lalu: RM ${-lj.bukaan}` : `Duit di tangan bulan lalu: RM ${lj.bukaan}`, mg + 22, y); else
      doc.text(`${data.bakiLalu?.catatan||"—"}   Selain Subuh: ${data.bakiLalu?.selainSubuhSet||0} slot (RM ${pecahBaki(data.bakiLalu).selainTotal})   Subuh: ${data.bakiLalu?.subuhSet||0} slot (RM ${pecahBaki(data.bakiLalu).subuhTotal})   Jumlah: RM ${bakiLaluTotal}`, mg + 22, y); y += 3
      const agihanTeks = lj ? (!(data.terimaan||[]).length ? "Tiada rekod" : [...data.terimaan].sort((a, b) => (a.tarikh||"").localeCompare(b.tarikh||"")).map(t => `${formatTarikh(t.tarikh)}: RM ${t.jumlah}${lj.perTerima[t.id]?.ganti > 0 ? ` (ganti RM ${lj.perTerima[t.id].ganti})` : ""}`).join("   |   "))
        : !(data.agihan||[]).length ? "Tiada rekod" : (data.agihan||[]).map((a,i) => `${getAgihanLabel(a,i)}: RM ${a.jumlah}`).join("   |   ")
      doc.setFontSize(7.5); doc.setTextColor(30, 58, 95); doc.setFont("helvetica", "bold")
      doc.text(lj ? "Terimaan:" : "Agihan Bendahari:", mg, y)
      doc.setTextColor(50, 50, 50); doc.setFont("helvetica", "normal")
      doc.text(agihanTeks, mg + 28, y); y += 3

      const cards = [
        ["Baki Lalu", `RM ${bakiLaluTotal}`, [124,58,237]],
        [lj ? "Diterima" : "Diagihkan", `RM ${totalAgihan}`, [30,58,95]],
        ["Tersedia", `RM ${bakiLaluTotal+totalAgihan}`, [15,118,110]],
        ["Dibayar", `RM ${totalDibayar}`, [22,163,74]],
        lj ? ["Tuntutan", `RM ${lj.tuntutanAkhir}`, [217,119,6]] : ["Anjakan", `RM ${totalGanjak}`, [217,119,6]],
        ["Baki Akhir", `RM ${baki}`, baki >= 0 ? [15,118,110] : [220,38,38]],
      ]
      const cardW = cW / 6
      cards.forEach(([label, value, rgb], i) => {
        const x = mg + i * cardW
        doc.setDrawColor(226,232,240); doc.setFillColor(255,255,255)
        doc.roundedRect(x, y, cardW - 1.5, 8, 1, 1, "FD")
        doc.setFontSize(6.5); doc.setTextColor(107,114,128)
        doc.text(label, x + 2, y + 2.5)
        doc.setFontSize(9); doc.setFont("helvetica","bold"); doc.setTextColor(...rgb)
        doc.text(value, x + 2, y + 6.5)
      }); y += 11

      doc.setFillColor(30,58,95); doc.rect(mg, y, 2, 4.5, "F")
      doc.setFontSize(8); doc.setFont("helvetica","bold"); doc.setTextColor(30,58,95)
      doc.text("Senarai Kuliah Bulanan", mg + 3.5, y + 3.5); y += 5

      const namaPendek = (nama) => {
        if (!nama) return "—"
        return nama.replace(/\s+bin(ti)?\s+.+$/i, "").trim().split(/\s+/).slice(0,4).join(" ")
      }
      const tableRows = slotLaporan.map((s, i) => {
        const _sebenar = s.sebenar && (s.status === "Hadir" || s.status === "Ganti")
        const dibayar = _sebenar ? (s.kadar||0) + (s.sarapan||0) : 0
        const pengRingkas = s.pengisian ? s.pengisian.split(" – ")[0] : "—"
        const _perinciStatus = s.ganti && s.ganti !== "Tiada Pengganti" ? namaPendek(s.ganti)
          : s.status === "Tangguh" ? "Tiada Pengganti"
          : "—"
        const _nota = []
        const _am = anjakanMap.get(s.id) || {}
        if (s.anjakanKe || _am.anjakanKe) _nota.push(`Anjak: ${s.anjakanKe || _am.anjakanKe}`)
        if (s.anjakanDari || _am.anjakanDari) _nota.push(`Dari: ${s.anjakanDari || _am.anjakanDari}`)
        if (bakiSubuhIds.has(s.id)) _nota.push("Dari: Baki Subuh Bulan Lalu")
        if (bakiSaguhatiIds.has(s.id)) _nota.push("Dari: Baki Bulan Lalu")
        return [
          i + 1,
          formatTarikh(s.tarikh) || s.tarikh || "—",
          s.hari || "—",
          s.waktu,
          pengRingkas,
          namaPendek(s.penceramah),
          (s.anjakanDari || anjakanMap.get(s.id)?.anjakanDari) && s.kadar > 0 ? `+RM ${(s.kadar||0)+(s.sarapan||0)}`
            : (bakiSaguhatiIds.has(s.id) || bakiSubuhIds.has(s.id)) && s.kadar > 0 ? `+RM ${(s.kadar||0)+(s.sarapan||0)}`
            : coveredIds.has(s.id) && s.kadar > 0 ? `RM ${(s.kadar||0)+(s.sarapan||0)}` : "—",
          s.status || "—",
          _perinciStatus,
          _sebenar && s.kadar > 0 ? `RM ${s.kadar}` : "—",
          _sebenar && s.sarapan > 0 ? `RM ${s.sarapan}` : "—",
          _nota.join(" / ") || "—",
          dibayar > 0 ? `RM ${dibayar}` : "—",
        ]
      })
      if (lj) tableRows.forEach((row, i) => { const d = lj.perSlot[slotLaporan[i].id]?.dahulu || 0; row[6] = d > 0 ? `RM ${d}` : "—" })
      const totalPeruntukan = slotLaporan.reduce((a, s) => coveredIds.has(s.id) && s.kadar > 0 ? a + (s.kadar||0) + (s.sarapan||0) : a, 0)
      const bakiPeruntukan = totalPeruntukan - totalDibayar

      // Insert agihan separator rows
      const slotToPeriIdx = new Map()
      slotPermulaanPdf.forEach((s, idx) => { if (s?.id) slotToPeriIdx.set(proksiIdKeTangguhId.get(s.id) || s.id, idx) })
      const tableRowsWithSep = [], rowSlotMap = new Map()
      let tblR = 0, curGroup = -1
      const akhirGroupIdx = (data.agihan || []).length - 1
      const pushLebihan = (gi) => {
        if (gi < 0 || !(surplusAgihan[gi] > 0)) return
        const akhir = gi === akhirGroupIdx
        tableRowsWithSep.push([{
          content: `Lebihan Agihan ${gi + 1}: RM ${surplusAgihan[gi]}   —   slot bulan ini telah mencukupi${akhir ? ", baki dibawa ke bulan depan" : ""}`,
          colSpan: 13,
          styles: { fillColor: [254,243,199], textColor: [146,64,14], fontStyle: "italic", fontSize: 7, halign: "left", cellPadding: { top: 1, right: 4, bottom: 1, left: 6 } }
        }])
        tblR++
      }
      slotLaporan.forEach((s, sIdx) => {
        const periIdx = slotToPeriIdx.get(s.id)
        if (periIdx !== undefined) {
          pushLebihan(curGroup)
          const ag = (data.agihan || [])[periIdx]
          const sp = slotPermulaanPdf[periIdx]
          const mulaLabel = sp ? `${formatTarikh(sp.tarikh)||sp.tarikh} ${sp.hari} ${sp.waktu}` : ""
          tableRowsWithSep.push([{
            content: `Agihan ${periIdx + 1}   RM ${ag?.jumlah || 0}${mulaLabel ? `   |   bermula: ${mulaLabel}` : ""}`,
            colSpan: 13,
            styles: { fillColor: [226,232,240], textColor: [30,58,95], fontStyle: "bold", fontSize: 7, halign: "left", cellPadding: { top: 1, right: 4, bottom: 1, left: 6 } }
          }])
          tblR++
          curGroup = periIdx
        }
        rowSlotMap.set(tblR, sIdx)
        tableRowsWithSep.push(tableRows[sIdx])
        tblR++
      })
      pushLebihan(curGroup)

      if (lj) {
        tableRowsWithSep.length = 0; rowSlotMap.clear(); tblR = 0
        const terimaan = [...(data.terimaan || [])].sort((a, b) => (a.tarikh || "").localeCompare(b.tarikh || ""))
        let ti = 0
        const barisTerima = t => {
          const pt = lj.perTerima[t.id] || {}
          const teks = `Terimaan RM ${t.jumlah || 0}   |   ${formatTarikh(t.tarikh) || t.tarikh || "—"}${pt.ganti > 0 ? `   |   termasuk RM ${pt.ganti} ganti (wang sendiri)` : ""}${t.nota ? `   |   ${t.nota}` : ""}`
          return [{ content: teks, colSpan: 13, styles: { fillColor: [220,252,231], textColor: [22,101,52], fontStyle: "bold", fontSize: 7, halign: "left", cellPadding: { top: 1, right: 4, bottom: 1, left: 6 } } }]
        }
        slotLaporan.forEach((s, sIdx) => {
          const iso = tarikhKeISO(s.tarikh, bulanYYYYMM) || "9999"
          while (ti < terimaan.length && (terimaan[ti].tarikh || "0000") <= iso) { tableRowsWithSep.push(barisTerima(terimaan[ti++])); tblR++ }
          rowSlotMap.set(tblR, sIdx); tableRowsWithSep.push(tableRows[sIdx]); tblR++
        })
        while (ti < terimaan.length) { tableRowsWithSep.push(barisTerima(terimaan[ti++])); tblR++ }
      }

      autoTable(doc, {
        startY: y, margin: { left: mg, right: mg },
        head: [["Bil.", "Tarikh", "Hari", "Waktu", "Pengisian", "Penceramah", lj ? "Bayar Dahulu" : "Peruntukan", "Status", "Perincian Status", "Sagu Hati", "Sarapan", "Nota", "Jumlah"]],
        body: tableRowsWithSep,
        foot: lj ? [
          ["","","","","","JUMLAH KESELURUHAN", `RM ${lj.totalDahulu}`,"","",`RM ${saguhatiTotal}`,`RM ${sarapanTotal}`,"",`RM ${totalDibayar}`],
          ["","","","","", lj.tuntutanAkhir > 0 ? "TUNTUTAN KEPADA BENDAHARI" : "DUIT DI TANGAN", lj.tuntutanAkhir > 0 ? `RM ${lj.tuntutanAkhir}` : `RM ${lj.bakiAkhir}`,"","","","","",""],
        ] : [
          ["","","","","","JUMLAH KESELURUHAN", `RM ${totalPeruntukan}`,"","",`RM ${saguhatiTotal}`,`RM ${sarapanTotal}`,"",`RM ${totalDibayar}`],
          ["","","","","","BAKI (Peruntukan - Sebenar)", `RM ${bakiPeruntukan}`,"","","","","",""],
        ],
        showFoot: "lastPage",
        styles: { fontSize: 11, cellPadding: 1.5, font: "helvetica" },
        headStyles: { fillColor: [30,58,95], textColor: [255,255,255], fontStyle: "bold", fontSize: 11 },
        footStyles: { fillColor: [239,246,255], textColor: [30,58,95], fontStyle: "bold", fontSize: 11 },
        alternateRowStyles: { fillColor: [248,250,252] },
        columnStyles: {
          0: { halign:"center", cellWidth:8 }, 1: { cellWidth:14 }, 2: { cellWidth:12 },
          3: { cellWidth:16 }, 4: { cellWidth:26 }, 5: { cellWidth:43 },
          6: { halign:"right", cellWidth:20 }, 7: { cellWidth:16 }, 8: { cellWidth:32 },
          9: { halign:"right", cellWidth:18 }, 10: { halign:"right", cellWidth:15 },
          11: { cellWidth:39 }, 12: { halign:"right", cellWidth:18 },
        },
        didParseCell: (d) => {
          if (d.column.index === 3 && d.section === "body") {
            const bg = { Subuh:[238,242,255], Duha:[255,251,235], Jumaat:[240,253,244], Maghrib:[255,241,242], Isyak:[250,245,255] }[d.cell.raw]
            const txt = { Subuh:[55,48,163], Duha:[146,64,14], Jumaat:[20,83,45], Maghrib:[159,18,57], Isyak:[91,33,182] }[d.cell.raw]
            if (bg) { d.cell.styles.fillColor = bg; d.cell.styles.textColor = txt; d.cell.styles.fontStyle = "bold" }
          }
          if (d.column.index === 7 && d.section === "body") {
            const c = { Hadir:[22,163,74], Ganti:[37,99,235], Tangguh:[217,119,6] }[d.cell.raw]
            if (c) { d.cell.styles.textColor = c; d.cell.styles.fontStyle = "bold" }
          }
          if (d.column.index === 12 && d.section === "body" && d.cell.raw !== "—") {
            d.cell.styles.textColor = [22,163,74]; d.cell.styles.fontStyle = "bold"
          }
          if (d.column.index === 6 && d.section === "body" && d.cell.raw !== "—") {
            const slotIdx = rowSlotMap.get(d.row.index)
            if (slotIdx === undefined) return
            const slot = slotLaporan[slotIdx]
            const _amP = anjakanMap.get(slot?.id) || {}
            if (slot?.anjakanKe || _amP.anjakanKe) { d.cell.styles.textColor = [160,160,160]; d.cell.styles.fontStyle = "italic" }
            else if (slot?.anjakanDari || _amP.anjakanDari) { d.cell.styles.textColor = [146,64,14]; d.cell.styles.fontStyle = "normal" }
            else if (bakiSaguhatiIds.has(slot?.id) || bakiSubuhIds.has(slot?.id)) { d.cell.styles.textColor = [109,40,217]; d.cell.styles.fontStyle = "normal" }
            else if (coveredIds.has(slot?.id)) { d.cell.styles.textColor = [30,58,95]; d.cell.styles.fontStyle = "normal" }
          }
          if (d.section === "foot" && [6,9,10,12].includes(d.column.index)) d.cell.styles.halign = "right"
        },
        didDrawCell: (d) => {
          if (d.column.index === 6 && d.section === "body" && d.cell.raw !== "—") {
            const slotIdx = rowSlotMap.get(d.row.index)
            if (slotIdx === undefined) return
            const slot = slotLaporan[slotIdx]
            const _amD = anjakanMap.get(slot?.id) || {}
            if (slot?.anjakanKe || _amD.anjakanKe) {
              const fsPt = d.cell.styles.fontSize || 8
              const padR = d.cell.padding?.right ?? 1.5
              doc.setFont("helvetica", "normal"); doc.setFontSize(fsPt)
              const tw = doc.getTextWidth(String(d.cell.raw))
              const xR = d.cell.x + d.cell.width - padR
              const xL = xR - tw
              const lineY = d.cell.textPos
                ? d.cell.textPos.y - fsPt * 0.352 * 0.35
                : d.cell.y + (d.cell.padding?.top ?? 1.5) + fsPt * 0.352 * 0.5
              doc.setDrawColor(160,160,160); doc.setLineWidth(0.3)
              doc.line(xL, lineY, xR, lineY)
            }
          }
        },
      })
      tambahBahagianHelwaPdf(doc, autoTable, data, { mg, formatTarikh, namaPendek })
      const namaFail = `Laporan_Sagu_Hati_${(bulanLabel||"Kewangan").replace(/\s+/g,"_")}.pdf`
      const blobUrl = URL.createObjectURL(doc.output("blob"))
      try {
        const pageImgs = await renderPdfKeImej(doc.output("arraybuffer"))
        setPraState({ url: blobUrl, namaFail, pages: pageImgs })
      } catch (e) {
        // PDF sedia (blobUrl) — cuma pratonton imej gagal. Kekalkan modal
        // dengan butang "Muat Turun" berfungsi, bukan senyap terus gagal.
        console.error("Gagal papar pratonton (dokumen tetap sedia untuk muat turun):", e)
        setPraState({ url: blobUrl, namaFail, pages: null, ralatPratonton: true })
      }
    } catch (e) {
      console.error("Gagal jana PDF:", e)
      notis("Gagal jana laporan PDF: " + (e?.message || "ralat tidak diketahui"))
    }
    finally { setJanaPDF(false) }
  }

  async function renderPdfKeImej(arrayBuffer) {
    const pdfjs = await importSelamat(() => import("pdfjs-dist"))
    const workerUrl = (await importSelamat(() => import("pdfjs-dist/build/pdf.worker.min.mjs?url"))).default
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise
    const imgs = []
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const viewport = page.getViewport({ scale: 2 })
      const canvas = document.createElement("canvas")
      canvas.width = viewport.width; canvas.height = viewport.height
      await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise
      imgs.push(canvas.toDataURL("image/jpeg", 0.9))
    }
    return imgs
  }

  useKembaliSistem(!!praState, () => setPraState(null))

  // Rangka: dalam pratonton admin dan portal, kepala skrin datang daripada luar atau BarTajuk di sini
  const rangka = isi => (
    <div style={{ background: C.bg, minHeight: pratonton ? 0 : "100svh" }}>
      {!pratonton && <BarTajuk tajuk="Laporan kewangan" sub={data?.masjid || "Biro Pendidikan dan Dakwah"} />}
      <div style={{ padding: "8px 20px 40px" }}>{isi}</div>
    </div>
  )
  const memuat = <div role="status" aria-label="Memuatkan"><Ske tinggi={190} jejari={24} style={{ marginBottom: 20 }} /><Ske tinggi={64} jejari={16} style={{ marginBottom: 10 }} /><Ske tinggi={64} jejari={16} /></div>

  if (status === "loading") return rangka(memuat)
  if (status === "invalid") return rangka(
    <div style={{ textAlign: "center", padding: "48px 8px" }}>
      <Lock size={36} color={C.txtMuted} aria-hidden="true" />
      <h2 style={{ fontSize: 21, fontWeight: "800", lineHeight: 1.3, color: C.txt, margin: "12px 0 6px" }}>Laporan tidak dapat dibuka</h2>
      <p style={{ fontSize: 16, lineHeight: 1.5, color: C.txtMuted, marginBottom: 20 }}>Pautan ini tidak sah atau sudah tamat tempoh. Minta pautan baharu daripada pentadbir.</p>
      <Butang varian="sekunder" onClick={onAdminLogin}>{pratonton ? "Tutup" : "Log masuk pentadbir"}</Butang>
    </div>
  )

  const h2 = { fontSize: 19, fontWeight: "800", color: C.txt, lineHeight: 1.35 }
  const nota = { margin: "2px 0 8px", fontSize: 14, lineHeight: 1.45, color: C.txtMuted }
  const baris = (kunci, atas, tajuk, sub, amaran, jumlah, masuk) => (
    <div key={kunci} style={{ minHeight: 60, padding: "11px 0", display: "flex", alignItems: "center", gap: 12, borderTop: `1px solid ${C.border}`, color: C.txt }}>
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        {atas && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted }}>{atas}</span>}
        <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3 }}>{tajuk}</span>
        {[...sub.map(t => [t, false]), ...amaran.map(t => [t, true])].filter(([t]) => t).map(([t, a]) => <span key={t} style={{ display: "block", fontSize: 14, lineHeight: 1.4, fontWeight: a ? "600" : "400", color: a ? C.warningTxt : C.txtMuted, marginTop: 2 }}>{t}</span>)}
      </span>
      <span style={{ flexShrink: 0, fontSize: 16, fontWeight: "800", fontVariantNumeric: "tabular-nums", color: masuk ? C.greenTxt : C.txt }}>{jumlah}</span>
    </div>
  )
  const bila = s => [s.hari, formatTarikh(s.tarikh), s.waktu].filter(Boolean).join(", ")
  const kos = s => (s.kadar || 0) + (s.sarapan || 0)
  const helwa = data ? ringkasHelwa(data) : null
  const kiraan = data && { dilapor: semuaSlot.filter(s => s.status).length, jumlah: semuaSlot.length, pdf: pratonton ? null : { onClick: downloadPDF, loading: janaPDF } }

  return rangka(
    <>
      {bulanList.length > 0 && <div style={{ marginBottom: 14 }}><PilihBulan senarai={bulanList} nilai={bulanAktifId} onUbah={setBulanAktifId} /></div>}
      {!bulanList.length && <KeadaanKosong ikon={FileText} mesej="Belum ada laporan" petunjuk="Laporan akan dipaparkan di sini apabila disediakan." />}
      {muatData && memuat}
      {ralatMuat && (
        <div role="alert" style={{ padding: 16, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>
          Gagal memuatkan laporan bulan ini. {ralatMuat}
          <Butang saiz="sm" varian="bahayaHalus" penuh={false} onClick={() => { setHasil(null); setCuba(c => c + 1) }} style={{ marginTop: 10 }}>Cuba lagi</Butang>
        </div>
      )}

      {!muatData && data && (
        <>
          {modLejar ? <RingkasanLejar lejar={lejar} {...kiraan} /> : <RingkasanKewangan {...{ baki, bakiLaluTotal, totalAgihan, totalDibayar, totalGanjak }} {...kiraan} />}

          <section style={{ marginTop: 26 }}>
            <h2 style={h2}>{modLejar ? "Diterima daripada bendahari" : "Agihan bendahari"}</h2>
            <p style={nota}>Jumlah RM {totalAgihan}</p>
            <Kumpulan>{modLejar ? <>
              {lejar.bukaan !== 0 && baris("bukaan", null, lejar.bukaan < 0 ? "Tuntutan dari bulan lalu" : "Baki dari bulan lalu", [], [], rm(lejar.bukaan))}
              {[...(data.terimaan || [])].sort((a, b) => (a.tarikh || "").localeCompare(b.tarikh || "")).map((t, i) => baris(t.id || i, null, formatTarikh(t.tarikh) || "Tiada tarikh", [lejar.perTerima[t.id]?.ganti > 0 && `RM ${lejar.perTerima[t.id].ganti} untuk ganti wang sendiri`, t.nota], [], `+${t.jumlah}`, true))}
              {!(data.terimaan || []).length && <p style={{ fontSize: 16, color: C.txtMuted, padding: "8px 0" }}>Belum ada wang diterima.</p>}
            </> : <>
              {(data.agihan || []).map((a, i) => baris(a.id || i, null, `Agihan ${i + 1}`, [], [], `+${a.jumlah || 0}`, true))}
              {!(data.agihan || []).length && <p style={{ fontSize: 16, color: C.txtMuted, padding: "8px 0" }}>Belum ada agihan.</p>}
              {bakiLaluTotal > 0 && baris("lalu", null, "Baki dari bulan lalu", [`Subuh: ${_pb.subuhSlot} kuliah × RM ${_pb.kadarSubuh} = RM ${_pb.subuhTotal}`, `Selain Subuh: ${data.bakiLalu?.selainSubuhSet || 0} kuliah × RM ${_pb.kadarSelain} = RM ${_pb.selainTotal}`, data.bakiLalu?.catatan], [], `+${bakiLaluTotal}`, true)}
            </>}</Kumpulan>
          </section>

          {data.minggu.map((minggu, mIdx) => {
            const slots = minggu.slots.filter(s => !s.muslimat && !s.ditangguhJadual)
            if (!slots.length) return null
            return (
              <section key={minggu.id || mIdx} style={{ marginTop: 26 }}>
                <h2 style={h2}>Minggu {mIdx + 1}</h2>
                <p style={nota}>Dibayar RM {slots.reduce((a, s) => (s.sebenar ? a + kos(s) : a), 0)}</p>
                <Kumpulan>{slots.map(s => baris(s.id, bila(s), s.penceramah || "Belum ditetapkan", [], [
                  s.status && s.status !== "Hadir" && [s.status === "Tangguh" ? "Ditangguh" : s.status, s.ganti].filter(Boolean).join(": "),
                  modLejar && lejar.perSlot[s.id]?.dahulu > 0 && `RM ${lejar.perSlot[s.id].dahulu} didahulukan dengan wang sendiri`,
                  s.anjakanDari && `Dianjak dari ${s.anjakanDari}`, s.anjakanKe && `Dianjak ke ${s.anjakanKe}`,
                ], s.sebenar && kos(s) > 0 ? `RM ${kos(s)}` : "—"))}</Kumpulan>
              </section>
            )
          })}

          {helwa.senarai.length > 0 && (
            <section style={{ marginTop: 26 }}>
              <h2 style={h2}>Kuliah Muslimat</h2>
              <p style={nota}>Saguhati diuruskan HELWA: {helwa.hadir} kuliah, RM {helwa.total}. Tidak dikira dalam laporan ini.</p>
              <Kumpulan>{helwa.senarai.map(({ slot }) => baris(slot.id, bila(slot), slot.penceramah || "Belum ditetapkan", [], [slot.status && slot.status !== "Hadir" && slot.status], helwaBerlangsung(slot) ? `RM ${KADAR_HELWA}` : "—"))}</Kumpulan>
            </section>
          )}

          <div style={{ marginTop: 26, borderTop: `2px solid ${C.txt}`, paddingTop: 14, display: "flex", justifyContent: "space-between", gap: 12, fontSize: 17, fontWeight: "800", color: C.txt }}><span>Jumlah dibayar, {bulanLabel}</span><span style={{ whiteSpace: "nowrap" }}>RM {totalDibayar}</span></div>
        </>
      )}
      {praState && <PratontonPdf dok={praState} tajuk="Laporan" onTutup={() => setPraState(null)} />}
    </>
  )
}
