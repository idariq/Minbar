import { useState } from "react"
import { Check, CheckCheck, ChevronDown, ChevronRight, Clock, MoreVertical, Plus, Repeat, Trash2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import { STATUS_OPTS } from "../konstanta.js"
import RingkasanKewangan from "../../components/kewangan/RingkasanKewangan.jsx"
import RingkasanLejar from "../../components/kewangan/RingkasanLejar.jsx"
import TerimaanKad from "./TerimaanKad.jsx"
import { ramalLejar, tukarKeLejar } from "../lejar.js"
import { bolehSarapan } from "../templat.js"
import { agihKosong } from "../kosong.js"
import { pecahBaki } from "../agihan.js"
import { janaAgihanDariJadual } from "../templat.js"
import { KADAR_HELWA, helwaBerlangsung, ringkasHelwa } from "../helwa.js"
import { formatTarikh, tarikhKeISO } from "../tarikh.js"

/** Tab Laporan (kewangan) bulan aktif: ringkasan, persediaan bulan, dan senarai slot dengan butang status pantas. */
export default function KewanganTab(p) {
  const { C } = useTheme()
  const { lejar, baki, bakiLaluTotal, janaLaporanPDF, laporanLoading, bendahariLink, bulanAktif, cariPenceramah, data, expandSlot, inp, kemas, kemasSlot, menuSlot, mingguBuka, padamKonfirmSlot, penceramahList, sahkan, salinLink, setExpandSlot, setMenuSlot, setMingguBuka, setPadamKonfirmSlot, setPratontonBendahari, setSalinLink, slotPermulaan, totalAgihan, totalDibayar, totalGanjak, waktuText, waktuWarna } = p
  const [tapis, setTapis] = useState("semua") // semua | belum
  // Terbuka pada mulanya hanya jika belum diisi; kemudian ikut pilihan pengguna (tak tertutup sendiri ketika menaip)
  const [persediaanTerbuka, setPersediaanBuka] = useState(() => (bakiLaluTotal === 0 && totalAgihan === 0))

  const BUTANG_STATUS = [["Hadir", "Hadir", Check, C.green], ["Ganti", "Ganti", Repeat, C.primary], ["Tangguh", "Tangguh", Clock, C.amber]]
  const layak = s => !s.muslimat && !s.ditangguhJadual
  const isoSlot = s => tarikhKeISO(s.tarikh, bulanAktif?.bulan)
  const d0 = new Date()
  const hariIni = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, "0")}-${String(d0.getDate()).padStart(2, "0")}`

  const modLejar = !!lejar
  const ramalan = modLejar ? ramalLejar(data, bulanAktif?.bulan, hariIni) : null
  const semua = data.minggu.flatMap(m => m.slots).filter(layak)
  const dilapor = semua.filter(s => s.status).length
  const belum = semua.length - dilapor
  const nAuto = semua.filter(s => s.hadirAuto).length
  let idxSemasa = data.minggu.findIndex(m => m.slots.some(s => layak(s) && !s.status && (isoSlot(s) || "z") <= hariIni))
  if (idxSemasa < 0) idxSemasa = data.minggu.findIndex(m => m.slots.some(s => layak(s) && (isoSlot(s) || "") >= hariIni))
  if (idxSemasa < 0) idxSemasa = 0

  // Satu ketukan: Hadir/Ganti/Tangguh. Ketuk semula status yang sama = kosongkan.
  function tetapStatus(mIdx, slot, val) {
    // Hadir (auto) yang diketuk Hadir semula = disahkan (kekal Hadir, tanda auto dibuang)
    const sahkanAuto = slot.hadirAuto && val === "Hadir"
    const baru = sahkanAuto ? "Hadir" : slot.status === val ? "" : val
    kemas(d => {
      const s = d.minggu[mIdx].slots.find(x => x.id === slot.id)
      if (!s) return
      s.hadirAuto = false
      s.autoTutup = baru === "" // dikosongkan sendiri oleh pengguna → jangan ditanda auto semula
      s.status = baru
      s.sebenar = baru === "Hadir" || baru === "Ganti"
      if (baru === "Tangguh") s.ganti = "Tiada Pengganti"
      else if (s.ganti === "Tiada Pengganti") s.ganti = ""
    })
    if (baru === "Ganti") { setExpandSlot(slot.id); setMenuSlot(null) }
  }
  function semuaHadir(mIdx, ids) {
    kemas(d => d.minggu[mIdx].slots.forEach(s => { if (ids.includes(s.id)) { s.status = "Hadir"; s.sebenar = true } }))
  }

  const pb = pecahBaki(data.bakiLalu)
  const kad = { background: C.card, border: `1.5px solid ${C.navyTxt}30`, borderRadius: 10, marginBottom: 12 }
  return (
        <>
          {modLejar
            ? <RingkasanLejar {...{ lejar, ramalan, dilapor, jumlah: semua.length }} pdf={{ onClick: janaLaporanPDF, loading: laporanLoading }} />
            : <RingkasanKewangan {...{ baki, bakiLaluTotal, totalAgihan, totalDibayar, totalGanjak, dilapor, jumlah: semua.length }} pdf={{ onClick: janaLaporanPDF, loading: laporanLoading }} />}

          {modLejar && <TerimaanKad {...{ data, bulan: bulanAktif?.bulan, lejar, kemas, inp, hariIni, sahkan }} />}

          {/* Persediaan bulan (diisi sekali sebulan) — enjin agihan lama sahaja */}
          {!modLejar && (
          <div style={{ ...kad, overflow: "hidden" }}>
            <button onClick={() => setPersediaanBuka(!persediaanTerbuka)} aria-expanded={persediaanTerbuka} style={{ width: "100%", minHeight: 52, display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "none", border: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: "700", fontSize: 13, color: C.navyTxt }}>Persediaan bulan</div>
                <div style={{ fontSize: 12, color: C.txtMuted }}>Baki lalu RM {bakiLaluTotal} · Agihan RM {totalAgihan} ({(data.agihan || []).length} kali)</div>
              </div>
              {persediaanTerbuka ? <ChevronDown size={16} color={C.txtMuted} /> : <ChevronRight size={16} color={C.txtMuted} />}
            </button>
            {persediaanTerbuka && (
              <div style={{ padding: "0 10px 6px", borderTop: `1px solid ${C.border}`, paddingTop: 10 }}>
          <div style={{ background: C.purpleLt, border: `1.5px solid ${C.purple}`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
            <div style={{ fontWeight: "700", color: C.purple, fontSize: 12, marginBottom: 10 }}>Baki Anjakan Bulan Lalu</div>
            {/* Baris Subuh */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
              <input type="checkbox" id="bakiSubuhChk" checked={(data.bakiLalu.subuhSet || 0) > 0} onChange={e => kemas(d => { d.bakiLalu.subuhSet = e.target.checked ? (d.bakiLalu.subuhSet > 0 ? d.bakiLalu.subuhSet : 1) : 0 })} style={{ width: 20, height: 20, cursor: "pointer", accentColor: C.purple, flexShrink: 0 }} />
              <label htmlFor="bakiSubuhChk" style={{ fontSize: 12, color: C.purple, fontWeight: "600", minWidth: 80, cursor: "pointer" }}>Subuh</label>
              <input aria-label="Bilangan slot Subuh dibawa dari bulan lalu" type="number" min={0} value={data.bakiLalu.subuhSet || 0} onChange={e => kemas(d => { d.bakiLalu.subuhSet = Math.max(0, Number(e.target.value) || 0) })} onFocus={e => e.target.select()} style={{ ...inp, width: 52, textAlign: "center" }} />
              <span style={{ fontSize: 12, color: C.purple }}>slot</span>
              <span style={{ fontSize: 12, color: C.txtMuted, flex: 1, display: "flex", alignItems: "center", gap: 4 }}>× RM<input aria-label="Kadar baki Subuh (RM per slot)" type="number" min={1} value={pb.kadarSubuh} onChange={e => kemas(d => { d.bakiLalu.kadarSubuh = Math.max(1, Number(e.target.value) || 150) })} onFocus={e => e.target.select()} style={{ ...inp, width: 60, textAlign: "center", padding: "6px 4px" }} /></span>
              <span style={{ fontSize: 12, fontWeight: "800", color: C.purple }}>RM {pb.subuhTotal}</span>
            </div>
            {/* Baris Selain Subuh */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <input type="checkbox" id="bakiSelainChk" checked={(data.bakiLalu.selainSubuhSet || 0) > 0} onChange={e => kemas(d => { d.bakiLalu.selainSubuhSet = e.target.checked ? (d.bakiLalu.selainSubuhSet > 0 ? d.bakiLalu.selainSubuhSet : 1) : 0 })} style={{ width: 20, height: 20, cursor: "pointer", accentColor: C.purple, flexShrink: 0 }} />
              <label htmlFor="bakiSelainChk" style={{ fontSize: 12, color: C.purple, fontWeight: "600", minWidth: 80, cursor: "pointer" }}>Selain Subuh</label>
              <input aria-label="Bilangan slot selain Subuh dibawa dari bulan lalu" type="number" min={0} value={data.bakiLalu.selainSubuhSet || 0} onChange={e => kemas(d => { d.bakiLalu.selainSubuhSet = Math.max(0, Number(e.target.value) || 0) })} onFocus={e => e.target.select()} style={{ ...inp, width: 52, textAlign: "center" }} />
              <span style={{ fontSize: 12, color: C.purple }}>slot</span>
              <span style={{ fontSize: 12, color: C.txtMuted, flex: 1, display: "flex", alignItems: "center", gap: 4 }}>× RM<input aria-label="Kadar baki Selain (RM per slot)" type="number" min={1} value={pb.kadarSelain} onChange={e => kemas(d => { d.bakiLalu.kadarSelain = Math.max(1, Number(e.target.value) || 100) })} onFocus={e => e.target.select()} style={{ ...inp, width: 60, textAlign: "center", padding: "6px 4px" }} /></span>
              <span style={{ fontSize: 12, fontWeight: "800", color: C.purple }}>RM {pb.selainTotal}</span>
            </div>
            {/* Jumlah auto */}
            <div style={{ borderTop: `1px solid ${C.purple}40`, paddingTop: 8, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: C.purple, fontWeight: "600" }}>Jumlah Baki:</span>
              <span style={{ fontSize: 15, fontWeight: "800", color: C.purple }}>RM {bakiLaluTotal}</span>
            </div>
            <input value={data.bakiLalu.catatan} onChange={e => kemas(d => { d.bakiLalu.catatan = e.target.value })} placeholder="Catatan baki lalu..." style={{ ...inp, fontSize: 12 }} />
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
                  <div style={{ fontSize: 12, color: C.navyTxt, marginBottom: 3, fontStyle: "italic" }}>Bermula: {spLabel}</div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input aria-label="Jumlah agihan (RM)" type="number" value={a.jumlah} onChange={e => kemas(d => { d.agihan[aIdx].jumlah = Number(e.target.value) || 0 })} onFocus={e => e.target.select()} placeholder="RM" style={{ ...inp, flex: 1, fontSize: 12 }} />
                    <button aria-label="Buang agihan" onClick={() => kemas(d => { d.agihan.splice(aIdx, 1) })} style={{ minWidth: 44, minHeight: 44, margin: -6, padding: "6px 8px", borderRadius: 7, border: "none", background: "none", cursor: "pointer", color: C.danger, flexShrink: 0 }}><Trash2 size={14} /></button>
                  </div>
                </div>
              )
            })}
            <button onClick={() => kemas(d => { d.agihan.push(agihKosong()) })} style={{ minHeight: 44, width: "100%", padding: "7px", borderRadius: 8, border: `1px dashed ${C.navyTxt}50`, background: "transparent", cursor: "pointer", fontSize: 12, color: C.navyTxt, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}><Plus size={13} /> Tambah Agihan</button>
          </div>
                <button onClick={async () => { if (await sahkan({ tajuk: "Kira semula agihan?", mesej: "Agihan akan diganti dengan jumlah saguhati + sarapan setiap minggu mengikut jadual semasa. Jumlah yang anda sunting akan hilang.", labelYa: "Kira semula" })) kemas(d => { d.agihan = janaAgihanDariJadual(d) }) }}
                  style={{ minHeight: 44, width: "100%", marginBottom: 10, borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, color: C.navyTxt, cursor: "pointer", fontSize: 13, fontWeight: "700", fontFamily: "inherit" }}>
                  Kira semula agihan daripada jadual
                </button>
                <button onClick={async () => {
                  if (!(await sahkan({ tajuk: "Tukar bulan ini ke lejar tunai?", mesej: "Setiap agihan jadi satu terimaan (tarikh = slot permulaannya) dan baki lalu jadi baki bukaan. Slot yang dibayar dahulu dengan wang sendiri akan dikira sebagai tuntutan. Tanda anjakan dibuang. Salinan agihan asal disimpan. Teruskan?", labelYa: "Tukar ke lejar" }))) return
                  kemas(d => { Object.assign(d, tukarKeLejar(d, bulanAktif?.bulan, slotPermulaan)) })
                }}
                  style={{ minHeight: 44, width: "100%", marginBottom: 10, borderRadius: 8, border: `1px solid ${C.navyTxt}50`, background: "transparent", color: C.navyTxt, cursor: "pointer", fontSize: 12, fontWeight: "700" }}>
                  Tukar bulan ini ke lejar tunai
                </button>
              </div>
            )}
          </div>
          )}

          {/* Penapis */}
          <div role="group" aria-label="Penapis slot" style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            {[["semua", `Semua (${semua.length})`], ["belum", `Belum dilaporkan (${belum})`], ...(nAuto > 0 ? [["auto", `Hadir auto (${nAuto})`]] : [])].map(([k, l]) => (
              <button key={k} aria-pressed={tapis === k} onClick={() => setTapis(k)} style={{ minHeight: 40, padding: "6px 14px", borderRadius: 20, border: `1.5px solid ${tapis === k ? C.navy : C.border}`, background: tapis === k ? C.navy : C.card, color: tapis === k ? "white" : C.txt, cursor: "pointer", fontSize: 13, fontWeight: "700", fontFamily: "inherit" }}>{l}</button>
            ))}
          </div>
          {tapis === "belum" && belum === 0 && <div style={{ padding: "18px 8px", textAlign: "center", color: C.greenTxt, fontWeight: "700", fontSize: 13 }}>Semua slot sudah dilaporkan ✓</div>}

          {data.minggu.map((minggu, mIdx) => {
            const slotLayak = minggu.slots.filter(layak)
            const bukaAsal = tapis !== "semua" ? true : (mingguBuka[mIdx] ?? mIdx === idxSemasa)
            const buka = bukaAsal
            const dibayarMinggu = slotLayak.reduce((a, s) => s.sebenar ? a + (s.kadar || 0) + (s.sarapan || 0) : a, 0)
            const dilaporMinggu = slotLayak.filter(s => s.status).length
            const slotPapar = tapis === "belum" ? slotLayak.filter(s => !s.status) : tapis === "auto" ? slotLayak.filter(s => s.hadirAuto) : slotLayak
            if (tapis !== "semua" && !slotPapar.length) return null
            const layakHadir = slotLayak.filter(s => !s.status && (isoSlot(s) || "z") <= hariIni)
            return (
              <div key={minggu.id || mIdx} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 12, overflow: "hidden" }}>
                <div style={{ background: C.navy, display: "flex", alignItems: "center", padding: "8px 12px", gap: 8 }}>
                  <div style={{ flex: 1, cursor: "pointer", minHeight: 36, display: "flex", flexDirection: "column", justifyContent: "center" }} onClick={() => setMingguBuka(p => ({ ...p, [mIdx]: !buka }))}>
                    <div style={{ color: "white", fontWeight: "700", fontSize: 13 }}>Minggu {mIdx + 1}</div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", marginTop: 1 }}>{dilaporMinggu}/{slotLayak.length} dilaporkan · Dibayar RM {dibayarMinggu}</div>
                  </div>
                  {buka && layakHadir.length > 0 && (
                    <button onClick={async () => { if (await sahkan({ tajuk: "Tandakan semua hadir?", mesej: `Tandakan ${layakHadir.length} slot Minggu ${mIdx + 1} yang sudah berlalu dan belum dilaporkan sebagai Hadir (sagu hati diberikan)?`, labelYa: "Tandakan Hadir" })) semuaHadir(mIdx, layakHadir.map(x => x.id)) }}
                      style={{ minHeight: 36, padding: "4px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.45)", background: "rgba(255,255,255,0.12)", color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700", display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}>
                      <CheckCheck size={14} /> Semua hadir ({layakHadir.length})
                    </button>
                  )}
                  <button aria-label={buka ? "Tutup minggu" : "Buka minggu"} aria-expanded={buka} onClick={() => setMingguBuka(p => ({ ...p, [mIdx]: !buka }))} style={{ minWidth: 36, minHeight: 36, background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
                    {buka ? <ChevronDown size={16} color="white" /> : <ChevronRight size={16} color="white" />}
                  </button>
                </div>
                {buka && (
                  <div style={{ padding: "10px 10px 6px" }}>
                    {slotPapar.map((slot) => {
                      const isExp = expandSlot === slot.id
                      const dibayar = slot.sebenar ? (slot.kadar || 0) + (slot.sarapan || 0) : 0
                      const lewat = !slot.status && (isoSlot(slot) || "z") <= hariIni
                      return (
                        <div key={slot.id} style={{ border: isExp ? `1.5px solid ${C.navyTxt}` : `1px solid ${C.border}`, borderLeft: lewat && !isExp ? `4px solid ${C.amber}` : undefined, borderRadius: 8, marginBottom: 8, overflow: "hidden", background: slot.dariGanjak ? C.warningLt : C.bg }}>
                          <div style={{ padding: "8px 10px 10px", background: isExp ? C.primaryLt : "transparent", borderBottom: isExp ? `1px solid ${C.border}` : "none" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, cursor: "pointer", minWidth: 0 }} onClick={() => { setExpandSlot(isExp ? null : slot.id); setMenuSlot(null) }}>
                                <div style={{ minWidth: 38 }}>
                                  <div style={{ fontSize: 12, fontWeight: "700", color: C.navyTxt }}>{formatTarikh(slot.tarikh) || "—"}</div>
                                  <div style={{ fontSize: 12, color: C.txtMuted }}>{slot.hari}</div>
                                </div>
                                <span style={{ fontSize: 12, fontWeight: "600", padding: "1px 5px", borderRadius: 4, background: waktuWarna[slot.waktu] || C.bg, color: waktuText[slot.waktu] || C.txtMuted, whiteSpace: "nowrap" }}>{slot.waktu}</span>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: 13, fontWeight: "600", color: C.txt, overflowWrap: "anywhere", lineHeight: 1.3 }}>{slot.penceramah || <span style={{ color: C.txtMuted }}>Penceramah...</span>}</div>
                                  {slot.status === "Ganti" && <div style={{ fontSize: 12, color: slot.ganti ? C.primary : C.danger, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{slot.ganti ? `Diganti: ${slot.ganti}` : "Pilih pengganti ›"}</div>}
                                  {slot.status === "Tangguh" && <div style={{ fontSize: 12, color: C.amber }}>{modLejar ? `Tidak dibayar · RM${(slot.kadar || 0) + (slot.sarapan || 0)} kekal dalam baki` : "Sagu hati dianjak"}</div>}
                                  {modLejar && lejar.perSlot[slot.id] && (lejar.perSlot[slot.id].dahulu > 0
                                    ? <div style={{ fontSize: 12, fontWeight: "700", color: C.warningTxt }}>Bayar dahulu RM{lejar.perSlot[slot.id].dahulu} (wang sendiri)</div>
                                    : <div style={{ fontSize: 12, color: C.txtMuted }}>Baki RM{lejar.perSlot[slot.id].bakiSelepas}</div>)}
                                  {slot.hadirAuto && <div style={{ fontSize: 12, color: C.primary }}>Hadir (auto)</div>}
                                  {!modLejar && (slot.anjakanKe || slot.anjakanDari) && <div><span style={{ fontSize: 12, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: C.warningLt, color: C.warningTxt }}>Anjakan</span></div>}
                                </div>
                                <div style={{ fontSize: 12, fontWeight: "700", color: dibayar > 0 ? C.greenTxt : C.txtMuted, minWidth: 36, textAlign: "right" }}>{dibayar > 0 ? `RM${dibayar}` : slot.kadar > 0 ? `(RM${slot.kadar})` : ""}</div>
                                {isExp ? <ChevronDown size={14} color={C.navyTxt} /> : <ChevronRight size={14} color={C.txtMuted} />}
                              </div>
                              <button aria-label="Menu tindakan" onClick={e => { e.stopPropagation(); if (menuSlot === slot.id) { setMenuSlot(null); setPadamKonfirmSlot(null) } else { setMenuSlot(slot.id); setPadamKonfirmSlot(null) } }} style={{ padding: 0, minWidth: 44, minHeight: 44, margin: -10, justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", flexShrink: 0 }}>
                                <MoreVertical size={15} />
                              </button>
                            </div>
                            <div role="group" aria-label="Status kehadiran" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 8 }}>
                              {BUTANG_STATUS.map(([val, label, Ikon, warna]) => {
                                const pilih = slot.status === val
                                return (
                                  <button key={val} aria-pressed={pilih} onClick={() => tetapStatus(mIdx, slot, val)}
                                    style={{ minHeight: 40, borderRadius: 8, border: `1.5px solid ${pilih ? warna : C.border}`, background: pilih ? warna : C.card, color: pilih ? "white" : C.txt, cursor: "pointer", fontSize: 13, fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, fontFamily: "inherit" }}>
                                    <Ikon size={15} aria-hidden="true" /> {label}
                                  </button>
                                )
                              })}
                            </div>
                          </div>

                          {menuSlot === slot.id && (
                            padamKonfirmSlot === slot.id ? (
                              <div style={{ borderTop: `1px solid ${C.border}`, padding: "8px 12px", background: C.dangerLt, display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ flex: 1, fontSize: 12, color: C.danger }}>Padam slot ini?</span>
                                <button onClick={() => { kemas(d => { const real = d.minggu[mIdx].slots.findIndex(x => x.id === slot.id); if (real >= 0) d.minggu[mIdx].slots.splice(real, 1) }); setMenuSlot(null); setPadamKonfirmSlot(null); setExpandSlot(null) }} style={{ minHeight: 44, padding: "4px 12px", borderRadius: 6, border: "none", background: C.danger, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700" }}>Padam</button>
                                <button onClick={() => { setMenuSlot(null); setPadamKonfirmSlot(null) }} style={{ minHeight: 44, padding: "4px 10px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12 }}>Batal</button>
                              </div>
                            ) : (
                              <div style={{ borderTop: `1px solid ${C.border}`, background: C.bg }}>
                                <button onClick={() => setPadamKonfirmSlot(slot.id)} style={{ minHeight: 44, width: "100%", padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontSize: 12, color: C.danger, display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
                                  <Trash2 size={13} /> Padam slot ini
                                </button>
                              </div>
                            )
                          )}

                          {isExp && (
                            <div style={{ padding: "10px", borderTop: `1px solid ${C.border}`, background: C.card, display: "flex", flexDirection: "column", gap: 8 }}>
                              <div style={{ background: C.bg, borderRadius: 7, padding: "7px 10px", fontSize: 12 }}>
                                <span style={{ fontWeight: "600", color: C.txt }}>{formatTarikh(slot.tarikh) || "—"} {slot.hari} · {slot.waktu}</span>
                                {slot.pengisian && <span style={{ color: C.txtMuted, marginLeft: 6 }}>{slot.pengisian.split(" – ")[0]}</span>}
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: bolehSarapan(slot.waktu, slot.jenisProgram) ? "1fr 1fr 1fr" : "1fr 1fr", gap: 8 }}>
                                <div>
                                  <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 3 }}>Status</div>
                                  <Lungsur label="Status" nilai={slot.status} onUbah={val => {
                                    kemasSlot(mIdx, slot.id, "status", val)
                                    kemasSlot(mIdx, slot.id, "hadirAuto", false)
                                    kemasSlot(mIdx, slot.id, "autoTutup", val === "")
                                    if (val === "Hadir" || val === "Ganti") kemasSlot(mIdx, slot.id, "sebenar", true)
                                    if (val !== "Hadir" && val !== "Ganti") kemasSlot(mIdx, slot.id, "sebenar", false)
                                    if (val === "Tangguh") kemasSlot(mIdx, slot.id, "ganti", "Tiada Pengganti")
                                    if (val !== "Tangguh" && slot.ganti === "Tiada Pengganti") kemasSlot(mIdx, slot.id, "ganti", "")
                                  }} pilihan={STATUS_OPTS.map(o => ({ nilai: o, label: o || "— Belum isi —" }))} />
                                </div>
                                <div>
                                  <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 3 }}>Sagu Hati (RM)</div>
                                  <input aria-label="Kadar (RM)" type="number" value={slot.kadar} onChange={e => kemasSlot(mIdx, slot.id, "kadar", Number(e.target.value) || 0)} onFocus={e => e.target.select()} style={inp} />
                                </div>
                                {bolehSarapan(slot.waktu, slot.jenisProgram) && (
                                  <div>
                                    <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 3 }}>Sarapan (RM)</div>
                                    <input aria-label="Sarapan (RM)" type="number" value={slot.sarapan} onChange={e => kemasSlot(mIdx, slot.id, "sarapan", Number(e.target.value) || 0)} onFocus={e => e.target.select()} style={inp} />
                                  </div>
                                )}
                              </div>
                              <div>
                                {slot.status === "Ganti" && (
                                  <>
                                    <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 3 }}>Nama Pengganti</div>
                                    <Lungsur label="Pengganti" tajuk="Pilih pengganti" nilai={slot.ganti} onUbah={v => kemasSlot(mIdx, slot.id, "ganti", v)}
                                      pilihan={[{ nilai: "", label: "— Pilih pengganti —" }, ...(slot.ganti && !cariPenceramah(slot.ganti) ? [{ nilai: slot.ganti, label: slot.ganti }] : []), ...penceramahList.map(p => ({ nilai: p.nama, label: p.nama }))]} />
                                  </>
                                )}
                                {slot.status === "Tangguh" && modLejar && (
                                  <div style={{ fontSize: 12, color: C.amber, marginTop: 2 }}>Tidak dibayar. Wang kekal dalam baki dan dipakai slot seterusnya.</div>
                                )}
                                {slot.status === "Tangguh" && !modLejar && (
                                  <>
                                    <div style={{ fontSize: 12, color: C.amber, marginTop: 2, marginBottom: 6 }}>Saguhati akan dianjakkan ke slot seterusnya</div>
                                    <div style={{ fontSize: 12, color: C.amber, marginBottom: 3 }}>Anjakan ke slot (auto-kira atau isi manual)</div>
                                    <input value={slot.anjakanKe || ""} onChange={e => kemasSlot(mIdx, slot.id, "anjakanKe", e.target.value)} placeholder="cth: 8 Jun Isnin Maghrib" style={{ ...inp, borderColor: slot.anjakanKe ? C.amber : undefined }} />
                                  </>
                                )}
                                {slot.status !== "Ganti" && slot.status !== "Tangguh" && (
                                  <>
                                    <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 3 }}>Nota</div>
                                    <input value={slot.ganti} onChange={e => kemasSlot(mIdx, slot.id, "ganti", e.target.value)} placeholder="Catatan tambahan..." style={inp} />
                                  </>
                                )}
                              </div>
                              <div style={{ display: "flex", gap: 16 }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer" }}>
                                  <input type="checkbox" checked={slot.sebenar} onChange={e => kemasSlot(mIdx, slot.id, "sebenar", e.target.checked)} style={{ accentColor: C.green, width: 20, height: 20 }} />
                                  <span style={{ color: slot.sebenar ? C.greenTxt : C.txt, fontWeight: slot.sebenar ? "700" : "400" }}>Sagu hati diberikan</span>
                                </label>
                              </div>
                              {slot.sebenar && !modLejar && (
                                <div style={{ marginTop: 8 }}>
                                  <div style={{ fontSize: 12, color: C.amber, marginBottom: 3 }}>Anjakan dari slot tangguh (jika ada)</div>
                                  <input value={slot.anjakanDari || ""} onChange={e => kemasSlot(mIdx, slot.id, "anjakanDari", e.target.value)} placeholder="cth: 1 Jun Isnin Maghrib" style={{ ...inp, borderColor: slot.anjakanDari ? C.amber : undefined }} />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 8px", background: C.primaryLt, borderRadius: 7, marginBottom: 4 }}>
                      <span style={{ fontSize: 12, color: C.navyTxt }}>Dibayar minggu ini:</span>
                      <span style={{ fontSize: 12, fontWeight: "700", color: C.green }}>RM {dibayarMinggu}</span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {/* Kuliah Muslimat — saguhati diuruskan HELWA (maklumat sahaja kepada Bendahari) */}
          {(() => {
            const h = ringkasHelwa(data)
            const papar = tapis === "belum" ? h.senarai.filter(x => !x.slot.status) : tapis === "auto" ? h.senarai.filter(x => x.slot.hadirAuto) : h.senarai
            if (!h.senarai.length || !papar.length) return null
            return (
              <div style={{ background: C.purpleLt, border: `1.5px solid ${C.purple}`, borderRadius: 10, padding: "10px 10px 6px", marginBottom: 12 }}>
                <div style={{ fontWeight: "700", color: C.purple, fontSize: 13 }}>Kuliah Muslimat · {h.dilapor}/{h.senarai.length} dilaporkan</div>
                <div style={{ fontSize: 12, color: C.purple, marginBottom: 8 }}>Saguhati diuruskan HELWA (RM{KADAR_HELWA} jika kuliah berlangsung). Maklumat sahaja — tidak dikira dalam laporan kewangan biro.</div>
                {papar.map(({ mIdx, slot }) => (
                  <div key={slot.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px 10px", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ minWidth: 38 }}>
                        <div style={{ fontSize: 12, fontWeight: "700", color: C.navyTxt }}>{formatTarikh(slot.tarikh) || "—"}</div>
                        <div style={{ fontSize: 12, color: C.txtMuted }}>{slot.hari}</div>
                      </div>
                      <div style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: "600", color: C.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{slot.waktu} · {slot.penceramah || "—"}</div>
                      {slot.hadirAuto && <span style={{ fontSize: 12, color: C.primary, whiteSpace: "nowrap" }}>auto</span>}
                      <div style={{ fontSize: 12, fontWeight: "700", color: helwaBerlangsung(slot) ? C.purple : C.txtMuted }}>{helwaBerlangsung(slot) ? `RM${KADAR_HELWA}` : `(RM${KADAR_HELWA})`}</div>
                    </div>
                    <button onClick={async () => { if (await sahkan({ tajuk: "Bukan kuliah muslimat?", mesej: `${formatTarikh(slot.tarikh)} ${slot.waktu} · ${slot.penceramah || "—"} akan dikeluarkan daripada bahagian HELWA dan dikira sebagai slot biasa tanpa saguhati (RM0).`, labelYa: "Ya, bukan HELWA" })) kemas(d => { const s = d.minggu[mIdx].slots.find(x => x.id === slot.id); if (s) { s.muslimat = false; s.kadar = 0; s.sarapan = 0 } }) }}
                      style={{ minHeight: 40, marginTop: 6, padding: "0 4px", background: "none", border: "none", color: C.purple, cursor: "pointer", fontSize: 12, fontWeight: "600", textDecoration: "underline", fontFamily: "inherit" }}>Bukan kuliah muslimat (tiada saguhati)</button>
                    <div role="group" aria-label="Status kehadiran" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 8 }}>
                      {BUTANG_STATUS.map(([val, label, Ikon, warna]) => {
                        const pilih = slot.status === val
                        return (
                          <button key={val} aria-pressed={pilih} onClick={() => tetapStatus(mIdx, slot, val)}
                            style={{ minHeight: 40, borderRadius: 8, border: `1.5px solid ${pilih ? warna : C.border}`, background: pilih ? warna : C.card, color: pilih ? "white" : C.txt, cursor: "pointer", fontSize: 13, fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, fontFamily: "inherit" }}>
                            <Ikon size={15} aria-hidden="true" /> {label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 2px 8px" }}>
                  <span style={{ fontSize: 12, color: C.purple, fontWeight: "600" }}>Diuruskan HELWA ({h.hadir} kuliah)</span>
                  <span style={{ fontSize: 14, fontWeight: "800", color: C.purple }}>RM {h.total}</span>
                </div>
              </div>
            )
          })()}

          {bendahariLink && (
            <div style={{ background: C.greenLt, border: "1.5px solid ${C.greenBorder}", borderRadius: 10, padding: "9px 12px", marginBottom: 12, marginTop: 4, display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: C.green, fontWeight: "700", marginBottom: 2 }}>Link Laporan Bendahari</div>
                <div style={{ fontSize: 12, color: C.green, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{bendahariLink}</div>
              </div>
              <button
                onClick={() => setPratontonBendahari(true)}
                style={{ minHeight: 44, padding: "6px 12px", borderRadius: 8, border: `1.5px solid ${C.navyTxt}`, background: "white", color: C.navyTxt, cursor: "pointer", fontSize: 12, fontWeight: "700", flexShrink: 0, whiteSpace: "nowrap" }}
              >
                Pratonton
              </button>
              <button
                onClick={() => { navigator.clipboard.writeText(bendahariLink); setSalinLink(true); setTimeout(() => setSalinLink(false), 2500) }}
                style={{ minHeight: 44, padding: "6px 12px", borderRadius: 8, border: `1.5px solid ${C.wa}`, background: salinLink ? C.wa : "white", color: salinLink ? "white" : C.green, cursor: "pointer", fontSize: 12, fontWeight: "700", flexShrink: 0, whiteSpace: "nowrap" }}
              >
                {salinLink ? "✓ Disalin!" : "Salin Link"}
              </button>
            </div>
          )}
          <div style={{ height: 16 }} aria-hidden="true" />
        </>
  )
}
