import { useState } from "react"
import { Trash2 } from "lucide-react"
import { supabase } from "../../supabase.js"
import { ubahBulan } from "../../simpanBulan.js"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { labelDariBulan } from "../../biro/kosong.js"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import { BULAN_MULA_RANCANGAN, JAWATAN, TIM_ASAL, labelJawatan, ralatTukar, sesuaikanTim, tambahTukar, timBulan } from "../../biro/timPegawai.js"
import { PilihSatu } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Medan from "../../components/ui/Medan.jsx"

const bulanDepan = iso => { const [t, b] = iso.split("-").map(Number); return b === 12 ? `${t + 1}-01` : `${t}-${String(b + 1).padStart(2, "0")}` }
const lebihLewat = (a, b) => (a > b ? a : b)

/** Simpan senarai pertukaran, kemudian kemas kini jadual yang belum dikunci. Pulangkan true jika tersimpan. */
function useSimpanPertukaran() {
  const { notis } = useUi()
  return async (ubah, dari) => {
    // Baca versi terkini dahulu supaya pertukaran dari peranti lain tidak hilang
    const { data: ada, error: e0 } = await supabase.from("tetapan").select("*").maybeSingle()
    if (e0) { notis("Gagal menyimpan. Semak sambungan internet, kemudian cuba lagi."); return false }
    const baru = ubah(ada?.pertukaran_pegawai || [])
    const { error } = ada
      ? await supabase.from("tetapan").update({ pertukaran_pegawai: baru }).eq("id", true)
      : await supabase.from("tetapan").insert({ id: true, pertukaran_pegawai: baru })
    if (error) {
      notis(/column|schema cache/i.test(error.message) ? "Belum boleh disimpan. Jalankan SQL 00000016_pertukaran_pegawai.sql dahulu." : "Gagal menyimpan. Semak sambungan internet, kemudian cuba lagi.")
      return false
    }
    const { data: bulan, error: e1 } = await supabase.from("pegawai_bulan").select("id,bulan,label,data").gte("bulan", lebihLewat(dari, BULAN_MULA_RANCANGAN)).order("bulan")
    const dikunci = (bulan || []).filter(b => b.data?.dikunci)
    let gagal = !!e1
    for (const b of (bulan || []).filter(x => !x.data?.dikunci)) {
      const h = await ubahBulan("pegawai_bulan", b.id, d => sesuaikanTim(d, timBulan(baru, b.bulan)))
      if (!h.ok && h.jenis !== "tiada") gagal = true
    }
    // Jadual yang gagal dikemas kini akan disesuaikan apabila dibuka
    if (gagal) notis("Pertukaran disimpan. Buka jadual bulan itu dan tekan Simpan untuk mengemas kini namanya.")
    else if (dikunci.length) notis(`Disimpan. Jadual ${dikunci.map(b => b.label).join(", ")} sudah dikunci, jadi namanya tidak berubah.`, "ok")
    else notis("Pertukaran disimpan", "ok")
    return true
  }
}

/** Borang apabila pemegang jawatan bertukar mulai satu bulan. `orang` = baris senaraiPegawai. Bulan yang sudah dikunci tidak berubah. */
export function TukarOrang({ orang, pertukaran, onTutup, onTersimpan }) {
  const { notis } = useUi()
  const simpanSenarai = useSimpanPertukaran()
  const [nama, setNama] = useState(""), [ralat, setRalat] = useState(""), [menyimpan, setMenyimpan] = useState(false)
  const [mula, setMula] = useState(() => lebihLewat(lebihLewat(bulanDepan(sekarangMalaysia().iso), BULAN_MULA_RANCANGAN), orang.mula))
  const [pilihan, setPilihan] = useState("semua") // seorang boleh memegang giliran imam dan bilal
  const tim = timBulan(pertukaran, mula || orang.mula)
  const milik = JAWATAN.map(([k]) => k).filter(k => tim[k] === orang.nama)
  const serentak = pilihan === "semua" || !milik.includes(pilihan) ? milik : [pilihan]

  async function simpan(e) {
    e.preventDefault()
    const butiran = { serentak, nama: nama.trim().replace(/\s+/g, " "), mula }
    const sebab = (mula && !milik.length && `${orang.nama} tidak bertugas pada bulan itu.`) || ralatTukar(pertukaran, butiran)
    if (sebab) return setRalat(sebab)
    setMenyimpan(true)
    try { if (await simpanSenarai(s => tambahTukar(s, butiran), mula)) await onTersimpan(butiran.nama) }
    catch { notis("Gagal menyimpan. Semak sambungan internet, kemudian cuba lagi.") }
    finally { setMenyimpan(false) }
  }

  return (
    <Helaian atas={orang.kunci.map(labelJawatan).join(" dan ")} tajuk={`Siapa menggantikan ${orang.nama}?`} onTutup={() => !menyimpan && onTutup()}>
      <form onSubmit={simpan}>
        <Medan label="Nama magnet orang baharu" value={nama} maxLength={12} autoComplete="off" placeholder="cth. Amir" petunjuk="Nama pendek pada papan magnet dan jadual." ralat={ralat} onChange={e => { setRalat(""); setNama(e.target.value) }} />
        <Medan label="Mulai bulan" type="month" min={BULAN_MULA_RANCANGAN} value={mula} petunjuk="Nama dalam jadual bulan itu dan seterusnya ditukar, kecuali yang sudah dikunci." onChange={e => { setRalat(""); setMula(e.target.value) }} />
        {milik.length > 1 && <div style={{ marginBottom: 14 }}><PilihSatu label="Jawatan yang bertukar" pilihan={[...milik.map(k => [k, labelJawatan(k)]), ["semua", "Semua"]]} nilai={pilihan} onUbah={setPilihan} /></div>}
        <Butang type="submit" disabled={menyimpan}>{menyimpan ? "Menyimpan…" : "Simpan pertukaran"}</Butang>
      </form>
    </Helaian>
  )
}

