import { useCallback, useEffect, useState } from "react"
import { Trash2 } from "lucide-react"
import { supabase } from "../../supabase.js"
import { ubahBulan } from "../../simpanBulan.js"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import { labelDariBulan } from "../../biro/kosong.js"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import { BULAN_MULA_RANCANGAN, JAWATAN, TIM_ASAL, labelJawatan, ralatTukar, sesuaikanTim, tambahTukar, timBulan } from "../../biro/timPegawai.js"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { BarisPilih, Tanda } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import { PilNama } from "./NamaPegawai.jsx"

const bulanDepan = iso => { const [t, b] = iso.split("-").map(Number); return b === 12 ? `${t + 1}-01` : `${t}-${String(b + 1).padStart(2, "0")}` }
const lebihLewat = (a, b) => (a > b ? a : b)
const perananJawatan = k => k.replace(/\d$/, "")

/** Tetapan: siapa memegang setiap jawatan, dan mulai bulan mana. Bulan yang sudah dikunci tidak berubah. */
export default function TimPegawai({ onPulang }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const [senarai, setSenarai] = useState(null) // pertukaran tersimpan; null = sedang dimuat
  const [ralat, setRalat] = useState("")
  const [borang, setBorang] = useState(null)   // { jawatan, nama, mula, kembar }
  const [ralatBorang, setRalatBorang] = useState("")
  const [menyimpan, setMenyimpan] = useState(false)
  useKembaliSistem(true, onPulang)

  const kini = lebihLewat(sekarangMalaysia().iso.slice(0, 7), BULAN_MULA_RANCANGAN)
  const tim = timBulan(senarai, kini)

  const muat = useCallback(async () => {
    const { data, error } = await supabase.from("tetapan").select("pertukaran_pegawai").maybeSingle()
    if (error && !/column|schema cache/i.test(error.message)) return setRalat("Senarai pegawai tidak dapat dimuat. Semak sambungan internet, kemudian cuba lagi.")
    setRalat("")
    setSenarai(data?.pertukaran_pegawai || [])
  }, [])
  useEffect(() => { const t = setTimeout(muat, 0); return () => clearTimeout(t) }, [muat])

  /** Jawatan lain yang dipegang orang yang sama pada bulan itu (cth. Imam 3 dan Bilal 3). */
  const kembar = b => { const t = timBulan(senarai, b.mula || kini); return JAWATAN.map(([k]) => k).find(k => k !== b.jawatan && t[k] === t[b.jawatan]) }

  /** Simpan senarai, kemudian kemas kini jadual yang belum dikunci. Pulangkan true jika tersimpan. */
  async function simpanSenarai(ubah, dari) {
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
    setSenarai(baru)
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

  async function simpan() {
    const kedua = borang.kembar && kembar(borang)
    const butiran = { serentak: [borang.jawatan, ...(kedua ? [kedua] : [])], nama: borang.nama.trim().replace(/\s+/g, " "), mula: borang.mula }
    const sebab = ralatTukar(senarai, butiran)
    if (sebab) return setRalatBorang(sebab)
    setMenyimpan(true)
    try { if (await simpanSenarai(s => tambahTukar(s, butiran), butiran.mula)) setBorang(null) }
    catch { notis("Gagal menyimpan. Semak sambungan internet, kemudian cuba lagi.") }
    finally { setMenyimpan(false) }
  }

  async function buang(x) {
    if (menyimpan || !(await sahkan({ tajuk: "Batalkan pertukaran?", mesej: `${labelJawatan(x.jawatan)} mulai ${labelDariBulan(x.mula)} kembali kepada ${sebelum(x)}. Jadual yang sudah dikunci tidak berubah.`, labelYa: "Batalkan pertukaran", bahaya: true }))) return
    setMenyimpan(true)
    try { await simpanSenarai(s => s.filter(y => !(y.jawatan === x.jawatan && y.mula === x.mula)), x.mula) }
    catch { notis("Gagal menyimpan. Semak sambungan internet, kemudian cuba lagi.") }
    finally { setMenyimpan(false) }
  }

  const sebelum = x => timBulan((senarai || []).filter(y => y.mula < x.mula), x.mula)[x.jawatan] || TIM_ASAL[x.jawatan]
  const buka = k => { setRalatBorang(""); setBorang({ jawatan: k, nama: "", mula: lebihLewat(bulanDepan(sekarangMalaysia().iso), BULAN_MULA_RANCANGAN), kembar: true }) }
  const ubah = patch => { setRalatBorang(""); setBorang(b => ({ ...b, ...patch })) }

  const h2 = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "26px 0 8px" }
  const nota = { margin: "0 0 14px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  const susun = (senarai || []).filter(x => !x.ejaan).sort((a, b) => b.mula.localeCompare(a.mula))
  const lain = borang && kembar(borang), pemegang = borang && timBulan(senarai, borang.mula || kini)[borang.jawatan]
  return (
    <div>
      <BarTajuk tajuk="Pegawai bertugas" sub={labelDariBulan(kini)} onKembali={onPulang} />
      {ralat ? <div style={{ padding: "8px 20px" }}><p role="alert" style={nota}>{ralat}</p><Butang onClick={muat}>Cuba lagi</Butang></div> : !senarai ? <SkeSenarai bilangan={6} /> : (
        <div style={{ padding: "4px 20px 32px" }}>
          <p style={nota}>Tekan jawatan apabila pemegangnya bertukar. Jadual bulan lama kekal dengan nama lama. Untuk menukar ejaan nama orang yang sama, buka Pautan pegawai dan AJK.</p>
          <Kumpulan>
            {JAWATAN.map(([k, l]) => (
              <BarisPilih key={k} onClick={() => buka(k)} aria-label={`Tukar ${l}, sekarang ${tim[k]}`} tajuk={l}
                kanan={<PilNama nama={tim[k]} peranan={perananJawatan(k)} tim={tim} style={{ flex: "0 0 128px", textAlign: "center" }} />} />
            ))}
          </Kumpulan>

          {susun.length > 0 && <>
            <h2 style={h2}>Pertukaran</h2>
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
          </>}
        </div>
      )}

      {borang && (
        <Helaian atas={labelJawatan(borang.jawatan)} tajuk={`Ganti ${pemegang}`} onTutup={() => !menyimpan && setBorang(null)}>
          <form onSubmit={e => { e.preventDefault(); simpan() }}>
            <Medan label="Nama baharu" value={borang.nama} maxLength={12} autoComplete="off" placeholder="cth: Amir" petunjuk="Nama panggilan yang pendek, supaya muat dalam kotak papan." ralat={ralatBorang} onChange={e => ubah({ nama: e.target.value })} />
            <Medan label="Mulai bulan" type="month" min={BULAN_MULA_RANCANGAN} value={borang.mula} petunjuk="Nama dalam jadual bulan itu dan seterusnya ditukar, kecuali yang sudah dikunci." onChange={e => ubah({ mula: e.target.value })} />
            {lain && <div style={{ marginBottom: 12 }}><Tanda label={`Tukar juga sebagai ${labelJawatan(lain)}, yang turut dipegang ${pemegang}`} nilai={borang.kembar} onUbah={v => ubah({ kembar: v })} /></div>}
            <Butang type="submit" disabled={menyimpan}>{menyimpan ? "Menyimpan…" : "Simpan pertukaran"}</Butang>
          </form>
        </Helaian>
      )}
    </div>
  )
}
