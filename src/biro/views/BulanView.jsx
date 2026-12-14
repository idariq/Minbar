import { useTheme } from "../../context/ThemeContext.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import IkonBtn from "../../components/ui/IkonBtn.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { useState } from "react"
import { ArrowLeft, Users, Calendar, ChevronDown, ChevronRight, Download, FileText, MoreVertical, Plus, RotateCcw, Settings, Trash2, Upload, Wallet, X } from "lucide-react"
import BannerSimpan from "../../components/BannerSimpan.jsx"
import { DEFAULT_PROGRAM, DOW_HARI, PENCERAMAH_SEDIA_ADA, PENGISIAN_JENIS, PROGRAM_MASA_DEFAULT, PROGRAM_OPTS, STATUS_OPTS, WAKTU_CUTOFF_HOUR, WAKTU_MASA_DEFAULT, WAKTU_OPTS } from "../konstanta.js"
import LaporanBendahari from "../../pages/LaporanBendahari.jsx"
import { agihKosong, slotKosong } from "../kosong.js"
import { formatTarikh, tarikhKeISO } from "../tarikh.js"
import { kitabTeks } from "../program.js"

// Paparan halaman PDF dengan butang zoom (halaman A2 lebar — di telefon perlu dibesarkan untuk baca)
function PaparanHalamanPdf({ pages }) {
  const [zum, setZum] = useState(1)
  const btn = { width: 40, height: 40, borderRadius: 20, border: "none", background: "rgba(10,24,48,0.85)", color: "white", fontSize: 22, fontWeight: 700, cursor: "pointer", lineHeight: 1 }
  return (
    <div style={{ flex: 1, position: "relative", minHeight: 0, display: "flex" }}>
      <div style={{ flex: 1, overflow: "auto", background: "#94a3b8", padding: 8, WebkitOverflowScrolling: "touch" }}>
        <div style={{ width: `${zum * 100}%`, display: "flex", flexDirection: "column", gap: 10 }}>
          {pages.map((src, i) => (
            <img key={i} src={src} alt={`Halaman ${i + 1}`}
              style={{ width: "100%", height: "auto", display: "block", boxShadow: "0 2px 12px rgba(0,0,0,0.3)", background: "#fff" }} />
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", right: 12, bottom: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        <button aria-label="Zum masuk" onClick={() => setZum(z => Math.min(4, +(z + 0.5).toFixed(1)))} style={btn}>+</button>
        <button aria-label="Zum keluar" onClick={() => setZum(z => Math.max(1, +(z - 0.5).toFixed(1)))} style={btn}>−</button>
      </div>
    </div>
  )
}

export default function BulanView(p) {
  const { C } = useTheme()
  const { kembaliDariBulan, adaUbah, addPgKitab, addPgList, baki, bakiLaluTotal, bendahariLink, buangMasaProgram, bulanAktif, cariPenceramah, cetakLoading, data, editPenceramah, editPgKitab, editPgList, expandSlot, gambarUploadLoading, getMasaSlot, getPengisian, handleGambarUpload, inp, janaJadualCetak, janaJadualWA, janaKadPenceramah, janaLaporanPDF, janaPosterId, kemas, kemasKiniPenceramah, kemasMasaProgram, kemasMasaWaktu, kemasSlot, laporanLoading, masaProgram, masaWaktu, menuSlot, mingguBuka, modalPenceramah, modalTetapanMasa, muatPenceramahSediaAda, muatSemulaBulanAktif, notis, padamKonfirmSlot, padamPenceramah, penceramahBaru, penceramahList, praLaporanState, praState, pratontonBendahari, pratontonPoster, programBaruNama, removePgKitab, removePgList, sahkan, salinLink, sel, semPenceramah, senaraiKitab, senaraiPengisian, setEditPenceramah, setExpandSlot, setMasaProgram, setMasaWaktu, setMenuSlot, setMingguBuka, setModalPenceramah, setModalTetapanMasa, setPadamKonfirmSlot, setPenceramahBaru, setPraLaporanState, setPraState, setPratontonBendahari, setPratontonPoster, setProgramBaruNama, setSalinLink, setShowFabMenu, setShowSenaraiKad, setStatusSimpan, setTab, showFabMenu, showSenaraiKad, simpanLoading, simpanSekarang, slotPermulaan, statusSimpan, statusWarna, tab, tambahMasaProgram, tambahPenceramah, timpaDenganVersiSaya, togolPenceramah, totalAgihan, totalDibayar, totalGanjak, waLoading, waktuText, waktuWarna } = p
  return (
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
          <button onClick={() => setPratontonBendahari(false)} style={{ minHeight: 44, background: "rgba(255,255,255,0.15)", border: "none", borderRadius: 7, color: "white", cursor: "pointer", padding: "5px 10px", fontSize: 12, fontWeight: "600", display: "flex", alignItems: "center", gap: 5 }}>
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
    <BarTajuk tajuk={bulanAktif?.label} sub="Biro Pendidikan dan Dakwah"
      onKembali={kembaliDariBulan}
      kanan={<>
        <div style={{ fontSize: 11, fontWeight: "600", paddingRight: 4, color: statusSimpan ? C.danger : simpanLoading ? C.gold : adaUbah ? C.gold : C.green }}>
          {statusSimpan ? "⚠ Gagal simpan" : simpanLoading ? "Menyimpan..." : adaUbah ? "● Belum simpan" : "✓ Tersimpan"}
        </div>
        <IkonBtn label="Tetapan masa waktu" onClick={() => setModalTetapanMasa(true)} style={{ color: "white" }}><Settings size={20} aria-hidden="true" /></IkonBtn>
      </>} />

    <BannerSimpan status={statusSimpan} onCubaLagi={() => { setStatusSimpan(null); simpanSekarang() }} onMuatSemula={muatSemulaBulanAktif} onTimpa={timpaDenganVersiSaya} />

    {/* Tab selector */}
    <div style={{ display: "flex", background: C.card, borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
      {[{ key: "jadual", icon: <Calendar size={14} />, label: "Jadual" }, { key: "kewangan", icon: <Wallet size={14} />, label: "Laporan" }].map(({ key, icon, label }) => (
        <button key={key} onClick={() => setTab(key)} style={{ minHeight: 44, flex: 1, padding: "11px 0", border: "none", background: "none", cursor: "pointer", fontSize: 13, fontWeight: "700", color: tab === key ? C.navyTxt : C.txtMuted, borderBottom: tab === key ? `3px solid ${C.navyTxt}` : "3px solid transparent", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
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
                            <div style={{ fontSize: 11, color: C.txtMuted }}>{slot.hari}</div>
                          </div>
                          <span style={{ fontSize: 11, fontWeight: "600", padding: "1px 5px", borderRadius: 4, background: waktuWarna[slot.waktu] || C.bg, color: waktuText[slot.waktu] || C.txtMuted, whiteSpace: "nowrap" }}>{slot.waktu}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                              <div style={{ fontSize: 11, fontWeight: "600", color: slot.ditangguhJadual ? C.danger : C.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{slot.penceramah || <span style={{ color: C.txtMuted }}>Penceramah...</span>}</div>
                              {isLepas && <span style={{ fontSize: 11, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: C.greenLt, color: C.green, whiteSpace: "nowrap", flexShrink: 0 }}>✓ Lepas</span>}
                              {slot.ditangguhJadual && <span style={{ fontSize: 11, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: C.dangerLt, color: C.danger, whiteSpace: "nowrap", flexShrink: 0 }}>Tangguh</span>}
                              {slot.kewanganSahaja && <span style={{ fontSize: 11, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: C.warningLt, color: C.warning, whiteSpace: "nowrap", flexShrink: 0 }}>Kew.</span>}
                            </div>
                            <div style={{ fontSize: 11, color: C.txtMuted, wordBreak: "break-word" }}>{getPengisian(slot) || "—"}</div>
                          </div>
                          {isExp ? <ChevronDown size={14} color={C.navyTxt} /> : <ChevronRight size={14} color={C.txtMuted} />}
                        </div>
                        <button aria-label="Menu tindakan" onClick={e => { e.stopPropagation(); if (menuSlot === slot.id) { setMenuSlot(null); setPadamKonfirmSlot(null) } else { setMenuSlot(slot.id); setPadamKonfirmSlot(null) } }} style={{ padding: 0, minWidth: 44, minHeight: 44, margin: -10, justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", flexShrink: 0 }}>
                          <MoreVertical size={15} />
                        </button>
                      </div>

                      {menuSlot === slot.id && (
                        padamKonfirmSlot === slot.id ? (
                          <div style={{ borderTop: `1px solid ${C.border}`, padding: "8px 12px", background: C.dangerLt, display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ flex: 1, fontSize: 12, color: C.danger }}>Padam slot ini?</span>
                            <button onClick={() => { kemas(d => { d.minggu[mIdx].slots.splice(sIdx, 1) }); setMenuSlot(null); setPadamKonfirmSlot(null); setExpandSlot(null) }} style={{ minHeight: 44, padding: "4px 12px", borderRadius: 6, border: "none", background: C.danger, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700" }}>Padam</button>
                            <button onClick={() => { setMenuSlot(null); setPadamKonfirmSlot(null) }} style={{ minHeight: 44, padding: "4px 10px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12 }}>Batal</button>
                          </div>
                        ) : (
                          <div style={{ borderTop: `1px solid ${C.border}`, background: C.bg }}>
                            <button onClick={() => { const baru = slotKosong(); kemas(d => { d.minggu[mIdx].slots.splice(sIdx + 1, 0, baru) }); setExpandSlot(baru.id); setMenuSlot(null) }} style={{ minHeight: 44, width: "100%", padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontSize: 12, color: C.navyTxt, display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
                              <Plus size={13} /> Tambah slot di bawah
                            </button>
                            <div style={{ height: 1, background: C.border, margin: "0 12px" }} />
                            <button onClick={() => setPadamKonfirmSlot(slot.id)} style={{ minHeight: 44, width: "100%", padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontSize: 12, color: C.danger, display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
                              <Trash2 size={13} /> Padam slot ini
                            </button>
                          </div>
                        )
                      )}

                      {isExp && (
                        <div style={{ padding: "10px", borderTop: `1px solid ${C.border}`, background: C.card, display: "flex", flexDirection: "column", gap: 8 }}>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                            <div>
                              <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Tarikh</div>
                              <input aria-label="Tarikh kuliah" type="date" value={tarikhKeISO(slot.tarikh, bulanAktif?.bulan)} onChange={e => { const v = e.target.value; kemas(d => { const s = d.minggu[mIdx].slots.find(s => s.id === slot.id); if (s) { s.tarikh = v; if (v) s.hari = DOW_HARI[new Date(v + "T00:00:00").getDay()] } }) }} style={inp} />
                            </div>
                            <div>
                              <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Waktu</div>
                              <select value={slot.waktu} onChange={e => { kemasSlot(mIdx, slot.id, "waktu", e.target.value); kemasSlot(mIdx, slot.id, "jenisProgram", "") }} style={sel}>
                                {WAKTU_OPTS.map(w => <option key={w}>{w}</option>)}
                              </select>
                            </div>
                            <div>
                              <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Jenis Program</div>
                              <select value={slot.jenisProgram || ""} onChange={e => kemasSlot(mIdx, slot.id, "jenisProgram", e.target.value)} style={sel}>
                                <option value="">— {DEFAULT_PROGRAM[slot.waktu] || "Pilih Program"} —</option>
                                {PROGRAM_OPTS.map(p => <option key={p} value={p}>{p}</option>)}
                              </select>
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Masa (pilihan — kosongkan untuk guna tetapan lalai {slot.waktu})</div>
                            <input value={slot.masaKustom || ""} onChange={e => kemasSlot(mIdx, slot.id, "masaKustom", e.target.value)} placeholder={getMasaSlot({ ...slot, masaKustom: "" })} style={inp} />
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Penceramah</div>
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
                                  <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Pengisian / Kitab</div>
                                  <div style={{ padding: "6px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, background: C.bg, color: C.txt }}>
                                    {[pgl[0].pengisian, kitabTeks(pgl[0])].filter(Boolean).join(" – ") || "—"}
                                  </div>
                                </div>
                              )
                            }
                            if (pgl.length > 1 && !slot.programRasmi) {
                              return (
                                <div>
                                  <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Pengisian / Kitab</div>
                                  <select value={slot.pengisian} onChange={e => kemasSlot(mIdx, slot.id, "pengisian", e.target.value)} style={sel}>
                                    <option value="">— Pilih pengisian —</option>
                                    {pgl.map((x, i) => { const v = [x.pengisian, kitabTeks(x)].filter(Boolean).join(" – "); return <option key={i} value={v}>{v}</option> })}
                                  </select>
                                </div>
                              )
                            }
                            return (
                              <div>
                                <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Tajuk Pengisian / Kitab</div>
                                <input value={slot.pengisian} onChange={e => kemasSlot(mIdx, slot.id, "pengisian", e.target.value)} placeholder="cth: Sirah Nabawiyah" style={inp} />
                              </div>
                            )
                          })()}
                          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: C.txtMuted, cursor: "pointer", userSelect: "none" }}>
                            <input type="checkbox" checked={!!slot.muslimat} onChange={e => kemasSlot(mIdx, slot.id, "muslimat", e.target.checked)} style={{ width: 20, height: 20 }} />
                            Tiada Saguhati
                          </label>
                          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: C.txtMuted, cursor: "pointer", userSelect: "none" }}>
                            <input type="checkbox" checked={!!slot.solatTasbih} onChange={e => kemasSlot(mIdx, slot.id, "solatTasbih", e.target.checked)} style={{ width: 20, height: 20 }} />
                            Ada Solat Tasbih Sebelum Kuliah
                          </label>

                          <div style={{ borderTop: `1px dashed ${C.border}`, paddingTop: 8 }}>
                            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: slot.ditangguhJadual ? C.danger : C.txtMuted, cursor: "pointer", userSelect: "none", fontWeight: slot.ditangguhJadual ? "600" : "normal" }}>
                              <input type="checkbox" checked={!!slot.ditangguhJadual} onChange={e => kemasSlot(mIdx, slot.id, "ditangguhJadual", e.target.checked)} style={{ width: 20, height: 20, accentColor: "#b91c1c" }} />
                              Ditangguhkan
                            </label>
                            {slot.ditangguhJadual && (
                              <div style={{ marginTop: 6 }}>
                                <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Nota (jika perlu)</div>
                                <input value={slot.ganti || ""} onChange={e => kemasSlot(mIdx, slot.id, "ganti", e.target.value)} placeholder="Sebab atau catatan penangguhan..." style={{ ...inp, borderColor: "#fca5a5" }} />
                              </div>
                            )}
                          </div>

                          <div style={{ borderTop: `1px dashed ${C.border}`, paddingTop: 8 }}>
                            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: slot.kewanganSahaja ? "#854d0e" : C.txtMuted, cursor: "pointer", userSelect: "none", fontWeight: slot.kewanganSahaja ? "600" : "normal" }}>
                              <input type="checkbox" checked={!!slot.kewanganSahaja} onChange={e => kemasSlot(mIdx, slot.id, "kewanganSahaja", e.target.checked)} style={{ width: 20, height: 20, accentColor: "#854d0e" }} />
                              Laporan Kewangan Sahaja
                            </label>
                            {slot.kewanganSahaja && <div style={{ marginTop: 4, fontSize: 11, color: "#854d0e", paddingLeft: 8 }}>Slot ini tidak akan muncul dalam Jadual PDF</div>}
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
                <div style={{ fontSize: 11, color: C.green, fontWeight: "700", marginBottom: 2 }}>Link Laporan Bendahari</div>
                <div style={{ fontSize: 11, color: C.green, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{bendahariLink}</div>
              </div>
              <button
                onClick={() => setPratontonBendahari(true)}
                style={{ minHeight: 44, padding: "6px 12px", borderRadius: 8, border: `1.5px solid ${C.navyTxt}`, background: "white", color: C.navyTxt, cursor: "pointer", fontSize: 11, fontWeight: "700", flexShrink: 0, whiteSpace: "nowrap" }}
              >
                Pratonton
              </button>
              <button
                onClick={() => { navigator.clipboard.writeText(bendahariLink); setSalinLink(true); setTimeout(() => setSalinLink(false), 2500) }}
                style={{ minHeight: 44, padding: "6px 12px", borderRadius: 8, border: `1.5px solid ${C.wa}`, background: salinLink ? C.wa : "white", color: salinLink ? "white" : C.green, cursor: "pointer", fontSize: 11, fontWeight: "700", flexShrink: 0, whiteSpace: "nowrap" }}
              >
                {salinLink ? "✓ Disalin!" : "Salin Link"}
              </button>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 7, marginBottom: 12 }}>
            {[["Baki Lalu", `RM ${bakiLaluTotal}`, C.purple], ["Diagihkan", `RM ${totalAgihan}`, C.navyTxt], ["Tersedia", `RM ${bakiLaluTotal + totalAgihan}`, C.green], ["Dibayar", `RM ${totalDibayar}`, C.green], ["Anjakan", `RM ${totalGanjak}`, C.warning], ["Baki Akhir", `RM ${baki}`, baki >= 0 ? C.green : C.danger]].map(([l, v, c]) => (
              <div key={l} style={{ background: C.card, border: `1.5px solid ${c}20`, borderRadius: 9, padding: "7px 9px" }}>
                <div style={{ fontSize: 11, color: C.txtMuted, fontWeight: "600", marginBottom: 1 }}>{l}</div>
                <div style={{ fontSize: 13, fontWeight: "700", color: c }}>{v}</div>
              </div>
            ))}
          </div>

          <div style={{ background: C.purpleLt, border: `1.5px solid ${C.purple}`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
            <div style={{ fontWeight: "700", color: C.purple, fontSize: 12, marginBottom: 10 }}>Baki Anjakan Bulan Lalu</div>
            {/* Baris Subuh */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
              <input type="checkbox" id="bakiSubuhChk" checked={(data.bakiLalu.subuhSet || 0) > 0} onChange={e => kemas(d => { d.bakiLalu.subuhSet = e.target.checked ? (d.bakiLalu.subuhSet > 0 ? d.bakiLalu.subuhSet : 1) : 0 })} style={{ width: 20, height: 20, cursor: "pointer", accentColor: C.purple, flexShrink: 0 }} />
              <label htmlFor="bakiSubuhChk" style={{ fontSize: 11, color: C.purple, fontWeight: "600", minWidth: 80, cursor: "pointer" }}>Subuh</label>
              <input aria-label="Bilangan slot Subuh dibawa dari bulan lalu" type="number" min={0} value={data.bakiLalu.subuhSet || 0} onChange={e => kemas(d => { d.bakiLalu.subuhSet = Math.max(0, Number(e.target.value) || 0) })} onFocus={e => e.target.select()} style={{ ...inp, width: 52, textAlign: "center" }} />
              <span style={{ fontSize: 11, color: C.purple }}>slot</span>
              <span style={{ fontSize: 11, color: "#94a3b8", flex: 1 }}>× RM150</span>
              <span style={{ fontSize: 12, fontWeight: "800", color: C.purple }}>RM {(data.bakiLalu.subuhSet || 0) * 150}</span>
            </div>
            {/* Baris Selain Subuh */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <input type="checkbox" id="bakiSelainChk" checked={(data.bakiLalu.selainSubuhSet || 0) > 0} onChange={e => kemas(d => { d.bakiLalu.selainSubuhSet = e.target.checked ? (d.bakiLalu.selainSubuhSet > 0 ? d.bakiLalu.selainSubuhSet : 1) : 0 })} style={{ width: 20, height: 20, cursor: "pointer", accentColor: C.purple, flexShrink: 0 }} />
              <label htmlFor="bakiSelainChk" style={{ fontSize: 11, color: C.purple, fontWeight: "600", minWidth: 80, cursor: "pointer" }}>Selain Subuh</label>
              <input aria-label="Bilangan slot selain Subuh dibawa dari bulan lalu" type="number" min={0} value={data.bakiLalu.selainSubuhSet || 0} onChange={e => kemas(d => { d.bakiLalu.selainSubuhSet = Math.max(0, Number(e.target.value) || 0) })} onFocus={e => e.target.select()} style={{ ...inp, width: 52, textAlign: "center" }} />
              <span style={{ fontSize: 11, color: C.purple }}>slot</span>
              <span style={{ fontSize: 11, color: "#94a3b8", flex: 1 }}>× RM100</span>
              <span style={{ fontSize: 12, fontWeight: "800", color: C.purple }}>RM {(data.bakiLalu.selainSubuhSet || 0) * 100}</span>
            </div>
            {/* Jumlah auto */}
            <div style={{ borderTop: `1px solid ${C.purple}40`, paddingTop: 8, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, color: C.purple, fontWeight: "600" }}>Jumlah Baki:</span>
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
                  <div style={{ fontSize: 11, color: C.navyTxt, marginBottom: 3, fontStyle: "italic" }}>Bermula: {spLabel}</div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input aria-label="Jumlah agihan (RM)" type="number" value={a.jumlah} onChange={e => kemas(d => { d.agihan[aIdx].jumlah = Number(e.target.value) || 0 })} onFocus={e => e.target.select()} placeholder="RM" style={{ ...inp, flex: 1, fontSize: 12 }} />
                    <button aria-label="Buang agihan" onClick={() => kemas(d => { d.agihan.splice(aIdx, 1) })} style={{ minWidth: 44, minHeight: 44, margin: -6, padding: "6px 8px", borderRadius: 7, border: "none", background: "none", cursor: "pointer", color: C.danger, flexShrink: 0 }}><Trash2 size={14} /></button>
                  </div>
                </div>
              )
            })}
            <button onClick={() => kemas(d => { d.agihan.push(agihKosong()) })} style={{ minHeight: 44, width: "100%", padding: "7px", borderRadius: 8, border: `1px dashed ${C.navyTxt}50`, background: "transparent", cursor: "pointer", fontSize: 12, color: C.navyTxt, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}><Plus size={13} /> Tambah Agihan</button>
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
                                <div style={{ fontSize: 11, color: C.txtMuted }}>{slot.hari}</div>
                              </div>
                              {slot.kewanganSahaja && <span style={{ fontSize: 11, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: "#fef9c3", color: "#854d0e", whiteSpace: "nowrap", flexShrink: 0 }}>Kew.</span>}
                              <span style={{ fontSize: 11, fontWeight: "600", padding: "1px 5px", borderRadius: 4, background: waktuWarna[slot.waktu] || C.bg, color: waktuText[slot.waktu] || C.txtMuted, whiteSpace: "nowrap" }}>{slot.waktu}</span>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 11, fontWeight: "600", color: C.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{slot.penceramah || <span style={{ color: C.txtMuted }}>Penceramah...</span>}</div>
                              </div>
                              {slot.status && <span style={{ fontSize: 11, fontWeight: "600", color: statusWarna[slot.status] || C.txtMuted, whiteSpace: "nowrap" }}>{slot.status}</span>}
                              {(slot.anjakanKe || slot.anjakanDari) && <span style={{ fontSize: 11, fontWeight: "700", padding: "1px 5px", borderRadius: 4, background: "#fef3c7", color: "#92400e", whiteSpace: "nowrap", flexShrink: 0 }}>Anjakan</span>}
                              <div style={{ fontSize: 11, fontWeight: "700", color: dibayar > 0 ? C.green : C.txtMuted, minWidth: 36, textAlign: "right" }}>{dibayar > 0 ? `RM${dibayar}` : slot.kadar > 0 ? "—" : ""}</div>
                              {isExp ? <ChevronDown size={14} color={C.navyTxt} /> : <ChevronRight size={14} color={C.txtMuted} />}
                            </div>
                            <button aria-label="Menu tindakan" onClick={e => { e.stopPropagation(); if (menuSlot === slot.id) { setMenuSlot(null); setPadamKonfirmSlot(null) } else { setMenuSlot(slot.id); setPadamKonfirmSlot(null) } }} style={{ padding: 0, minWidth: 44, minHeight: 44, margin: -10, justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", flexShrink: 0 }}>
                              <MoreVertical size={15} />
                            </button>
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
                              <div style={{ background: C.bg, borderRadius: 7, padding: "7px 10px", fontSize: 11 }}>
                                <span style={{ fontWeight: "600", color: C.txt }}>{formatTarikh(slot.tarikh) || "—"} {slot.hari} · {slot.waktu}</span>
                                {slot.pengisian && <span style={{ color: C.txtMuted, marginLeft: 6 }}>{slot.pengisian.split(" – ")[0]}</span>}
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: slot.waktu === "Subuh" ? "1fr 1fr 1fr" : "1fr 1fr", gap: 8 }}>
                                <div>
                                  <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Status</div>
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
                                  <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Sagu Hati (RM)</div>
                                  <input aria-label="Kadar (RM)" type="number" value={slot.kadar} onChange={e => kemasSlot(mIdx, slot.id, "kadar", Number(e.target.value) || 0)} onFocus={e => e.target.select()} style={inp} />
                                </div>
                                {slot.waktu === "Subuh" && (
                                  <div>
                                    <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Sarapan (RM)</div>
                                    <input aria-label="Sarapan (RM)" type="number" value={slot.sarapan} onChange={e => kemasSlot(mIdx, slot.id, "sarapan", Number(e.target.value) || 0)} onFocus={e => e.target.select()} style={inp} />
                                  </div>
                                )}
                              </div>
                              <div>
                                {slot.status === "Ganti" && (
                                  <>
                                    <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Nama Pengganti</div>
                                    <select value={slot.ganti} onChange={e => kemasSlot(mIdx, slot.id, "ganti", e.target.value)} style={sel}>
                                      <option value="">— Pilih pengganti —</option>
                                      {slot.ganti && !cariPenceramah(slot.ganti) && <option value={slot.ganti}>{slot.ganti}</option>}
                                      {penceramahList.map(p => <option key={p.id} value={p.nama}>{p.nama}</option>)}
                                    </select>
                                  </>
                                )}
                                {slot.status === "Tangguh" && (
                                  <>
                                    <div style={{ fontSize: 11, color: "#d97706", marginTop: 2, marginBottom: 6 }}>Saguhati akan dianjakkan ke slot seterusnya</div>
                                    <div style={{ fontSize: 11, color: "#d97706", marginBottom: 3 }}>Anjakan ke slot (auto-kira atau isi manual)</div>
                                    <input value={slot.anjakanKe || ""} onChange={e => kemasSlot(mIdx, slot.id, "anjakanKe", e.target.value)} placeholder="cth: 8 Jun Isnin Maghrib" style={{ ...inp, borderColor: slot.anjakanKe ? "#d97706" : undefined }} />
                                  </>
                                )}
                                {slot.status !== "Ganti" && slot.status !== "Tangguh" && (
                                  <>
                                    <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Nota</div>
                                    <input value={slot.ganti} onChange={e => kemasSlot(mIdx, slot.id, "ganti", e.target.value)} placeholder="Catatan tambahan..." style={inp} />
                                  </>
                                )}
                              </div>
                              <div style={{ display: "flex", gap: 16 }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer" }}>
                                  <input type="checkbox" checked={slot.sebenar} onChange={e => kemasSlot(mIdx, slot.id, "sebenar", e.target.checked)} style={{ accentColor: C.green, width: 20, height: 20 }} />
                                  <span style={{ color: slot.sebenar ? "#16a34a" : C.txt, fontWeight: slot.sebenar ? "700" : "400" }}>Sagu hati diberikan</span>
                                </label>
                              </div>
                              {slot.sebenar && (
                                <div style={{ marginTop: 8 }}>
                                  <div style={{ fontSize: 11, color: "#d97706", marginBottom: 3 }}>Anjakan dari slot tangguh (jika ada)</div>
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
          <button aria-label="Tutup pratonton" onClick={() => { URL.revokeObjectURL(praLaporanState.url); setPraLaporanState(null) }} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", display: "flex" }}>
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
          <button aria-label="Tutup pratonton" onClick={() => { URL.revokeObjectURL(praState.url); setPraState(null) }} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", display: "flex" }}>
            <X size={20} color="white" />
          </button>
        </div>
        <PaparanHalamanPdf pages={praState.pages || []} />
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
        style={{ position: "fixed", bottom: 24, right: 16, minHeight: 48, display: "flex", alignItems: "center", gap: 8, padding: "12px 18px", borderRadius: 28, border: "none", background: laporanLoading ? C.txtMuted : C.navy, color: "white", cursor: laporanLoading ? "not-allowed" : "pointer", fontSize: 13, fontWeight: "700", boxShadow: "0 4px 18px rgba(0,0,0,0.28)", whiteSpace: "nowrap", zIndex: 9000 }}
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
              if (!unikPenceramah.length) return <KeadaanKosong ikon={Users} mesej="Tiada penceramah dalam bulan ini" petunjuk="Isi penceramah pada slot kuliah dahulu." style={{ border: "none", padding: "24px 0" }} />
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
                <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>{w}</div>
                <input value={masaWaktu[w] ?? ""} onChange={e => kemasMasaWaktu(w, e.target.value)} placeholder={WAKTU_MASA_DEFAULT[w]} style={inp} />
              </div>
            ))}
            <button onClick={() => { setMasaWaktu({ ...WAKTU_MASA_DEFAULT }); try { localStorage.removeItem("alc_biro_masa_waktu") } catch { /* abaikan */ } }} style={{ minHeight: 44, width: "100%", padding: "9px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", color: C.txtMuted, cursor: "pointer", fontSize: 12, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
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
                  <div style={{ fontSize: 11, color: C.txtMuted }}>{nama}</div>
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
              <button onClick={tambahMasaProgram} style={{ minHeight: 44, padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>+ Tambah</button>
            </div>
            <button onClick={() => { setMasaProgram({ ...PROGRAM_MASA_DEFAULT }); try { localStorage.removeItem("alc_biro_masa_program") } catch { /* abaikan */ } }} style={{ minHeight: 44, width: "100%", padding: "9px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", color: C.txtMuted, cursor: "pointer", fontSize: 12, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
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
            <button onClick={muatPenceramahSediaAda} style={{ minHeight: 44, width: "100%", padding: "10px", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, marginBottom: 10 }}>
              Muat Senarai Penceramah Sedia Ada ({PENCERAMAH_SEDIA_ADA.length} orang)
            </button>
          )}
          <div style={{ display: "flex", gap: 8, marginBottom: semPenceramah.length > 0 ? 6 : 14 }}>
            <input value={penceramahBaru} onChange={e => setPenceramahBaru(e.target.value)} placeholder="Nama penceramah baru..." onKeyDown={e => e.key === "Enter" && tambahPenceramah()} style={{ ...inp, flex: 1 }} />
            <button onClick={tambahPenceramah} style={{ minHeight: 44, padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>+ Tambah</button>
          </div>
          {semPenceramah.length === 0 && (
            <button onClick={muatPenceramahSediaAda} style={{ minHeight: 44, width: "100%", padding: "10px", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, marginBottom: 10 }}>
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
                      {!isEdit && p.pengisian_list?.filter(x => x.pengisian || kitabTeks(x)).map((x, i) => <div key={i} style={{ fontSize: 11, color: C.txtMuted, marginTop: i === 0 ? 2 : 1 }}>{[x.pengisian, kitabTeks(x)].filter(Boolean).join(" – ")}</div>)}
                    </div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); togolPenceramah(p.id, p.aktif) }} style={{ minHeight: 44, padding: "4px 10px", borderRadius: 6, border: `1px solid ${p.aktif ? C.border : C.primary}`, background: p.aktif ? C.card : `${C.primary}15`, cursor: "pointer", fontSize: 11, color: p.aktif ? C.txtMuted : C.primary, fontWeight: "600", flexShrink: 0 }}>
                    {p.aktif ? "Nyahaktif" : "Aktifkan"}
                  </button>
                  {isEdit ? <ChevronDown size={14} color={C.txtMuted} style={{ flexShrink: 0 }} /> : <ChevronRight size={14} color={C.txtMuted} style={{ flexShrink: 0 }} />}
                </div>
                {isEdit && (
                  <div style={{ padding: "8px 4px 12px", background: C.bg, borderTop: `1px solid ${C.border}` }}>
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 3 }}>Nama</div>
                      <input value={editPenceramah.nama} onChange={e => setEditPenceramah(p => ({ ...p, nama: e.target.value }))} style={inp} />
                    </div>
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 4 }}>Gambar Penceramah</div>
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
                      <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 4 }}>No. Telefon</div>
                      <input value={editPenceramah.no_tel || ""} onChange={e => setEditPenceramah(p => ({ ...p, no_tel: e.target.value }))} placeholder="cth: 0123456789" style={inp} />
                    </div>
                    <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 5 }}>Pengisian &amp; Kitab</div>
                    <datalist id="biro-pengisian-jenis-modal">{senaraiPengisian.map(x => <option key={x.id} value={x.nilai} />)}</datalist>
                    <datalist id="biro-kitab-list-modal">{senaraiKitab.map(x => <option key={x.id} value={x.nilai} />)}</datalist>
                    {editPenceramah.pengisian_list.map((item, idx) => (
                      <div key={idx} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px", marginBottom: 6 }}>
                        <div style={{ display: "flex", gap: 6, marginBottom: 5 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 2 }}>Pengisian</div>
                            <input value={item.pengisian} onChange={e => editPgList(idx, "pengisian", e.target.value)} placeholder="cth: Tasauf" list="biro-pengisian-jenis-modal" style={{ ...inp, fontSize: 12 }} />
                          </div>
                          <button aria-label="Buang pengisian" onClick={() => removePgList(idx)} style={{ padding: 0, minWidth: 44, minHeight: 44, margin: -10, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0, alignSelf: "flex-end", marginBottom: 2 }}><X size={14} /></button>
                        </div>
                        <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 2 }}>Kitab / Nota</div>
                        {(Array.isArray(item.kitab) ? item.kitab : [item.kitab || ""]).map((k, kIdx, arr) => (
                          <div key={kIdx} style={{ display: "flex", gap: 6, marginBottom: 4 }}>
                            <input value={k} onChange={e => editPgKitab(idx, kIdx, e.target.value)} placeholder="cth: Kitab Mukashafah Al-Qulub" list="biro-kitab-list-modal" style={{ ...inp, fontSize: 12, flex: 1 }} />
                            {arr.length > 1 && <button aria-label="Buang kitab" onClick={() => removePgKitab(idx, kIdx)} style={{ padding: 0, minWidth: 44, minHeight: 44, margin: -10, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0 }}><X size={14} /></button>}
                          </div>
                        ))}
                        <button onClick={() => addPgKitab(idx)} style={{ minHeight: 44, padding: "3px 8px", borderRadius: 6, border: `1px dashed ${C.border}`, background: "none", cursor: "pointer", fontSize: 11, color: C.primary }}>+ Tambah Kitab</button>
                      </div>
                    ))}
                    <button onClick={addPgList} style={{ minHeight: 44, width: "100%", padding: "7px", borderRadius: 8, border: `1.5px dashed ${C.border}`, background: "none", cursor: "pointer", fontSize: 12, color: C.primary, marginBottom: 10 }}>+ Tambah Pengisian</button>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button aria-label="Padam penceramah" onClick={async () => { if (await sahkan({ tajuk: "Padam penceramah?", mesej: `Padam "${editPenceramah.nama}"?`, labelYa: "Padam", bahaya: true })) padamPenceramah(editPenceramah.id) }} style={{ minWidth: 44, minHeight: 44, justifyContent: "center", padding: "7px 10px", borderRadius: 8, border: "none", background: "none", cursor: "pointer", color: C.danger, display: "flex", alignItems: "center" }}><Trash2 size={14} /></button>
                      <button onClick={() => setEditPenceramah(null)} style={{ minHeight: 44, flex: 1, padding: "7px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12 }}>Batal</button>
                      <button onClick={() => kemasKiniPenceramah(editPenceramah.id, { nama: editPenceramah.nama, pengisian_list: editPenceramah.pengisian_list, gambar_url: editPenceramah.gambar_url || null, no_tel: editPenceramah.no_tel || null })} style={{ minHeight: 44, flex: 2, padding: "7px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700" }}>Simpan</button>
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
}