/** Borang apabila bendahari bertukar. Baris pautan yang sama diberi nama dan token baharu serentak, jadi pautan dan PIN lama terus mati. `pautan` = baris akses_portal. */
export function TukarBendahari({ pautan, onTutup, onTersimpan }) {
  const { notis } = useUi()
  const [nama, setNama] = useState(""), [ralat, setRalat] = useState(""), [menyimpan, setMenyimpan] = useState(false)

  async function simpan(e) {
    e.preventDefault()
    const baharu = nama.trim().replace(/\s+/g, " ")
    if (!baharu) return setRalat("Masukkan nama bendahari baharu.")
    if (baharu.toLowerCase() === pautan.nama.toLowerCase()) return setRalat("Nama ini sama dengan bendahari sekarang.")
    setMenyimpan(true)
    const { error } = await supabase.from("akses_portal").update({ nama: baharu, token: crypto.randomUUID(), pin_hash: null, cuba_gagal: 0, terakhir_guna: null })
      .eq("id", pautan.id).eq("token", pautan.token).select("id").single()
    if (error) notis("Bendahari tidak dapat ditukar. Semak sambungan internet, kemudian cuba lagi.")
    else { notis(`Bendahari ditukar kepada ${baharu}. Pautan lama tidak lagi berfungsi.`, "ok"); await onTersimpan(baharu) }
    setMenyimpan(false)
  }
  return (
    <Helaian atas="Bendahari" tajuk={pautan.nama === "Bendahari" ? "Siapa bendahari baharu?" : `Siapa menggantikan ${pautan.nama}?`} onTutup={() => !menyimpan && onTutup()}>
      <form onSubmit={simpan}>
        <Medan label="Nama sebenar dan sapaan" value={nama} maxLength={60} autoComplete="off" placeholder="cth. Tuan Haji Rahman" ralat={ralat} petunjuk="Sebaik disimpan, pautan dan PIN bendahari lama tidak lagi berfungsi, dan pautan baharu dicipta." onChange={e => { setRalat(""); setNama(e.target.value) }} />
        <Butang type="submit" disabled={menyimpan}>{menyimpan ? "Menyimpan…" : "Tukar bendahari"}</Butang>
      </form>
    </Helaian>
  )
}

/** Pertukaran yang pernah disimpan, terbaharu dahulu, dengan butang untuk membatalkannya. */
export function SejarahPertukaran({ tajuk, pertukaran, onUbah }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const simpanSenarai = useSimpanPertukaran()
  const [menyimpan, setMenyimpan] = useState(false)
  const sebelum = x => timBulan(pertukaran.filter(y => y.mula < x.mula), x.mula)[x.jawatan] || TIM_ASAL[x.jawatan]
  const susun = pertukaran.filter(x => !x.ejaan).sort((a, b) => b.mula.localeCompare(a.mula))

  async function buang(x) {
    if (menyimpan || !(await sahkan({ tajuk: "Batalkan pertukaran?", mesej: `${labelJawatan(x.jawatan)} mulai ${labelDariBulan(x.mula)} kembali kepada ${sebelum(x)}. Jadual yang sudah dikunci tidak berubah.`, labelYa: "Batalkan pertukaran", bahaya: true }))) return
    setMenyimpan(true)
    try { if (await simpanSenarai(s => s.filter(y => !(y.jawatan === x.jawatan && y.mula === x.mula)), x.mula)) await onUbah() }
    catch { notis("Gagal menyimpan. Semak sambungan internet, kemudian cuba lagi.") }
    finally { setMenyimpan(false) }
  }

  if (!susun.length) return null
  return <>
    <h2 style={tajuk}>Pertukaran</h2>
    <Kumpulan>
      {susun.map(x => (
        <div key={x.jawatan + x.mula} style={{ minHeight: 64, display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
          <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.35 }}>{x.nama} menggantikan {sebelum(x)}</span>
            <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted }}>{labelJawatan(x.jawatan)}, mulai {labelDariBulan(x.mula)}</span>
          </span>
          <button type="button" disabled={menyimpan} onClick={() => buang(x)} aria-label={`Batalkan pertukaran ${labelJawatan(x.jawatan)}, ${labelDariBulan(x.mula)}`} style={{ width: 48, height: 48, flexShrink: 0, border: "none", borderRadius: 24, background: "none", color: C.danger, cursor: "pointer", display: "grid", placeItems: "center" }}><Trash2 size={20} aria-hidden="true" /></button>
        </div>
      ))}
    </Kumpulan>
  </>
}
