import { useTheme } from "../../context/ThemeContext.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { useState } from "react"
import { ArrowLeft, Users, ChevronDown, ChevronRight, Download, RotateCcw, Trash2, Upload, X } from "lucide-react"
import BannerSimpan from "../../components/BannerSimpan.jsx"
import { PENCERAMAH_SEDIA_ADA, PROGRAM_MASA_DEFAULT, WAKTU_MASA_DEFAULT, WAKTU_OPTS } from "../konstanta.js"
import JadualView from "./JadualView.jsx"
import KewanganTab from "./KewanganTab.jsx"
import PratontonPoster from "./PratontonPoster.jsx"
import LaporanBendahari from "../../pages/LaporanBendahari.jsx"
import { kitabTeks, pilihanRujukan } from "../program.js"

// Paparan halaman PDF dengan butang zoom (halaman A2 lebar — di telefon perlu dibesarkan untuk baca)
function PaparanHalamanPdf({ pages }) {
  const { C } = useTheme()
  const [zum, setZum] = useState(1)
  const btn = { width: 40, height: 40, borderRadius: 20, border: "none", background: "rgba(10,24,48,0.85)", color: "white", fontSize: 22, fontWeight: 700, cursor: "pointer", lineHeight: 1 }
  return (
    <div style={{ flex: 1, position: "relative", minHeight: 0, display: "flex" }}>
      <div style={{ flex: 1, overflow: "auto", background: C.netral, padding: 8, WebkitOverflowScrolling: "touch" }}>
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
  const { keAkar, kemasSemulaMasaWaktu, kemasSemulaMasaProgram, adaUbah, addPgKitab, addPgList, bendahariLink, buangMasaProgram, bulanAktif, data, editPenceramah, editPgKitab, editPgList, gambarUploadLoading, handleGambarUpload, inp, janaKadPenceramah, kemasKiniPenceramah, kemasMasaProgram, kemasMasaWaktu, masaProgram, masaWaktu, modalPenceramah, modalTetapanMasa, muatPenceramahSediaAda, muatSemulaBulanAktif, padamPenceramah, penceramahBaru, praLaporanState, praState, pratontonBendahari, pratontonPoster, programBaruNama, removePgKitab, removePgList, sahkan, semPenceramah, senaraiKitab, senaraiPengisian, setEditPenceramah, setModalPenceramah, setModalTetapanMasa, setPenceramahBaru, setPraLaporanState, setPraState, setPratontonBendahari, setPratontonPoster, setProgramBaruNama, setShowSenaraiKad, setStatusSimpan, showSenaraiKad, simpanLoading, simpanSekarang, statusSimpan, tab, tambahMasaProgram, tambahPenceramah, timpaDenganVersiSaya, togolPenceramah } = p
  const teksSimpan = statusSimpan ? "Gagal simpan" : simpanLoading || adaUbah ? "Menyimpan…" : "Tersimpan"
  return (
  <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
    <PratontonPoster poster={pratontonPoster} onTutup={() => setPratontonPoster(null)} />
    {pratontonBendahari && bendahariLink && (
      <div style={{ position: "fixed", inset: 0, zIndex: 600, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: C.navy, flexShrink: 0 }}>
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
    {tab === "kewangan" && <BarTajuk tajuk="Laporan wang" sub={bulanAktif?.label} onKembali={keAkar}
      kanan={<div style={{ fontSize: 13, fontWeight: "600", padding: "0 10px", color: "white" }}>{teksSimpan}</div>} />}
    <BannerSimpan status={statusSimpan} onCubaLagi={() => { setStatusSimpan(null); simpanSekarang() }} onMuatSemula={muatSemulaBulanAktif} onTimpa={timpaDenganVersiSaya} />

    {tab === "kewangan"
      ? <div style={{ flex: 1, overflowY: "auto", padding: "12px 12px 88px" }}><KewanganTab {...p} /></div>
      : <JadualView key={bulanAktif?.id} {...p} teksSimpan={teksSimpan} />}

    {/* Modal pratonton Laporan PDF */}
    {praLaporanState && (
      <div style={{ position: "fixed", inset: 0, zIndex: 20000, background: "rgba(0,0,0,0.92)", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: C.navy, flexShrink: 0 }}>
          <span style={{ fontSize: 14, fontWeight: "700", color: "white" }}>Pratonton Laporan PDF</span>
          <button aria-label="Tutup pratonton" onClick={() => { URL.revokeObjectURL(praLaporanState.url); setPraLaporanState(null) }} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", display: "flex" }}>
            <X size={20} color="white" />
          </button>
        </div>
        <div style={{ flex: 1, overflow: "auto", background: C.netral, padding: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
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
                  .filter(s => s.penceramah && !s.ditangguhJadual)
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
                <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 3 }}>{w}</div>
                <input value={masaWaktu[w] ?? ""} onChange={e => kemasMasaWaktu(w, e.target.value)} placeholder={WAKTU_MASA_DEFAULT[w]} style={inp} />
              </div>
            ))}
            <button onClick={() => { kemasSemulaMasaWaktu() }} style={{ minHeight: 44, width: "100%", padding: "9px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", color: C.txtMuted, cursor: "pointer", fontSize: 12, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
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
                  <div style={{ fontSize: 12, color: C.txtMuted }}>{nama}</div>
                  {!(nama in PROGRAM_MASA_DEFAULT) && (
                    <button onClick={() => buangMasaProgram(nama)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: C.danger }}><X size={13} /></button>
                  )}
                </div>
                <input value={masaProgram[nama] ?? ""} onChange={e => kemasMasaProgram(nama, e.target.value)} placeholder={PROGRAM_MASA_DEFAULT[nama] || ""} style={inp} />
              </div>
            ))}
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}><Lungsur cari label="Topik pengisian" tajuk="Topik pengisian (daripada Rujukan)" nilai={programBaruNama} onUbah={setProgramBaruNama} kosong="Pilih topik pengisian…" pilihan={pilihanRujukan(senaraiPengisian, programBaruNama)} /></div>
              <button onClick={tambahMasaProgram} style={{ minHeight: 44, padding: "6px 14px", borderRadius: 8, border: "none", background: C.navy, color: "white", cursor: "pointer", fontWeight: "700", fontSize: 13, whiteSpace: "nowrap" }}>+ Tambah</button>
            </div>
            <button onClick={() => { kemasSemulaMasaProgram() }} style={{ minHeight: 44, width: "100%", padding: "9px", borderRadius: 8, border: `1px solid ${C.border}`, background: "none", color: C.txtMuted, cursor: "pointer", fontSize: 12, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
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
                      {!isEdit && p.pengisian_list?.filter(x => x.pengisian || kitabTeks(x)).map((x, i) => <div key={i} style={{ fontSize: 12, color: C.txtMuted, marginTop: i === 0 ? 2 : 1 }}>{[x.pengisian, kitabTeks(x)].filter(Boolean).join(" – ")}</div>)}
                    </div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); togolPenceramah(p.id, p.aktif) }} style={{ minHeight: 44, padding: "4px 10px", borderRadius: 6, border: `1px solid ${p.aktif ? C.border : C.primary}`, background: p.aktif ? C.card : `${C.primary}15`, cursor: "pointer", fontSize: 12, color: p.aktif ? C.txtMuted : C.primary, fontWeight: "600", flexShrink: 0 }}>
                    {p.aktif ? "Nyahaktif" : "Aktifkan"}
                  </button>
                  {isEdit ? <ChevronDown size={14} color={C.txtMuted} style={{ flexShrink: 0 }} /> : <ChevronRight size={14} color={C.txtMuted} style={{ flexShrink: 0 }} />}
                </div>
                {isEdit && (
                  <div style={{ padding: "8px 4px 12px", background: C.bg, borderTop: `1px solid ${C.border}` }}>
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 3 }}>Nama</div>
                      <input value={editPenceramah.nama} onChange={e => setEditPenceramah(p => ({ ...p, nama: e.target.value }))} style={inp} />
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
                    {editPenceramah.pengisian_list.map((item, idx) => (
                      <div key={idx} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px", marginBottom: 6 }}>
                        <div style={{ display: "flex", gap: 6, marginBottom: 5 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 2 }}>Pengisian</div>
                            <Lungsur cari label="Pengisian" tajuk="Pengisian (daripada Rujukan)" nilai={item.pengisian} onUbah={v => editPgList(idx, "pengisian", v)} kosong="Pilih pengisian…" pilihan={pilihanRujukan(senaraiPengisian, item.pengisian)} style={{ fontSize: 12 }} />
                          </div>
                          <button aria-label="Buang pengisian" onClick={() => removePgList(idx)} style={{ padding: 0, minWidth: 44, minHeight: 44, margin: -10, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: C.danger, flexShrink: 0, alignSelf: "flex-end", marginBottom: 2 }}><X size={14} /></button>
                        </div>
                        <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 2 }}>Kitab / Nota</div>
                        {(Array.isArray(item.kitab) ? item.kitab : [item.kitab || ""]).map((k, kIdx, arr) => (
                          <div key={kIdx} style={{ display: "flex", gap: 6, marginBottom: 4 }}>
                            <div style={{ flex: 1, minWidth: 0 }}><Lungsur cari label="Kitab / Nota" tajuk="Kitab / Nota (daripada Rujukan)" nilai={k} onUbah={v => editPgKitab(idx, kIdx, v)} kosong="Pilih kitab…" pilihan={pilihanRujukan(senaraiKitab, k)} style={{ fontSize: 12 }} /></div>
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
          </div>
        </div>
      </div>
    )}
  </div>
  )
}
