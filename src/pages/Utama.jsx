import { useEffect, useState } from "react"
import { CalendarDays, Clock, UserX, Wallet, ChevronRight, BookOpen, Plus } from "lucide-react"
import { supabase } from "../supabase.js"
import { useTheme } from "../context/ThemeContext.jsx"
import Kad from "../components/ui/Kad.jsx"
import { ringkasKuliah, pegawaiHariIni, isoHariIni, tarikhPanjang } from "../biro/ringkasan.js"

function StatKad({ ikon: Ikon, nilai, label, warna }) {
  const { C } = useTheme()
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: "14px 10px", textAlign: "center", boxShadow: C.shadow, borderTop: `3px solid ${warna}` }}>
      <Ikon size={18} color={warna} aria-hidden="true" style={{ marginBottom: 4 }} />
      <div style={{ fontSize: 22, fontWeight: "800", color: warna, lineHeight: 1.1 }}>{nilai}</div>
      <div style={{ fontSize: 11, color: C.txtMuted, marginTop: 4, fontWeight: "600" }}>{label}</div>
    </div>
  )
}

function Skeleton({ tinggi }) {
  const { C } = useTheme()
  return <div aria-hidden="true" style={{ height: tinggi, borderRadius: 16, background: C.border, opacity: 0.5, marginBottom: 14 }} />
}

