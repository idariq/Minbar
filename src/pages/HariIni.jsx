import { useCallback, useEffect, useRef, useState } from "react"
import { CalendarDays, Check, ChevronRight, Image, MessageCircle, Plus, UserX, Wallet } from "lucide-react"
import { supabase } from "../supabase.js"
import { ubahBulan } from "../simpanBulan.js"
import { useTheme } from "../context/ThemeContext.jsx"
import { useUi } from "../context/UiContext.jsx"
import { useKembaliSistem } from "../hooks/useKembaliSistem.js"
import { Ske } from "../components/ui/Ske.jsx"
import Butang from "../components/ui/Butang.jsx"
import HelaianSlot from "../biro/views/HelaianSlot.jsx"
import PratontonPoster from "../biro/views/PratontonPoster.jsx"
import { janaPosterId } from "../biro/jana/poster.js"
import { PROGRAM_MASA_DEFAULT, WAKTU_MASA_DEFAULT } from "../biro/konstanta.js"
import { getNamaProgram } from "../biro/program.js"
import { formatTarikh } from "../biro/tarikh.js"
import { masaSlot, pengisianSlot, terapHadirAuto, terapStatus } from "../biro/slot.js"
import { segerakBakiLalu } from "../biro/bakiBulan.js"
import { kelasPegawai, sekarangMalaysia } from "../biro/waktuSolat.js"
import { pegawaiHariIni, perluPenceramah, ringkasWang, susunHariIni, tambahHari, tarikhPanjang } from "../biro/ringkasan.js"

const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"]
/** Penceramah sebenar: pengganti jika slot berstatus Ganti dan namanya sudah dipilih. */
const namaSebenar = s => (s.status === "Ganti" && s.ganti ? s.ganti : s.penceramah)
const hariDari = iso => HARI[new Date(iso + "T00:00:00Z").getUTCDay()]

/** Masa waktu/program: tetapan dikongsi (DB) → salinan peranti → lalai. */
async function muatMasa() {
  const { data } = await supabase.from("tetapan").select("masa_waktu,masa_program").maybeSingle()
  const lokal = kunci => { try { return JSON.parse(localStorage.getItem(kunci)) } catch { return null } }
  return {
    masaWaktu: { ...WAKTU_MASA_DEFAULT, ...(data?.masa_waktu || lokal("alc_biro_masa_waktu")) },
    masaProgram: { ...PROGRAM_MASA_DEFAULT, ...(data?.masa_program || lokal("alc_biro_masa_program")) },
  }
}

