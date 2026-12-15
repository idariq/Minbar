import { useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import TabBaris from "../../components/ui/TabBaris.jsx"
import { BookOpen, ChevronDown, ChevronRight, Plus, Search, Trash2, Upload, Users, X } from "lucide-react"
import { PENCERAMAH_SEDIA_ADA } from "../konstanta.js"
import { kitabTeks } from "../program.js"

export default function RujukanView(p) {
  const { C } = useTheme()
  const [cariRuj, setCariRuj] = useState("")
  const [tunjukTambah, setTunjukTambah] = useState(false)
  const { addPgKitab, addPgList, editPenceramah, editPgKitab, editPgList, editSenarai, gambarUploadLoading, handleGambarUpload, inp, inputSenarai, kemasKiniPenceramah, kemasSenarai, muatPenceramahSediaAda, padamPenceramah, padamSenarai, penceramahBaru, removePgKitab, removePgList, sahkan, semPenceramah, senaraiKitab, senaraiPengisian, setEditPenceramah, setEditSenarai, setInputSenarai, setPenceramahBaru, setTabRujukan, setView, tabRujukan, tambahPenceramah, tambahSenarai, togolPenceramah } = p
  const kata = cariRuj.trim().toLowerCase()
  const tapis = semPenceramah.filter(x => !kata || x.nama.toLowerCase().includes(kata))
  const senaraiTapis = [...tapis.filter(x => x.aktif), ...tapis.filter(x => !x.aktif)]
  return (
  <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
    <BarTajuk tajuk="Rujukan" sub="Penceramah & Pengisian" onKembali={() => setView("senarai")} />
    <TabBaris label="Rujukan" aktif={tabRujukan} onTukar={setTabRujukan} tab={[{ kunci: "penceramah", ikon: <Users size={14} />, label: "Penceramah" }, { kunci: "pengisian", ikon: <BookOpen size={14} />, label: "Pengisian & Kitab" }]} />
    <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px 88px" }}>
      {tabRujukan === "penceramah" && (<>
        {semPenceramah.length === 0 && (
          <button onClick={muatPenceramahSediaAda} style={{ minHeight: 44, width: "100%", padding: "10px", borderRadius: 9, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, marginBottom: 10 }}>
            Muat Senarai Penceramah Sedia Ada ({PENCERAMAH_SEDIA_ADA.length} orang)
          </button>
        )}
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <div style={{ flex: 1, position: "relative" }}>
            <Search size={15} color={C.txtMuted} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} aria-hidden="true" />
            <input value={cariRuj} onChange={e => setCariRuj(e.target.value)} placeholder="Cari penceramah…" aria-label="Cari penceramah" style={{ ...inp, paddingLeft: 32 }} />
          </div>
          <button onClick={() => setTunjukTambah(v => !v)} aria-expanded={tunjukTambah} style={{ minHeight: 44, padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 4 }}><Plus size={15} />Baharu</button>
        </div>
        {tunjukTambah && (
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <input value={penceramahBaru} autoFocus onChange={e => setPenceramahBaru(e.target.value)} placeholder="Nama penceramah baru..." onKeyDown={e => e.key === "Enter" && tambahPenceramah()} style={{ ...inp, flex: 1 }} />
            <button onClick={tambahPenceramah} style={{ minHeight: 44, padding: "6px 14px", borderRadius: 8, border: "none", background: C.green, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>Simpan</button>
          </div>
        )}
        {(() => { const n = semPenceramah.filter(x => x.aktif).length; return <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 4 }}>{n} aktif{semPenceramah.length > n ? ` · ${semPenceramah.length - n} tidak aktif` : ""}</div> })()}
        {semPenceramah.length > 0 && senaraiTapis.length === 0 && <div style={{ padding: "16px 4px", fontSize: 13, color: C.txtMuted }}>Tiada penceramah sepadan “{cariRuj}”.</div>}
        {senaraiTapis.map((p, pIdx) => {
          const isEdit = editPenceramah?.id === p.id
          const mulaTidakAktif = !p.aktif && (pIdx === 0 || senaraiTapis[pIdx - 1].aktif)
          return (
            <div key={p.id} style={{ borderBottom: `1px solid ${C.border}` }}>
              {mulaTidakAktif && <div style={{ fontSize: 12, fontWeight: "700", color: C.txtMuted, padding: "14px 4px 4px", textTransform: "uppercase", letterSpacing: 0.4 }}>Tidak aktif</div>}
              <div style={{ display: "flex", alignItems: "center", padding: "10px 4px", gap: 8, cursor: "pointer" }} onClick={() => setEditPenceramah(isEdit ? null : { id: p.id, nama: p.nama, gambar_url: p.gambar_url || "", no_tel: p.no_tel || "", pengisian_list: p.pengisian_list?.length ? [...p.pengisian_list] : [{ pengisian: "", kitab: "" }] })}>
                <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 10, opacity: p.aktif ? 1 : 0.6 }}>
                  {p.gambar_url
                    ? <img src={p.gambar_url} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 20, border: `1px solid ${C.border}`, flexShrink: 0 }} />
                    : <div aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 20, background: C.primaryLt, color: C.navyTxt, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", fontSize: 14, flexShrink: 0 }}>{(p.nama || "?").replace(/^(Ustaz|Ustazah|Dr\.?|Hj\.?|Prof\.?)\s+/i, "").charAt(0).toUpperCase()}</div>}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: "700", color: C.txt, lineHeight: 1.3, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{p.nama}</div>
                    {(() => {
                      const pg = (p.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
                      if (!pg.length) return <div style={{ fontSize: 12, color: C.txtMuted, marginTop: 2 }}>Belum ada pengisian</div>
                      const t = [pg[0].pengisian, kitabTeks(pg[0])].filter(Boolean).join(" – ")
                      return <div style={{ fontSize: 12, color: C.txtMuted, marginTop: 2, lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t}{pg.length > 1 ? ` +${pg.length - 1}` : ""}</div>
                    })()}
                  </div>
                </div>
                {isEdit ? <ChevronDown size={14} color={C.txtMuted} style={{ flexShrink: 0 }} /> : <ChevronRight size={14} color={C.txtMuted} style={{ flexShrink: 0 }} />}
              </div>
              {isEdit && (
                <div style={{ padding: "8px 4px 12px", background: C.bg, borderTop: `1px solid ${C.border}` }}>
                  <button onClick={() => togolPenceramah(p.id, p.aktif)} role="switch" aria-checked={!!p.aktif} style={{ minHeight: 44, width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 12px", marginBottom: 8, borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, cursor: "pointer", fontSize: 13, color: C.txt }}>
                    <span>{p.aktif ? "Aktif (muncul dalam pilihan jadual)" : "Tidak aktif (disembunyikan dari pilihan)"}</span>
                    <span aria-hidden="true" style={{ width: 40, height: 22, borderRadius: 11, background: p.aktif ? C.green : C.border, position: "relative", flexShrink: 0 }}><span style={{ position: "absolute", top: 2, left: p.aktif ? 20 : 2, width: 18, height: 18, borderRadius: 9, background: "white", transition: "left .15s" }} /></span>
                  </button>
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 3 }}>Nama</div>
                    <input aria-label="Nama penceramah" value={editPenceramah.nama} onChange={e => setEditPenceramah(p => ({ ...p, nama: e.target.value }))} style={inp} />
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 4 }}>Gambar Penceramah</div>
                    {editPenceramah.gambar_url ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <img src={editPenceramah.gambar_url} alt="" style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 8, border: `1px solid ${C.border}` }} />
                        <button onClick={() => setEditPenceramah(p => ({ ...p, gambar_url: "" }))} style={{ fontSize: 12, color: C.danger, background: "none", border: "none", cursor: "pointer" }}>Buang gambar</button>
                      </div>
                    ) : (
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, border: `1.5px dashed ${C.border}`, borderRadius: 8, padding: "7px 12px", cursor: gambarUploadLoading ? "not-allowed" : "pointer", fontSize: 12, color: C.primary }}>
                        <Upload size={13} />{gambarUploadLoading === editPenceramah.id ? "Memuat naik..." : "Muat naik gambar"}
                        <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleGambarUpload(e, editPenceramah.id)} disabled={!!gambarUploadLoading} />
                      </label>
                    )}
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 4 }}>No. Telefon</div>
                    <input value={editPenceramah.no_tel || ""} onChange={e => setEditPenceramah(p => ({ ...p, no_tel: e.target.value }))} placeholder="cth: 0123456789" style={inp} />
                  </div>
                  <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 5 }}>Pengisian &amp; Kitab</div>
                  <datalist id="biro-pengisian-jenis-ruj">{senaraiPengisian.map(x => <option key={x.id} value={x.nilai} />)}</datalist>
                  <datalist id="biro-kitab-list-ruj">{senaraiKitab.map(x => <option key={x.id} value={x.nilai} />)}</datalist>
                  {editPenceramah.pengisian_list.map((item, idx) => (
                    <div key={idx} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px", marginBottom: 6 }}>
                      <div style={{ display: "flex", gap: 6, marginBottom: 5 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 2 }}>Pengisian</div>
                          <input value={item.pengisian} onChange={e => editPgList(idx, "pengisian", e.target.value)} placeholder="cth: Tasauf" list="biro-pengisian-jenis-ruj" style={{ ...inp, fontSize: 12 }} />
                        </div>
                        <button aria-label="Buang pengisian" onClick={() => removePgList(idx)} style={{ padding: 0, minWidth: 44, minHeight: 44, margin: -10, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0, alignSelf: "flex-end", marginBottom: 2 }}><X size={14} /></button>
                      </div>
                      <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 2 }}>Kitab / Nota</div>
                      {(Array.isArray(item.kitab) ? item.kitab : [item.kitab || ""]).map((k, kIdx, arr) => (
                        <div key={kIdx} style={{ display: "flex", gap: 6, marginBottom: 4 }}>
                          <input value={k} onChange={e => editPgKitab(idx, kIdx, e.target.value)} placeholder="cth: Kitab Mukashafah Al-Qulub" list="biro-kitab-list-ruj" style={{ ...inp, fontSize: 12, flex: 1 }} />
                          {arr.length > 1 && <button aria-label="Buang kitab" onClick={() => removePgKitab(idx, kIdx)} style={{ padding: 0, minWidth: 44, minHeight: 44, margin: -10, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0 }}><X size={14} /></button>}
                        </div>
                      ))}
                      <button onClick={() => addPgKitab(idx)} style={{ minHeight: 44, padding: "3px 8px", borderRadius: 6, border: `1px dashed ${C.border}`, background: "none", cursor: "pointer", fontSize: 12, color: C.primary }}>+ Tambah Kitab</button>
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
      </>)}
      {tabRujukan === "pengisian" && (<>
        {[["pengisian", "Pengisian", senaraiPengisian, "cth: Tasauf"], ["kitab", "Kitab", senaraiKitab, "cth: Kitab Mukashafah Al-Qulub"]].map(([jenis, label, senarai, ph]) => (
          <div key={jenis} style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 12, fontWeight: "700", color: C.navyTxt, marginBottom: 8 }}>{label} <span style={{ color: C.txtMuted, fontWeight: "400" }}>({senarai.length})</span></div>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input value={inputSenarai[jenis]} onChange={e => setInputSenarai(p => ({ ...p, [jenis]: e.target.value }))} onKeyDown={e => e.key === "Enter" && tambahSenarai(jenis)} placeholder={ph} style={{ ...inp, flex: 1 }} />
              <button onClick={() => tambahSenarai(jenis)} style={{ minHeight: 44, padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>+ Tambah</button>
            </div>
            {senarai.map(item => {
              const isEdit = editSenarai?.id === item.id
              return (
                <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 4px", borderBottom: `1px solid ${C.border}` }}>
                  {isEdit ? (<>
                    <input value={editSenarai.nilai} onChange={e => setEditSenarai(p => ({ ...p, nilai: e.target.value }))} onKeyDown={e => e.key === "Enter" && kemasSenarai(item.id, jenis, editSenarai.nilai)} autoFocus style={{ ...inp, flex: 1, fontSize: 12 }} />
                    <button onClick={() => kemasSenarai(item.id, jenis, editSenarai.nilai)} style={{ minHeight: 44, padding: "5px 10px", borderRadius: 6, border: "none", background: C.green, color: "white", cursor: "pointer", fontSize: 12, fontWeight: "700" }}>Simpan</button>
                    <button onClick={() => setEditSenarai(null)} style={{ minHeight: 44, padding: "5px 8px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12 }}>Batal</button>
                  </>) : (<>
                    <div style={{ flex: 1, fontSize: 13, color: C.txt }}>{item.nilai}</div>
                    <button onClick={() => setEditSenarai({ id: item.id, nilai: item.nilai })} style={{ minHeight: 44, padding: "4px 8px", borderRadius: 6, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 12, color: C.primary, fontWeight: "600" }}>Edit</button>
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
}
