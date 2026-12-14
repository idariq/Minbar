import { useTheme } from "../../context/ThemeContext.jsx"
import { Calendar, Check, Eye, EyeOff, FileText, LayoutGrid, LayoutList, LogOut, MoreVertical, Plus, Trash2, Users, X, Zap } from "lucide-react"
import { labelDariBulan } from "../kosong.js"

export default function SenaraiView(p) {
  const { C } = useTheme()
  const { buatBulanBaru, bukaBulan, bulanList, formBulan, handleLogKeluar, inp, konfirmasiPadam, loadingLogKeluar, menuBulan, modalBulanBaru, modalLogKeluar, navbarStyle, notisAutoJana, onTukarModul, padamBulan, passwordLogKeluar, ralatLogKeluar, setFormBulan, setKonfirmasiPadam, setMenuBulan, setModalBulanBaru, setModalLogKeluar, setNotisAutoJana, setPasswordLogKeluar, setRalatLogKeluar, setTabRujukan, setTunjukPasswordLogKeluar, setView, simpanLoading, tunjukPasswordLogKeluar } = p
  return (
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
}