/** Halaman Hari Ini: kuliah seterusnya, rekod kehadiran semalam/hari ini, esok, pegawai bertugas dan wang. */
export default function HariIni({ daftarPenjaga, onBukaBulan, onKeKuliah, onKePegawai }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [muat, setMuat] = useState(true)
  const [ralat, setRalat] = useState("")
  const [kini, setKini] = useState(sekarangMalaysia)
  const [bulanList, setBulanList] = useState([]) // hingga 3 bulan: bulan esok, bulan ini, bulan lepas
  const [penceramah, setPenceramah] = useState([])
  const [masa, setMasa] = useState({ masaWaktu: WAKTU_MASA_DEFAULT, masaProgram: PROGRAM_MASA_DEFAULT })
  const [pegawai, setPegawai] = useState(null)
  const [pilih, setPilih] = useState(null) // { rekodId, slotId } slot dalam helaian
  const [poster, setPoster] = useState(null)
  const [menjana, setMenjana] = useState(false)
  const antri = useRef(Promise.resolve()) // simpanan dibuat satu demi satu ikut turutan ketukan
  const tertunggak = useRef(0)

  const hariISO = kini.iso, bulan = hariISO.slice(0, 7)
  const aktif = penceramah.filter(p => p.aktif)

  const muatData = useCallback(async () => {
    const k = sekarangMalaysia()
    const bulanIni = k.iso.slice(0, 7), bulanEsok = tambahHari(k.iso, 1).slice(0, 7), bulanSemalam = tambahHari(k.iso, -1).slice(0, 7)
    const [b, g, p, m] = await Promise.all([
      supabase.from("biro_bulan").select("id,bulan,label,data").lte("bulan", bulanEsok).order("bulan", { ascending: false }).limit(3),
      supabase.from("biro_penceramah").select("*").order("nama"),
      supabase.from("pegawai_bulan").select("data").eq("bulan", bulanIni).maybeSingle(),
      muatMasa(),
    ])
    const guru = g.data || []
    const guruAktif = guru.filter(x => x.aktif)
    const senarai = b.data || []
    // Hadir automatik (peraturan sama dengan skrin bulan) supaya rekod semalam lengkap tanpa membuka bulan itu
    const tandaAuto = r => d => terapHadirAuto(d, r.bulan, s => masaSlot(s, { data: d, pengisian: pengisianSlot(s, guruAktif), ...m }), k) > 0
    if (!g.error) for (const r of senarai) {
      if ((r.bulan !== bulanIni && r.bulan !== bulanSemalam) || !tandaAuto(r)(structuredClone(r.data))) continue
      const h = await ubahBulan("biro_bulan", r.id, tandaAuto(r))
      if (h.ok) r.data = h.rekod.data
    }
    return { k, m, guru, senarai, pegawai: p.data ? pegawaiHariIni(p.data.data, k.iso) : null, ralat: (b.error || g.error || p.error)?.message || "" }
  }, [])

  const terapkan = useCallback(h => {
    setKini(h.k); setMasa(h.m); setPenceramah(h.guru); setBulanList(h.senarai); setPegawai(h.pegawai); setRalat(h.ralat); setMuat(false)
  }, [])

  // Muat pada mulanya, dan semula bila aplikasi dibuka kembali (tarikh mungkin sudah bertukar)
  useEffect(() => {
    let batal = false, terakhir = 0
    const jalan = () => {
      terakhir = Date.now()
      antri.current.then(muatData).then(h => { if (!batal && !tertunggak.current) terapkan(h) })
        .catch(e => { if (!batal) { setRalat(e?.message || "Sambungan bermasalah."); setMuat(false) } })
    }
    const nampak = () => { if (document.visibilityState === "visible" && Date.now() - terakhir > 60_000) jalan() }
    jalan()
    document.addEventListener("visibilitychange", nampak)
    return () => { batal = true; document.removeEventListener("visibilitychange", nampak) }
  }, [muatData, terapkan])

  // Tukar tab: tunggu simpanan siap supaya skrin bulan memuat versi terkini
  useEffect(() => {
    daftarPenjaga?.(() => antri.current)
    return () => daftarPenjaga?.(null)
  }, [daftarPenjaga])
  useKembaliSistem(!!poster, () => setPoster(null))

  /** Ubah satu slot: papar terus, simpan di belakang. Gagal → muat semula data sebenar. */
  function ubahSlot(rekodId, slotId, fn) {
    const ubah = d => {
      const s = (d.minggu || []).flatMap(x => x.slots || []).find(x => x.id === slotId)
      if (!s) return false
      fn(s)
      return true
    }
    setBulanList(l => l.map(r => { if (r.id !== rekodId) return r; const data = structuredClone(r.data); ubah(data); return { ...r, data } }))
    tertunggak.current++
    antri.current = antri.current.then(async () => {
      const h = await ubahBulan("biro_bulan", rekodId, ubah).catch(e => ({ ok: false, mesej: e?.message }))
      tertunggak.current--
      if (h.ok) return
      notis("Rekod tidak dapat disimpan. Semak sambungan internet, kemudian cuba lagi.")
      await muatData().then(terapkan).catch(() => {})
    })
  }

  async function bukaBulan(id, sasaran) {
    await antri.current
    onBukaBulan(id, sasaran)
  }

  const butiran = x => {
    const { slot } = x
    const pengisian = pengisianSlot(slot, aktif)
    const nama = namaSebenar(slot)
    const majlis = kelasPegawai(slot) || slot.programRasmi
    return {
      pengisian,
      tajuk: majlis ? getNamaProgram(slot) : nama || "Belum ada penceramah",
      sub: majlis ? nama : pengisian || getNamaProgram(slot),
    }
  }

  async function janaPoster(x) {
    if (menjana) return
    setMenjana(true)
    try {
      const rekod = bulanList.find(r => r.id === x.rekodId)
      const pengisian = pengisianSlot(x.slot, aktif) // tajuk asal kekal walaupun penceramah diganti
      const getPengisian = () => pengisian
      const getMasaSlot = s => masaSlot(s, { data: rekod.data, pengisian: getPengisian(s), ...masa })
      await janaPosterId({ bulanAktif: rekod, data: rekod.data, getMasaSlot, getPengisian, semPenceramah: penceramah, setPratontonPoster: setPoster }, { ...x.slot, penceramah: namaSebenar(x.slot) }, x.mIdx + 1)
    } catch (e) {
      notis("Poster gagal dijana: " + (e?.message || "cuba lagi."))
    } finally {
      setMenjana(false)
    }
  }

  function hantarWhatsApp(x) {
    const { slot } = x
    const rekod = bulanList.find(r => r.id === x.rekodId)
    const b = butiran(x)
    const nama = namaSebenar(slot)
    const teks = [
      `*${getNamaProgram(slot)}*${slot.status === "Tangguh" ? " (DITANGGUHKAN)" : ""}`,
      `${hariDari(x.iso)}, ${tarikhPanjang(x.iso)}`,
      masaSlot(slot, { data: rekod.data, pengisian: b.pengisian, ...masa }) || slot.waktu,
      "", nama, b.pengisian, "", rekod.data.masjid || "Masjid Parit Setongkat",
    ].filter((t, i, a) => t || (t === "" && a[i - 1])).join("\n")
    window.open(`https://wa.me/?text=${encodeURIComponent(teks)}`, "_blank", "noopener")
  }

  const rekodIni = bulanList.find(r => r.bulan === bulan)
  const { utama, hariIni, semalam, esok } = susunHariIni(bulanList.filter(r => r.bulan >= tambahHari(hariISO, -1).slice(0, 7)), kini)
  const lepas = bulanList.find(r => r.bulan < bulan)
  const wang = rekodIni && ringkasWang(segerakBakiLalu(rekodIni.data, lepas), bulan)
  const kosong = rekodIni ? perluPenceramah(rekodIni.data, bulan, hariISO) : 0
  // Poster hanya untuk penceramah bergambar (syarat sama dengan skrin bulan)
  const adaPoster = x => !x.slot.programRasmi && x.slot.status !== "Tangguh" && !!penceramah.find(p => p.nama === namaSebenar(x.slot))?.gambar_url

  const rekodPilih = pilih && bulanList.find(r => r.id === pilih.rekodId)
  const dipilih = rekodPilih && susunSatu(rekodPilih, pilih)

  const bila = x => {
    const malam = ["Maghrib", "Isyak"].includes(x.slot.waktu)
    if (x.iso === hariISO) return `${malam ? "Malam ini" : "Hari ini"}, ${x.slot.waktu}`
    if (x.iso === tambahHari(hariISO, 1)) return `Esok, ${x.slot.waktu}`
    return [...new Set([`${hariDari(x.iso)} ${formatTarikh(x.iso)}`, x.slot.waktu])].join(", ")
  }
  const buka = x => setPilih({ rekodId: x.rekodId, slotId: x.slot.id, mIdx: x.mIdx, iso: x.iso })

  const tajukSeksyen = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, marginBottom: 8 }
  const barisWang = { width: "100%", minHeight: 58, display: "flex", alignItems: "center", gap: 12, padding: "10px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", fontSize: 16, textAlign: "left", cursor: "pointer" }
  const butangUtama = { flex: 1, minHeight: 50, borderRadius: 16, border: "none", background: "white", color: C.navy, fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }

  const senarai = (tajuk, item, nota) => item.length > 0 && (
    <section>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
        <h2 style={tajukSeksyen}>{tajuk}</h2>
        {nota && <span style={{ fontSize: 14, color: C.txtMuted, textAlign: "right" }}>{nota}</span>}
      </div>
      {item.map(x => <BarisKuliah key={x.slot.id} slot={x.slot} {...butiran(x)} onClick={() => buka(x)} />)}
    </section>
  )

  return (
    <div style={{ padding: "22px 20px 28px", display: "flex", flexDirection: "column", gap: 24 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: 27, fontWeight: "800", lineHeight: 1.15, letterSpacing: "-0.02em", color: C.txt }}>{hariDari(hariISO)},<br />{tarikhPanjang(hariISO).split(" ").slice(0, 2).join(" ")}</h1>
          <div style={{ fontSize: 14, color: C.txtMuted, marginTop: 5 }}>Masjid Parit Setongkat</div>
        </div>
        <img src="/logo-masjid.jpg" alt="" style={{ width: 52, height: 52, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} onError={e => { e.target.style.display = "none" }} />
      </header>

      {ralat && <div role="alert" style={{ padding: 14, borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 14 }}>Gagal memuat sebahagian data: {ralat}</div>}

      {muat ? <div><Ske tinggi={190} jejari={24} style={{ marginBottom: 22 }} /><Ske tinggi={84} jejari={16} style={{ marginBottom: 14 }} /><Ske tinggi={84} jejari={16} /></div> : (
        <>
          {utama ? (
            <section aria-label="Kuliah seterusnya" style={{ position: "relative", overflow: "hidden", background: C.navy, color: "white", borderRadius: 24, padding: 20, display: "flex", flexDirection: "column", gap: 18 }}>
              <svg width="190" height="230" viewBox="0 0 190 230" aria-hidden="true" style={{ position: "absolute", right: -34, top: -6 }}>
                <path d="M10 230V112C10 66 62 52 95 14c33 38 85 52 85 98v118" fill="white" opacity="0.06" />
                <path d="M42 230V126c0-32 32-44 53-70 21 26 53 38 53 70v104" fill="white" opacity="0.06" />
              </svg>
              <button type="button" onClick={() => buka(utama)} style={{ position: "relative", background: "none", border: "none", padding: 0, color: "inherit", fontFamily: "inherit", textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 15, fontWeight: "700", color: "#f0cf62" }}>{bila(utama)}</span>
                <span style={{ fontSize: 23, fontWeight: "800", lineHeight: 1.25, overflowWrap: "anywhere" }}>{butiran(utama).tajuk}</span>
                <span style={{ fontSize: 16, lineHeight: 1.4, color: "rgba(255,255,255,0.85)" }}>{butiran(utama).sub}</span>
              </button>
              <div style={{ position: "relative", display: "flex", gap: 10 }}>
                {adaPoster(utama) && <button type="button" onClick={() => janaPoster(utama)} disabled={menjana} style={{ ...butangUtama, opacity: menjana ? 0.7 : 1 }}><Image size={20} aria-hidden="true" /> {menjana ? "Menjana…" : "Poster"}</button>}
                <button type="button" onClick={() => hantarWhatsApp(utama)} style={butangUtama}><MessageCircle size={20} aria-hidden="true" /> WhatsApp</button>
              </div>
            </section>
          ) : (rekodIni && <div style={{ fontSize: 16, color: C.txtMuted }}>Tiada lagi kuliah berjadual bulan ini.</div>)}

          {!rekodIni && !ralat && (
            <section style={{ textAlign: "center", padding: "20px 16px", borderRadius: 24, background: C.card, border: `1px solid ${C.border}` }}>
              <CalendarDays size={36} color={C.txtMuted} aria-hidden="true" />
              <div style={{ fontSize: 17, fontWeight: "700", margin: "8px 0 4px", color: C.txt }}>Jadual kuliah bulan ini belum dibuat</div>
              <div style={{ fontSize: 15, color: C.txtMuted, marginBottom: 14 }}>Buat jadual daripada templat untuk mula.</div>
              <Butang ikon={Plus} onClick={onKeKuliah} style={{ fontSize: 16, minHeight: 50 }}>Buat jadual</Butang>
            </section>
          )}

          {senarai("Hari ini", hariIni)}
          {senarai("Semalam", semalam, "Tekan jika tidak hadir")}
          {senarai("Esok", esok)}

          <section>
            <h2 style={tajukSeksyen}>Imam dan bilal hari ini</h2>
            {pegawai?.length ? pegawai.map(s => (
              <div key={s.id} style={{ display: "flex", gap: 12, borderTop: `1px solid ${C.border}`, padding: "12px 0", fontSize: 15, color: C.txt }}>
                <span style={{ width: 66, flexShrink: 0, fontWeight: "700", color: C.navyTxt }}>{s.waktu}</span>
                <span style={{ flex: 1, minWidth: 0, fontWeight: "600" }}><span className="sr-only">Imam </span>{s.imam || "—"}</span>
                <span style={{ flex: 1, minWidth: 0, color: C.txtMuted }}><span className="sr-only">Bilal </span>{s.bilal || "—"}</span>
              </div>
            )) : (
              <button type="button" onClick={onKePegawai} style={barisWang}>
                <span style={{ flex: 1 }}><span style={{ display: "block", fontWeight: "600" }}>Belum ada jadual pegawai</span><span style={{ fontSize: 14, color: C.txtMuted }}>Buka tab Pegawai untuk isi</span></span>
                <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
              </button>
            )}
          </section>

          {rekodIni && (
            <section>
              <h2 style={tajukSeksyen}>{rekodIni.label}</h2>
              <button type="button" onClick={() => bukaBulan(rekodIni.id, { tab: "kewangan" })} style={barisWang}>
                <Wallet size={22} color={C.navyTxt} aria-hidden="true" />
                <span style={{ flex: 1, minWidth: 0, fontWeight: "600" }}>{wang.label}</span>
                <span style={{ fontWeight: "800", whiteSpace: "nowrap", color: wang.jenis === "tuntutan" || wang.jumlah < 0 ? C.amber : C.txt }}>{wang.jumlah < 0 ? "−" : ""}RM {Math.abs(wang.jumlah)}</span>
                <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
              </button>
              {kosong > 0 && (
                <button type="button" onClick={() => bukaBulan(rekodIni.id)} style={barisWang}>
                  <UserX size={22} color={C.amber} aria-hidden="true" />
                  <span style={{ flex: 1, fontWeight: "600" }}>{kosong} kuliah belum ada penceramah</span>
                  <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
                </button>
              )}
              <button type="button" onClick={() => bukaBulan(rekodIni.id)} style={barisWang}>
                <CalendarDays size={22} color={C.navyTxt} aria-hidden="true" />
                <span style={{ flex: 1, fontWeight: "600" }}>Jadual sebulan</span>
                <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
              </button>
            </section>
          )}
        </>
      )}

      {dipilih && (
        <HelaianSlot slot={dipilih.slot} data={rekodPilih.data} tajuk={butiran(dipilih).tajuk} sub={butiran(dipilih).sub}
          atas={[...new Set([hariDari(dipilih.iso), formatTarikh(dipilih.iso), dipilih.slot.waktu])].join(", ")}
          penceramahList={aktif.filter(p => p.nama !== dipilih.slot.penceramah)} posterSedia={!menjana}
          onStatus={v => ubahSlot(pilih.rekodId, pilih.slotId, s => { terapStatus(s, v) })}
          onGanti={v => ubahSlot(pilih.rekodId, pilih.slotId, s => { s.ganti = v })}
          onPoster={adaPoster(dipilih) ? () => janaPoster(dipilih) : null}
          onWhatsApp={() => hantarWhatsApp(dipilih)}
          onUbah={() => bukaBulan(pilih.rekodId, { slotId: pilih.slotId })}
          onTutup={() => setPilih(null)} />
      )}
      <PratontonPoster poster={poster} onTutup={() => setPoster(null)} />
    </div>
  )
}

