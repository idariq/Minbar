import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import BarisTindakan from "../../components/ui/BarisTindakan.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import { useState } from "react"
import { AlertTriangle, ChevronDown, ChevronRight, Copy, MoreVertical, Plus, Repeat, Trash2 } from "lucide-react"
import { DEFAULT_PROGRAM, PROGRAM_OPTS, PROGRAM_BUKAN_HELWA } from "../konstanta.js"
import { kitabTeks } from "../program.js"
import { bolehSarapan, tanpaHelwa } from "../templat.js"

// "Ustaz Hj. Mohamad bin Abdullah" → "Ustaz Hj. Mohamad" (ringkas untuk lencana)
const namaPendek = n => n.replace(/\s+bin(ti)?\s+.+$/i, "").trim().split(/\s+/).slice(0, 3).join(" ")

export default function TemplatView(p) {
  const { C } = useTheme()
  const [gantiLama, setGantiLama] = useState("")
  const [gantiBaru, setGantiBaru] = useState("")
  const [tunjukGanti, setTunjukGanti] = useState(false)
  const [menuMinggu, setMenuMinggu] = useState(null) // "gKey-mIdx"
  const { samakanSemuaMinggu, gantiPenceramahTemplat, kembaliTemplat, cariPenceramah, inp, kemasTemplatSlot, padamTemplatGrup, padamTemplatMinggu, sahkan, semPenceramah, setTemplFormGrup, setTemplTunjukFormGrup, setTemplatExpandGrup, simpanTemplat, tambahTemplatGrup, tambahTemplatMinggu, templFormGrup, templTunjukFormGrup, templatData, templatExpandGrup, templatUbah } = p
  const aktifNama = semPenceramah.filter(x => x.aktif).map(x => x.nama).sort((a, b) => a.localeCompare(b))
  const namaAktif = new Set(aktifNama)
  const pilihanPenceramah = semasa => [{ nilai: "", label: "— Pilih penceramah —" }, ...(semasa && !namaAktif.has(semasa) ? [{ nilai: semasa, label: `${semasa} (tidak aktif / tiada dalam Rujukan)` }] : []), ...aktifNama]
  return (
  <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
    <BarTajuk tajuk="Templat Jadual" sub={templatUbah ? "● Belum disimpan" : "Jadual tetap mingguan"} onKembali={kembaliTemplat}
      />
    <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px 88px" }}>
      {menuMinggu && <div aria-hidden="true" onClick={() => setMenuMinggu(null)} style={{ position: "fixed", inset: 0, zIndex: 4 }} />}
      {templatData.map((grup, gIdx) => {
        const gKey = `${grup.hari}-${grup.waktu}`
        const terbuka = !!templatExpandGrup[gKey]
        const kira = new Map()
        grup.minggu.forEach(m => { const n = m.penceramah || ""; kira.set(n, (kira.get(n) || 0) + 1) })
        const nKew = grup.minggu.filter(m => m.kewanganSahaja).length
        const nTiada = grup.minggu.filter(m => m.muslimat).length
        const bermasalah = grup.minggu.filter(m => m.penceramah && !namaAktif.has(m.penceramah)).length
        const hariBaru = gIdx === 0 || templatData[gIdx - 1].hari !== grup.hari
        return (<div key={gKey} id={`tmpl-${gKey}`} style={{ scrollMarginTop: 8 }}>
          {hariBaru && <div style={{ fontSize: 12, fontWeight: "700", color: C.txtMuted, textTransform: "uppercase", letterSpacing: 0.4, margin: "14px 2px 6px" }}>{grup.hari}</div>}
          <div style={{ marginBottom: 10, borderRadius: 10, overflow: "hidden", border: `1px solid ${terbuka ? `${C.navy}40` : C.border}` }}>
            <div style={{ background: terbuka ? C.navyTxt : C.card, padding: "12px 14px", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => setTemplatExpandGrup(p => ({ ...p, [gKey]: !terbuka }))}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontWeight: "800", fontSize: 15, color: terbuka ? "white" : C.navyTxt }}>{grup.waktu}</span>
                  <span style={{ fontSize: 12, fontWeight: "600", padding: "1px 8px", borderRadius: 10, background: terbuka ? "rgba(255,255,255,0.18)" : C.bg, color: terbuka ? "white" : C.txtMuted }}>{grup.minggu.length} minggu</span>
                </div>
                {!terbuka && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
                    {[...kira].map(([n, k]) => {
                      const masalah = n && !namaAktif.has(n)
                      return (
                        <span key={n || "_kosong"} style={{ fontSize: 12, padding: "3px 9px", borderRadius: 12, display: "inline-flex", alignItems: "center", gap: 4, background: !n || masalah ? C.warningLt : C.primaryLt, color: !n || masalah ? C.warningTxt : C.navyTxt, fontWeight: "600" }}>
                          {masalah && <AlertTriangle size={11} aria-hidden="true" />}
                          {n ? namaPendek(n) : "Belum diisi"}{(kira.size > 1 || k > 1) && <b style={{ fontWeight: "800" }}>×{k}</b>}
                        </span>
                      )
                    })}
                  </div>
                )}
                {!terbuka && (nKew > 0 || nTiada > 0) && <div style={{ fontSize: 12, color: C.txtMuted, marginTop: 6 }}>{[nKew > 0 && `${nKew} laporan kewangan sahaja`, nTiada > 0 && `${nTiada} diuruskan HELWA`].filter(Boolean).join(" · ")}</div>}
                {!terbuka && bermasalah > 0 && <div style={{ fontSize: 12, color: C.warningTxt, marginTop: 4 }}>{bermasalah} slot: penceramah tiada dalam Rujukan</div>}
              </div>
              {terbuka ? <ChevronDown size={16} color="white" /> : <ChevronRight size={16} color={C.txtMuted} />}
            </div>
            {terbuka && (
              <div style={{ background: C.bg }}>
                {grup.minggu.map((m, mIdx) => (
                  <div key={mIdx} style={{ padding: "10px 12px", borderTop: `1px solid ${C.border}`, background: C.card }}>
                    <div style={{ display: "flex", alignItems: "center", marginBottom: 6, gap: 6 }}>
                      <div style={{ fontSize: 12, color: C.navyTxt, fontWeight: "700", background: C.primaryLt, padding: "2px 7px", borderRadius: 4 }}>Minggu {m.ke}</div>
                      <div style={{ marginLeft: "auto", position: "relative" }}>
                        <button aria-label={`Tindakan Minggu ${m.ke}`} aria-expanded={menuMinggu === `${gKey}-${mIdx}`} onClick={() => setMenuMinggu(menuMinggu === `${gKey}-${mIdx}` ? null : `${gKey}-${mIdx}`)}
                          style={{ minWidth: 44, minHeight: 36, margin: "-6px -8px -6px 0", border: "none", background: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", justifyContent: "center" }}><MoreVertical size={16} /></button>
                        {menuMinggu === `${gKey}-${mIdx}` && (
                          <div role="menu" style={{ position: "absolute", right: 0, top: 34, zIndex: 5, minWidth: 240, whiteSpace: "nowrap", background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, boxShadow: "0 6px 20px rgba(0,0,0,0.18)", overflow: "hidden" }}>
                            {grup.minggu.length > 1 && (
                              <button role="menuitem" onClick={async () => { setMenuMinggu(null); if (await sahkan({ tajuk: "Samakan semua minggu?", mesej: `Salin penceramah, program, pengisian & kadar Minggu ${m.ke} ke ${grup.minggu.length - 1} minggu lain dalam ${grup.hari} — ${grup.waktu}?`, labelYa: "Samakan" })) samakanSemuaMinggu(gIdx, mIdx) }}
                                style={{ width: "100%", minHeight: 44, padding: "8px 12px", border: "none", background: "none", cursor: "pointer", fontSize: 13, color: C.txt, display: "flex", alignItems: "center", gap: 8, textAlign: "left", fontFamily: "inherit" }}>
                                <Copy size={14} /> Samakan ke semua minggu
                              </button>
                            )}
                            <button role="menuitem" onClick={async () => { setMenuMinggu(null); if (await sahkan({ tajuk: "Padam minggu ini?", mesej: `Padam Minggu ${m.ke} daripada ${grup.hari} — ${grup.waktu}?`, labelYa: "Padam", bahaya: true })) padamTemplatMinggu(gIdx, mIdx) }}
                              style={{ width: "100%", minHeight: 44, padding: "8px 12px", border: "none", borderTop: grup.minggu.length > 1 ? `1px solid ${C.border}` : "none", background: "none", cursor: "pointer", fontSize: 13, color: C.danger, display: "flex", alignItems: "center", gap: 8, textAlign: "left", fontFamily: "inherit" }}>
                              <Trash2 size={14} /> Padam minggu ini
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ marginBottom: 5 }}><Lungsur cari label="Penceramah" nilai={m.penceramah || ""} pilihan={pilihanPenceramah(m.penceramah)} onUbah={nama => {
                      kemasTemplatSlot(gIdx, mIdx, "penceramah", nama)
                      kemasTemplatSlot(gIdx, mIdx, "idPenceramah", cariPenceramah(nama)?.id || "")
                      const profil = cariPenceramah(nama)
                      const pgl = (profil?.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
                      if (pgl.length === 1) kemasTemplatSlot(gIdx, mIdx, "pengisian", [pgl[0].pengisian, kitabTeks(pgl[0])].filter(Boolean).join(" – "))
                      else if (pgl.length > 1) kemasTemplatSlot(gIdx, mIdx, "pengisian", "")
                    }} /></div>
                    <div style={{ marginBottom: 5 }}><Lungsur label="Jenis Program" nilai={m.jenisProgram || ""} onUbah={v => { kemasTemplatSlot(gIdx, mIdx, "jenisProgram", v); if (PROGRAM_BUKAN_HELWA.includes(v)) Object.entries(tanpaHelwa(v)).forEach(([k, n]) => kemasTemplatSlot(gIdx, mIdx, k, n)) }}
                      pilihan={[{ nilai: "", label: `— ${DEFAULT_PROGRAM[grup.waktu] || "Pilih Program"} —` }, ...PROGRAM_OPTS]} /></div>
                    {(() => {
                      const profil = cariPenceramah(m.penceramah)
                      const pgl = (profil?.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
                      if (pgl.length === 1) return <div style={{ padding: "6px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, background: C.bg, color: C.txt, marginBottom: 5 }}>{[pgl[0].pengisian, kitabTeks(pgl[0])].filter(Boolean).join(" – ") || "—"}</div>
                      if (pgl.length > 1) return (
                        <div style={{ marginBottom: 5 }}><Lungsur label="Pengisian / Kitab" nilai={m.pengisian} onUbah={v => kemasTemplatSlot(gIdx, mIdx, "pengisian", v)}
                          pilihan={[{ nilai: "", label: "— Pilih pengisian —" }, ...pgl.map(x => { const v = [x.pengisian, kitabTeks(x)].filter(Boolean).join(" – "); return { nilai: v, label: v } })]} /></div>
                      )
                      return <input value={m.pengisian} onChange={e => kemasTemplatSlot(gIdx, mIdx, "pengisian", e.target.value)} placeholder="Pengisian / Topik..." style={{ ...inp, marginBottom: 5 }} />
                    })()}
                    <div style={{ display: "flex", gap: 8 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 2 }}>Saguhati (RM)</div>
                        <input type="number" value={m.kadar} onChange={e => kemasTemplatSlot(gIdx, mIdx, "kadar", e.target.value)} onFocus={e => e.target.select()} style={{ ...inp, fontSize: 12 }} />
                      </div>
                      {bolehSarapan(grup.waktu, m.jenisProgram) && <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 2 }}>Sarapan (RM)</div>
                        <input type="number" value={m.sarapan} onChange={e => kemasTemplatSlot(gIdx, mIdx, "sarapan", e.target.value)} onFocus={e => e.target.select()} style={{ ...inp, fontSize: 12 }} />
                      </div>}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 6 }}>
                      <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, fontSize: 13, color: C.txt, cursor: "pointer" }}>
                        <input type="checkbox" checked={!!m.muslimat} onChange={e => kemasTemplatSlot(gIdx, mIdx, "muslimat", e.target.checked)} style={{ width: 20, height: 20, accentColor: C.navy, flexShrink: 0 }} />
                        <span>Saguhati diuruskan HELWA<span style={{ display: "block", fontSize: 12, color: C.txtMuted }}>Kuliah muslimat — RM100, maklumat sahaja kepada Bendahari</span></span>
                      </label>
                      <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, fontSize: 13, color: m.kewanganSahaja ? C.warningTxt : C.txt, cursor: "pointer" }}>
                        <input type="checkbox" checked={!!m.kewanganSahaja} onChange={e => kemasTemplatSlot(gIdx, mIdx, "kewanganSahaja", e.target.checked)} style={{ width: 20, height: 20, accentColor: C.navy, flexShrink: 0 }} />
                        <span>Laporan kewangan sahaja<span style={{ display: "block", fontSize: 12, color: C.txtMuted }}>Tidak dipaparkan dalam jadual, poster & kad</span></span>
                      </label>
                      {grup.waktu === "Duha" && (
                      <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, fontSize: 13, color: C.txt, cursor: "pointer" }}>
                        <input type="checkbox" checked={!!m.solatTasbih} onChange={e => kemasTemplatSlot(gIdx, mIdx, "solatTasbih", e.target.checked)} style={{ width: 20, height: 20, accentColor: C.navy, flexShrink: 0 }} />
                        Ada Solat Tasbih sebelum kuliah
                      </label>
                      )}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 2 }}>Masa khas (pilihan — kosong = masa lalai waktu)</div>
                      <input value={m.masaKustom || ""} onChange={e => kemasTemplatSlot(gIdx, mIdx, "masaKustom", e.target.value)} placeholder="cth: 8:30 – 9:30 pagi" style={{ ...inp, fontSize: 12 }} />
                    </div>
                  </div>
                ))}
                <button onClick={() => tambahTemplatMinggu(gIdx)} style={{ minHeight: 44, width: "100%", padding: "9px", border: "none", borderTop: `1px solid ${C.border}`, background: C.bg, cursor: "pointer", fontSize: 12, color: C.navyTxt, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                  <Plus size={13} /> Tambah Minggu
                </button>
                <button onClick={async () => { if (await sahkan({ tajuk: "Padam slot templat?", mesej: `Padam slot ${grup.hari} — ${grup.waktu}?`, labelYa: "Padam", bahaya: true })) padamTemplatGrup(gIdx) }} style={{ minHeight: 44, width: "100%", padding: "7px", border: "none", borderTop: `1px solid ${C.border}`, background: C.dangerLt, cursor: "pointer", fontSize: 12, color: C.danger }}>
                  Padam Slot Ini
                </button>
              </div>
            )}
          </div>
        </div>)
      })}

      <div style={{ marginTop: 16 }}>
        {templTunjukFormGrup ? (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px" }}>
            <div style={{ fontWeight: "700", fontSize: 13, color: C.txt, marginBottom: 12 }}>Tambah Slot Tetap Baru</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 4 }}>Hari</div>
                <Lungsur label="Hari" nilai={templFormGrup.hari} onUbah={v => setTemplFormGrup(p => ({ ...p, hari: v }))} pilihan={["Ahad","Isnin","Selasa","Rabu","Khamis","Jumaat","Sabtu"]} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 4 }}>Waktu</div>
                <Lungsur label="Waktu" nilai={templFormGrup.waktu} onUbah={v => setTemplFormGrup(p => ({ ...p, waktu: v }))} pilihan={["Subuh","Duha","Asar","Jumaat","Maghrib","Isyak"]} />
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setTemplTunjukFormGrup(false)} style={{ minHeight: 44, flex: 1, padding: "9px", borderRadius: 9, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 13 }}>Batal</button>
              <button onClick={tambahTemplatGrup} style={{ minHeight: 44, flex: 2, padding: "9px", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 13, fontWeight: "700" }}>+ Tambah</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setTemplTunjukFormGrup(true)} style={{ width: "100%", padding: "12px", borderRadius: 10, border: `2px dashed ${C.navyTxt}50`, background: "transparent", cursor: "pointer", fontSize: 13, color: C.navyTxt, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Plus size={16} /> Tambah Slot Tetap Baru
          </button>
        )}
      </div>

      {tunjukGanti ? (() => {
        const dalamTemplat = [...new Set(templatData.flatMap(g => g.minggu.map(m => m.penceramah)).filter(Boolean))].sort((a, b) => a.localeCompare(b))
        return (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", marginTop: 10 }}>
            <div style={{ fontWeight: "700", fontSize: 13, color: C.txt, marginBottom: 2, display: "flex", alignItems: "center", gap: 6 }}><Repeat size={14} /> Ganti Penceramah (semua slot)</div>
            <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 8 }}>Tukar satu penceramah kepada orang lain di seluruh templat sekali gus.</div>
            <div style={{ marginBottom: 6 }}><Lungsur label="Penceramah dalam templat" nilai={gantiLama} onUbah={setGantiLama} pilihan={[{ nilai: "", label: "— Penceramah dalam templat —" }, ...dalamTemplat]} /></div>
            <div style={{ marginBottom: 6 }}><Lungsur cari label="Diganti dengan" nilai={gantiBaru} onUbah={setGantiBaru} pilihan={[{ nilai: "", label: "— Diganti dengan —" }, ...aktifNama]} /></div>
            <button disabled={!gantiLama || !gantiBaru.trim() || gantiLama === gantiBaru.trim()}
              onClick={async () => {
                const n = templatData.reduce((a, g) => a + g.minggu.filter(m => m.penceramah === gantiLama).length, 0)
                if (!(await sahkan({ tajuk: "Ganti penceramah?", mesej: `Ganti "${gantiLama}" dengan "${gantiBaru.trim()}" pada ${n} slot templat? (Belum disimpan sehingga tekan Simpan.)`, labelYa: "Ganti" }))) return
                gantiPenceramahTemplat(gantiLama, gantiBaru.trim()); setGantiLama(""); setGantiBaru("")
              }}
              style={{ minHeight: 44, width: "100%", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontSize: 13, fontWeight: "700", opacity: (!gantiLama || !gantiBaru.trim() || gantiLama === gantiBaru.trim()) ? 0.5 : 1 }}>
              Ganti
            </button>
          </div>
        )
      })() : (
        <button onClick={() => setTunjukGanti(true)} style={{ minHeight: 44, width: "100%", marginTop: 10, borderRadius: 10, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12, color: C.txtMuted, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Repeat size={13} /> Ganti penceramah di semua slot</button>
      )}
    </div>
    {templatUbah && <BarisTindakan onBatal={kembaliTemplat} batalLabel="Tutup" onSimpan={simpanTemplat} simpanLabel="Simpan templat" />}
  </div>
  )
}
