import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { useState } from "react"
import { ChevronDown, ChevronRight, Copy, Plus, Repeat, RotateCcw, Trash2 } from "lucide-react"
import { DEFAULT_PROGRAM, PROGRAM_OPTS } from "../konstanta.js"
import { kitabTeks } from "../program.js"

export default function TemplatView(p) {
  const { C } = useTheme()
  const [gantiLama, setGantiLama] = useState("")
  const [gantiBaru, setGantiBaru] = useState("")
  const { samakanSemuaMinggu, gantiPenceramahTemplat, kembaliTemplat, cariPenceramah, inp, kemasTemplatSlot, padamTemplatGrup, padamTemplatMinggu, resetTemplat, sahkan, sel, semPenceramah, setTemplFormGrup, setTemplTunjukFormGrup, setTemplatExpandGrup, simpanTemplat, tambahTemplatGrup, tambahTemplatMinggu, templFormGrup, templTunjukFormGrup, templatData, templatExpandGrup, templatUbah } = p
  return (
  <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
    <BarTajuk tajuk="Templat Jadual" sub={templatUbah ? "● Belum disimpan" : "Jadual tetap mingguan"} onKembali={kembaliTemplat}
      kanan={templatUbah && (
        <button type="button" onClick={simpanTemplat} style={{ minHeight: 44, padding: "0 16px", borderRadius: 10, border: "none", background: C.green, color: "white", cursor: "pointer", fontSize: 13, fontWeight: "700", flexShrink: 0 }}>Simpan</button>
      )} />
    <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px 88px" }}>
      <datalist id="biro-penceramah-tmpl">{semPenceramah.map(p => <option key={p.id} value={p.nama} />)}</datalist>
      {(() => {
        const dalamTemplat = [...new Set(templatData.flatMap(g => g.minggu.map(m => m.penceramah)).filter(Boolean))].sort((a, b) => a.localeCompare(b))
        return (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
            <div style={{ fontWeight: "700", fontSize: 13, color: C.txt, marginBottom: 2, display: "flex", alignItems: "center", gap: 6 }}><Repeat size={14} /> Ganti Penceramah (semua slot)</div>
            <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 8 }}>Tukar satu penceramah kepada orang lain di seluruh templat sekali gus.</div>
            <select value={gantiLama} onChange={e => setGantiLama(e.target.value)} style={{ ...sel, width: "100%", marginBottom: 6 }}>
              <option value="">— Penceramah dalam templat —</option>
              {dalamTemplat.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <input value={gantiBaru} onChange={e => setGantiBaru(e.target.value)} placeholder="Diganti dengan..." list="biro-penceramah-tmpl" style={{ ...inp, marginBottom: 6 }} />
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
      })()}
      {templatData.map((grup, gIdx) => {
        const gKey = `${grup.hari}-${grup.waktu}`
        const terbuka = !!templatExpandGrup[gKey]
        return (
          <div key={gKey} style={{ marginBottom: 10, borderRadius: 10, overflow: "hidden", border: `1px solid ${terbuka ? `${C.navy}40` : C.border}` }}>
            <div style={{ background: terbuka ? C.navyTxt : C.card, padding: "12px 14px", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => setTemplatExpandGrup(p => ({ ...p, [gKey]: !terbuka }))}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: "700", fontSize: 13, color: terbuka ? "white" : C.txt }}>{grup.hari} — {grup.waktu}</div>
                <div style={{ fontSize: 11, color: terbuka ? "rgba(255,255,255,0.6)" : C.txtMuted, marginTop: 1 }}>{grup.minggu.length} slot minggu</div>
              </div>
              {terbuka ? <ChevronDown size={16} color="white" /> : <ChevronRight size={16} color={C.txtMuted} />}
            </div>
            {terbuka && (
              <div style={{ background: C.bg }}>
                {grup.minggu.map((m, mIdx) => (
                  <div key={mIdx} style={{ padding: "10px 12px", borderTop: `1px solid ${C.border}`, background: C.card }}>
                    <div style={{ display: "flex", alignItems: "center", marginBottom: 6, gap: 6 }}>
                      <div style={{ fontSize: 11, color: C.navyTxt, fontWeight: "700", background: C.primaryLt, padding: "2px 7px", borderRadius: 4 }}>Minggu {m.ke}</div>
                      {grup.minggu.length > 1 && (
                        <button onClick={async () => { if (await sahkan({ tajuk: "Samakan semua minggu?", mesej: `Salin penceramah, program, pengisian & kadar Minggu ${m.ke} ke ${grup.minggu.length - 1} minggu lain dalam ${grup.hari} — ${grup.waktu}?`, labelYa: "Samakan" })) samakanSemuaMinggu(gIdx, mIdx) }}
                          style={{ minHeight: 32, padding: "2px 8px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 11, color: C.navyTxt, display: "flex", alignItems: "center", gap: 4 }}>
                          <Copy size={11} /> Samakan semua minggu
                        </button>
                      )}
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
                        <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 2 }}>Saguhati (RM)</div>
                        <input type="number" value={m.kadar} onChange={e => kemasTemplatSlot(gIdx, mIdx, "kadar", e.target.value)} onFocus={e => e.target.select()} style={{ ...inp, fontSize: 12 }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 11, color: C.txtMuted, marginBottom: 2 }}>Sarapan (RM)</div>
                        <input type="number" value={m.sarapan} onChange={e => kemasTemplatSlot(gIdx, mIdx, "sarapan", e.target.value)} onFocus={e => e.target.select()} style={{ ...inp, fontSize: 12 }} />
                      </div>
                    </div>
                  </div>
                ))}
                <button onClick={() => tambahTemplatMinggu(gIdx)} style={{ minHeight: 44, width: "100%", padding: "9px", border: "none", borderTop: `1px solid ${C.border}`, background: C.bg, cursor: "pointer", fontSize: 12, color: C.navyTxt, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                  <Plus size={13} /> Tambah Minggu
                </button>
                <button onClick={async () => { if (await sahkan({ tajuk: "Padam slot templat?", mesej: `Padam slot ${grup.hari} — ${grup.waktu}?`, labelYa: "Padam", bahaya: true })) padamTemplatGrup(gIdx) }} style={{ minHeight: 44, width: "100%", padding: "7px", border: "none", borderTop: `1px solid ${C.border}`, background: C.dangerLt, cursor: "pointer", fontSize: 11, color: C.danger }}>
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
                  {["Subuh","Duha","Asar","Jumaat","Maghrib","Isyak"].map(w => <option key={w} value={w}>{w}</option>)}
                </select>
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

      <button onClick={async () => { if (await sahkan({ tajuk: "Reset templat?", mesej: "Reset semua templat ke asal? Perubahan yang dibuat akan hilang.", labelYa: "Reset", bahaya: true })) resetTemplat() }} style={{ minHeight: 44, width: "100%", padding: "10px", marginTop: 10, borderRadius: 10, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12, color: C.txtMuted, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <RotateCcw size={13} /> Reset ke Templat Asal
      </button>
    </div>
  </div>
  )
}