/** Slot terkini bagi pilihan helaian (dibaca semula setiap render supaya status sentiasa betul). */
function susunSatu(rekod, pilih) {
  const slot = rekod.data.minggu?.[pilih.mIdx]?.slots?.find(s => s.id === pilih.slotId)
  return slot ? { slot, rekodId: rekod.id, mIdx: pilih.mIdx, iso: pilih.iso } : null
}

/** Satu baris kuliah: waktu, nama, pengisian dan status. */
function BarisKuliah({ slot, tajuk, sub, onClick }) {
  const { C } = useTheme()
  return (
    <button type="button" onClick={onClick} style={{ width: "100%", minHeight: 68, padding: "12px 0", display: "flex", alignItems: "center", gap: 12, border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
      <span style={{ width: 66, flexShrink: 0, fontSize: 15, fontWeight: "700", color: C.navyTxt }}>{slot.waktu}</span>
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3 }}>{tajuk}</span>
        {sub && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{sub}</span>}
        {slot.muslimat && <span style={{ display: "block", fontSize: 14, fontWeight: "600", color: C.purple, marginTop: 2 }}>Kuliah Muslimat</span>}
      </span>
      {slot.status === "Hadir" ? <Check size={22} strokeWidth={2.6} color={C.greenTxt} role="img" aria-label="Hadir" style={{ flexShrink: 0 }} />
        : slot.status ? <span style={{ fontSize: 13, fontWeight: "700", padding: "4px 10px", borderRadius: 12, background: C.warningLt, color: C.warningTxt, flexShrink: 0 }}>{slot.status}</span>
          : <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />}
    </button>
  )
}