/** Halaman Utama: ringkasan bulan semasa — kuliah seterusnya, statistik, pegawai bertugas hari ini. */
export default function Utama({ onBukaBulan, onKeKuliah, onKePegawai }) {
  const { C } = useTheme()
  const [muat, setMuat] = useState(true)
  const [ralat, setRalat] = useState("")
  const [kuliah, setKuliah] = useState(null)   // { rekod, ringkas } | null (tiada bulan)
  const [pegawai, setPegawai] = useState(null) // slot hari ini | null
  const sekarang = new Date()
  const hariISO = isoHariIni(sekarang)
  const bulan = hariISO.slice(0, 7)

  useEffect(() => {
    let batal = false
    async function muatData() {
      const [k, p] = await Promise.all([
        supabase.from("biro_bulan").select("id,bulan,label,data").eq("bulan", bulan).maybeSingle(),
        supabase.from("pegawai_bulan").select("data").eq("bulan", bulan).maybeSingle(),
      ])
      if (batal) return
      if (k.error) setRalat(k.error.message)
      setKuliah(k.data ? { rekod: k.data, ringkas: ringkasKuliah(k.data.data, bulan, new Date()) } : null)
      setPegawai(p.data ? pegawaiHariIni(p.data.data, hariISO) : null)
      setMuat(false)
    }
    muatData().catch(e => { if (!batal) { setRalat(e?.message || "Sambungan bermasalah."); setMuat(false) } })
    return () => { batal = true }
  }, [bulan, hariISO])

  const r = kuliah?.ringkas
  const seterusnya = r?.seterusnya?.[0]
  const lain = r?.seterusnya?.slice(1) || []
  const label = { fontSize: 11, fontWeight: "700", color: C.txtMuted, textTransform: "uppercase", letterSpacing: 1, margin: "20px 4px 8px" }

  return (
    <div>
      <div style={{ background: `linear-gradient(135deg, ${C.navy} 0%, ${C.navyDk} 100%)`, borderBottom: `2.5px solid ${C.gold}`, padding: "22px 20px 26px", display: "flex", alignItems: "center", gap: 14 }}>
        <img src="/logo-masjid.jpg" alt="" style={{ width: 54, height: 54, borderRadius: "50%", border: `2px solid ${C.gold}`, objectFit: "cover", flexShrink: 0 }} onError={e => { e.target.style.display = "none" }} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 11, color: C.gold, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" }}>Assalamualaikum</div>
          <h1 style={{ fontSize: 19, fontWeight: "800", color: "white", lineHeight: 1.25 }}>Masjid Parit Setongkat</h1>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", marginTop: 2 }}>{tarikhPanjang(hariISO)}</div>
        </div>
      </div>

      <div style={{ padding: "4px 16px 24px" }}>
        {ralat && <div role="alert" style={{ marginTop: 16, padding: 12, borderRadius: 12, background: C.dangerLt, color: C.danger, fontSize: 12.5 }}>Gagal memuat sebahagian data: {ralat}</div>}

        {muat ? (
          <div style={{ marginTop: 20 }}><Skeleton tinggi={110} /><Skeleton tinggi={84} /><Skeleton tinggi={96} /></div>
        ) : !kuliah ? (
          <div style={{ marginTop: 20 }}>
            <Kad>
              <div style={{ textAlign: "center", padding: "12px 4px" }}>
                <CalendarDays size={36} color={C.txtMuted} aria-hidden="true" style={{ opacity: 0.4, marginBottom: 8 }} />
                <div style={{ fontWeight: "700", fontSize: 14, color: C.txt }}>Jadual kuliah bulan ini belum dibuat</div>
                <div style={{ fontSize: 12, color: C.txtMuted, margin: "4px 0 14px" }}>Buat jadual dari templat untuk mulakan.</div>
                <button type="button" onClick={onKeKuliah} style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 18px", borderRadius: 12, border: "none", background: C.navy, color: "white", fontWeight: "700", fontSize: 13, cursor: "pointer" }}>
                  <Plus size={16} aria-hidden="true" /> Buat jadual
                </button>
              </div>
            </Kad>
          </div>
        ) : (
          <>
            <div style={label}>Kuliah seterusnya</div>
            {seterusnya ? (
              <Kad onClick={() => onBukaBulan(kuliah.rekod.id)} marginBottom={8}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 14, background: C.primaryLt, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Clock size={22} color={C.navyTxt} aria-hidden="true" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, color: C.txtMuted, fontWeight: "600" }}>{seterusnya.hari}, {tarikhPanjang(seterusnya.iso)} · {seterusnya.waktu}</div>
                    <div style={{ fontSize: 15, fontWeight: "800", color: C.txt, margin: "2px 0" }}>{seterusnya.penceramah || "Penceramah belum ditetapkan"}</div>
                    <div style={{ fontSize: 12, color: C.txtMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{seterusnya.pengisian || "Tajuk belum diisi"}</div>
                  </div>
                  <ChevronRight size={18} color={C.txtMuted} aria-hidden="true" />
                </div>
              </Kad>
            ) : (
              <Kad marginBottom={8}><div style={{ fontSize: 13, color: C.txtMuted, textAlign: "center", padding: 6 }}>Tiada lagi kuliah berjadual bulan ini.</div></Kad>
            )}
            {lain.map(s => (
              <div key={s.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 6px", fontSize: 12.5, color: C.txt, borderBottom: `1px solid ${C.border}` }}>
                <span style={{ color: C.txtMuted }}>{s.hari} {tarikhPanjang(s.iso).split(" ").slice(0, 2).join(" ")} · {s.waktu}</span>
                <span style={{ fontWeight: "700", textAlign: "right" }}>{s.penceramah || "—"}</span>
              </div>
            ))}

            <div style={label}>Bulan ini · {kuliah.rekod.label}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
              <StatKad ikon={BookOpen} nilai={`${r.tinggal}/${r.jumlahSlot}`} label="Kuliah tinggal" warna={C.navyTxt} />
              <StatKad ikon={UserX} nilai={r.perluPenceramah} label="Perlu penceramah" warna={r.perluPenceramah ? C.warning : C.green} />
              <StatKad ikon={Wallet} nilai={`RM ${r.baki}`} label="Baki agihan" warna={r.baki < 0 ? C.danger : C.green} />
            </div>
            <button type="button" onClick={() => onBukaBulan(kuliah.rekod.id)} style={{ width: "100%", minHeight: 46, marginTop: 14, borderRadius: 12, border: `1.5px solid ${C.border}`, background: "transparent", color: C.navyTxt, fontWeight: "700", fontSize: 13, cursor: "pointer" }}>
              Buka jadual {kuliah.rekod.label}
            </button>
          </>
        )}

        {!muat && (
          <>
            <div style={label}>Pegawai bertugas hari ini</div>
            <Kad padding={pegawai?.length ? 0 : 16}>
              {pegawai?.length ? pegawai.map((s, i) => (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 16px", borderTop: i ? `1px solid ${C.border}` : "none", fontSize: 13 }}>
                  <span style={{ width: 62, fontWeight: "700", color: C.navyTxt }}>{s.waktu}</span>
                  <span style={{ flex: 1, color: C.txt }}>Imam <b>{s.imam || "—"}</b></span>
                  <span style={{ color: C.txtMuted }}>Bilal <b style={{ color: C.txt }}>{s.bilal || "—"}</b></span>
                </div>
              )) : (
                <div style={{ fontSize: 13, color: C.txtMuted, textAlign: "center" }}>
                  Tiada jadual pegawai untuk hari ini.{" "}
                  <button type="button" onClick={onKePegawai} style={{ background: "none", border: "none", color: C.navyTxt, fontWeight: "700", cursor: "pointer", fontSize: 13, padding: 0 }}>Buka Jadual Pegawai</button>
                </div>
              )}
            </Kad>
          </>
        )}
      </div>
    </div>
  )
}
