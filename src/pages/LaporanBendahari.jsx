import { useState, useEffect } from "react"
import { supabase } from "../supabase.js"
import { useTheme } from "../context/ThemeContext.jsx"
import { Ske } from "../components/ui/Ske.jsx"
import { useUi } from "../context/UiContext.jsx"
import { FileText, Lock } from "lucide-react"
import { useKembaliSistem } from "../hooks/useKembaliSistem.js"
import PratontonPdf from "../components/PratontonPdf.jsx"
import { Kumpulan } from "../components/ui/Kumpulan.jsx"
import { saguhatiPengerusi } from "../biro/programBesar.js"
import BarTajuk from "../components/layout/BarTajuk.jsx"
import Butang from "../components/ui/Butang.jsx"
import KeadaanKosong from "../components/ui/KeadaanKosong.jsx"
import PilihBulan from "./portal/PilihBulan.jsx"
import { bulanLalai } from "./portal/useBulanPortal.js"
import { rm } from "../biro/ringkasan.js"
import { labelDariBulan } from "../biro/kosong.js"
import { formatTarikh } from "../biro/tarikh.js"
import RingkasanKewangan from "../components/kewangan/RingkasanKewangan.jsx"
import RingkasanLejar from "../components/kewangan/RingkasanLejar.jsx"
import { BULAN_MULA_LAPORAN, adaLejar, bulanLaporan, kiraLejar } from "../biro/lejar.js"
import { teksSah } from "../biro/serahan.js"
import { janaPdfLejar } from "../biro/jana/laporanLejar.js"
import { renderPdfKeImej } from "../biro/jana/pdfImej.js"
import { pecahBaki } from "../biro/agihan.js"
import { ringkasHelwa, KADAR_HELWA, helwaBerlangsung } from "../biro/helwa.js"


// Portal (pautan berasingan + PIN pilihan) → portal_bendahari; pratonton pentadbir yang log masuk → get_laporan_bendahari
function ambilLaporan(token, pin, portal, bulanId) {
  if (portal) return supabase.rpc("portal_bendahari", { p_token: token, p_pin: pin || null, p_bulan_id: bulanId || null })
  return supabase.rpc("get_laporan_bendahari", bulanId ? { p_token: token, p_bulan_id: bulanId } : { p_token: token })
}

export default function LaporanBendahari({ token, onAdminLogin, pratonton = false, portal = false, pin = null, tajuk }) {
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
      const senarai = bulanLaporan(result)
      setBulanList(senarai)
      setStatus("valid")
      if (senarai.length > 0) setBulanAktifId(bulanLalai(senarai))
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

  async function paparPDF(doc) {
    const namaFail = `Laporan_Kewangan_${(bulanLabel||"Bulan").replace(/\s+/g,"_")}.pdf`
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
  }

  async function downloadPDF() {
    if (!data || janaPDF) return
    setJanaPDF(true)
    try {
      await paparPDF(await janaPdfLejar({ data, bulan: bulanList.find(b => b.id === bulanAktifId)?.bulan || "", label: bulanLabel }))
    } catch (e) {
      console.error("Gagal jana PDF:", e)
      notis("Gagal jana laporan PDF: " + (e?.message || "ralat tidak diketahui"))
    }
    finally { setJanaPDF(false) }
  }

  useKembaliSistem(!!praState, () => setPraState(null))

  // Rangka: dalam pratonton admin dan portal, kepala skrin datang daripada luar atau BarTajuk di sini
  const rangka = isi => (
    <div style={{ background: C.bg, minHeight: pratonton ? 0 : "100svh" }}>
      {!pratonton && <BarTajuk tajuk={tajuk || "Laporan kewangan"} sub={tajuk ? "Laporan kewangan" : data?.masjid || "Biro Pendidikan dan Dakwah"} />}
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
      {!bulanList.length && <KeadaanKosong ikon={FileText} mesej="Belum ada laporan" petunjuk={`Laporan bermula ${labelDariBulan(BULAN_MULA_LAPORAN)} dan akan dipaparkan di sini apabila disediakan.`} />}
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
              {[...(data.terimaan || [])].sort((a, b) => (a.tarikh || "").localeCompare(b.tarikh || "")).map((t, i) => baris(t.id || i, null, formatTarikh(t.tarikh) || "Tiada tarikh", [lejar.perTerima[t.id]?.ganti > 0 && `RM ${lejar.perTerima[t.id].ganti} untuk ganti wang sendiri`, teksSah(t), t.nota], [], `+${t.jumlah}`, true))}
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
                  saguhatiPengerusi(s) && s.status !== "Tangguh" && "Saguhati diberi terus oleh Pengerusi",
                  s.sebenar && s.sarapan > 0 && `Termasuk RM ${s.sarapan} sarapan`,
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
      {praState && <PratontonPdf dok={praState} tajuk="Laporan kewangan" onTutup={() => setPraState(null)} />}
    </>
  )
}
