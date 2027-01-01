import { useState } from "react"
import { ArrowLeftRight, ArrowRight, ChevronRight, UserX } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { ronaPegawai } from "../../biro/magnet.js"
import { NAMA_WAKTU, PERANAN, diganti, gantiAuto, jenisGanti, pilihanGanti, semuaPegawai, semuaSlot } from "../../biro/pegawai.js"
import { hariDari, tarikhPenuh } from "../../biro/tarikh.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { ayatWaktu } from "../../biro/tugasSaya.js"
import { hariBoleh, tukarBertindih } from "../../biro/tukarTugas.js"
import { pasangan } from "../../biro/ubahTugas.js"
import { PilihSatu } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { LencanaWaktu, PetakIkon } from "../../components/ui/Kumpulan.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import IkonPegawai from "./IkonPegawai.jsx"
import { PilihNama } from "./NamaPegawai.jsx"

const RALAT = {
  berubah: "Jadual ini baru sahaja berubah, jadi perubahan belum disimpan. Tutup, kemudian semak semula.",
  gagal: "Belum disimpan. Semak sambungan internet, kemudian tekan Simpan sekali lagi.",
}
const SINGKAT = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]
const label = Object.fromEntries(PERANAN)
const nota = { margin: 0, padding: "10px 12px", borderRadius: 14, fontSize: 15, lineHeight: 1.45 }

/** Ruang kerja satu hari dalam jadual yang sudah dikunci. Dibuka dengan menekan satu nama (`peranan`, `id`) atau satu tarikh sahaja.
 *  Jadual sebenar tidak berubah sehingga Simpan. `onSimpan({ jenis: "ganti", peranan, ubah } | { jenis: "tukar", peranan, a, b, slotA, slotB })`
 *  memulangkan "ok", "berubah" atau "gagal"; jika bukan "ok", ruang ini kekal terbuka. `onTutup(perluMuat)`. */
export default function UbahTugas({ data, tarikh, peranan: perananMula, id, onSimpan, onTutup }) {
  const { C } = useTheme()
  const { sahkan } = useUi()
  const tim = timData(data), sehari = semuaSlot(data).filter(s => s.tarikh === tarikh).sort((a, b) => NAMA_WAKTU.indexOf(a.waktu) - NAMA_WAKTU.indexOf(b.waktu))
  const ditekan = sehari.find(s => s.id === id)
  const [p, setP] = useState(perananMula || "imam")
  const asal = s => s[`${p}Asal`]
  const nama = ditekan && asal(ditekan) // orang yang ditekan; kosong jika tarikh sahaja yang ditekan
  const [cara, setCara] = useState(ditekan && diganti(ditekan, p) ? "ganti" : null)
  const [isi, setIsi] = useState({}) // penggantian: id waktu → nama baharu
  const [a, setA] = useState(""), [b, setB] = useState(""), [hariB, setHariB] = useState("") // tukar hari
  const [pilih, setPilih] = useState([[], []]) // waktu yang ditukar: [hari a, hari b]
  const [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState("")

  const kini = s => isi[s.id] ?? s[p]
  const ubah = sehari.filter(s => kini(s) !== s[p]).map(s => ({ id: s.id, dulu: s[p], nama: kini(s) }))
  const adaUbah = cara === "ganti" ? ubah.length > 0 : cara === "tukar" && !!hariB
  const bolehTukar = [...new Set(sehari.map(asal))].filter(n => (!nama || n === nama) && giliran(tim, p).includes(n) && hariBoleh(data, p, n).some(h => h.tarikh === tarikh))

  async function tutup() {
    if (sibuk) return false
    if (adaUbah && ralat !== RALAT.berubah && !(await sahkan({ tajuk: "Buang perubahan ini?", mesej: "Perubahan ini belum disimpan.", labelYa: "Buang", labelBatal: "Teruskan", bahaya: true }))) return false
    onTutup(ralat === RALAT.berubah)
  }
  async function simpan(x) {
    setSibuk(true); setRalat("")
    const status = await onSimpan({ peranan: p, ...x })
    if (status === "ok") return
    setSibuk(false)
    setRalat(RALAT[status] || RALAT.gagal)
  }
  const kembali = () => {
    setRalat("")
    if (hariB) return setHariB("")
    setCara(null); setIsi({}); setB("")
  }

  const hariTarikh = `${hariDari(tarikh)}, ${tarikhPenuh(tarikh)}`
  const kaki = (sedia, x) => <>
    {ralat && <p role="alert" style={{ ...nota, background: C.dangerLt, color: C.danger }}>{ralat}</p>}
    <div style={{ display: "flex", gap: 10 }}>
      <Butang varian="sekunder" disabled={sibuk} onClick={kembali} style={{ flex: "0 1 40%" }}>Kembali</Butang>
      {x && <Butang disabled={!sedia || sibuk || ralat === RALAT.berubah} onClick={() => simpan(x)}>{sibuk ? "Menyimpan…" : "Simpan"}</Butang>}
    </div>
  </>

  // ── PILIH TINDAKAN ──
  if (!cara) {
    const tindakan = (ikon, rona, tajuk, sub, klik) => (
      <button key={tajuk} type="button" onClick={klik} style={{ width: "100%", minHeight: 76, display: "flex", alignItems: "center", gap: 12, padding: "12px 12px", borderRadius: 18, border: `1.5px solid ${C.border}`, background: C.card, color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
        <PetakIkon ikon={ikon} rona={rona} />
        <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", fontSize: 17, lineHeight: 1.3, overflowWrap: "anywhere" }}>{tajuk}</strong><span style={{ fontSize: 15, lineHeight: 1.35, color: C.txtMuted }}>{sub}</span></span>
        <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
      </button>
    )
    return (
      <Helaian atas={nama ? `${hariTarikh} · ${ditekan.waktu}` : undefined} tajuk={nama ? `${label[p]} ${nama}` : hariTarikh} onTutup={tutup}>
        {!nama && <PilihSatu label="Tugas" pilihan={PERANAN} nilai={p} onUbah={setP} />}
        {tindakan(UserX, "kuning", nama ? `${nama} tidak hadir` : "Tidak hadir", "Orang lain menggantikan", () => { setCara("ganti"); if (nama) setIsi({ [ditekan.id]: gantiAuto(ditekan, p, tim) }) })}
        {bolehTukar.map(n => tindakan(ArrowLeftRight, "biru", nama ? "Tukar hari" : `${n} tukar hari`, `Bertukar tugas dengan ${label[p].toLowerCase()} lain`, () => { setA(n); setCara("tukar") }))}
      </Helaian>
    )
  }

  // ── TIDAK HADIR: satu hari, lima waktu ──
  if (cara === "ganti") {
    const kumpulan = nama ? sehari.filter(s => asal(s) === nama) : sehari, semua = kumpulan.every(s => kini(s) !== asal(s))
    const tanda = (senarai, tidak) => setIsi(x => ({ ...x, ...Object.fromEntries(senarai.map(s => [s.id, tidak ? gantiAuto(s, p, tim) : asal(s)])) }))
    const digantikan = sehari.filter(s => kini(s) && kini(s) !== asal(s)), pasang = new Map()
    for (const s of digantikan) { const k = `${asal(s)}|${kini(s)}`; pasang.set(k, (pasang.get(k) || 0) + 1) }
    const ayat = [...pasang].map(([k, n]) => { const [x, y] = k.split("|"); return jenisGanti(y, tim) === "ganti" ? `${x} wajib ganti balik ${n} waktu ${y}.` : `${x} digalakkan memberi saguhati kepada ${y}.` })
    return (
      <Helaian atas={hariTarikh} tajuk={`${label[p]} tidak hadir`} sub="Tekan nama yang tidak hadir. Tekan lagi jika hadir." onTutup={tutup}>
        <div role="group" aria-label={`${label[p]} sehari`} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sehari.map(s => {
            const tidak = kini(s) !== asal(s)
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <LencanaWaktu neutral waktu={s.waktu} />
                <button type="button" aria-pressed={tidak} aria-label={`${s.waktu}: ${asal(s)} tidak hadir`} onClick={() => tanda([s], !tidak)}
                  style={{ flex: 1, minWidth: 0, minHeight: 48, padding: "4px 8px", borderRadius: 14, border: `1.5px solid ${tidak ? C.border : "transparent"}`, ...(tidak ? { background: C.card, color: C.txtMuted, textDecoration: "line-through" } : ronaPegawai(asal(s), p, tim)), display: "flex", alignItems: "center", gap: 6, fontFamily: "inherit", fontSize: 16, lineHeight: 1.2, fontWeight: tidak ? "500" : "700", textAlign: "left", overflowWrap: "anywhere", cursor: "pointer" }}>
                  {!tidak && <IkonPegawai nama={asal(s)} peranan={p} tim={tim} saiz={22} />}{asal(s)}
                </button>
                {tidak && <>
                  <ArrowRight size={16} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <Lungsur bebas label={`${s.waktu}: pengganti ${asal(s)}`} tajuk={`Pengganti ${asal(s)}, ${s.waktu}`} nilai={kini(s)} kosong="Pilih" onUbah={n => setIsi(x => ({ ...x, [s.id]: n }))}
                    pilihan={[...new Set([...pilihanGanti(s, p, tim), ...semuaPegawai(tim)])].filter(n => n !== asal(s))}
                    style={{ flex: 1, width: "auto", minWidth: 0, minHeight: 48, padding: "4px 7px 4px 9px", gap: 3, fontWeight: "700", ...(kini(s) ? { border: "1.5px solid transparent", ...ronaPegawai(kini(s), p, tim) } : { border: `1.5px solid ${C.danger}` }) }} />
                </>}
              </div>
            )
          })}
        </div>
        <Butang varian="sekunder" onClick={() => tanda(kumpulan.filter(s => semua || kini(s) === asal(s)), !semua)}>{semua ? "Hadir semula sehari" : "Tidak hadir sehari penuh"}</Butang>
        {ayat.length > 0 && <p role="status" style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>{ayat.join(" ")}</p>}
        {kaki(ubah.length > 0 && ubah.every(u => u.nama), { jenis: "ganti", ubah })}
      </Helaian>
    )
  }

  // ── TUKAR HARI: pilih rakan dan harinya ──
  const senaraiB = hariBoleh(data, p, b), slotsA = hariBoleh(data, p, a).find(h => h.tarikh === tarikh)?.slots || []
  if (!hariB) {
    const sebulan = [...new Set(semuaSlot(data).map(s => s.tarikh))].sort(), kosong = new Date(`${sebulan[0]}T00:00:00`).getDay()
    return (
      <Helaian atas={`${label[p]} ${a} · ${hariTarikh}`} tajuk="Tukar hari" sub={`${a} bertukar dengan siapa?`} onTutup={tutup}>
        <PilihNama tanpaLain label="Bertukar dengan" peranan={p} tim={tim} senarai={giliran(tim, p).filter(n => n !== a)} nilai={b} onPilih={setB} />
        {b && !senaraiB.length && <p role="status" style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>{b} tiada hari yang boleh ditukar dalam bulan ini.</p>}
        {senaraiB.length > 0 && <div>
          <h3 style={{ margin: "0 0 6px", fontSize: 16, lineHeight: 1.4, fontWeight: "700" }}>Pilih hari {b}</h3>
          <div role="group" aria-label={`Hari ${b}`} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", margin: "0 -6px", textAlign: "center" }}>
            {SINGKAT.map(h => <span key={h} aria-hidden="true" style={{ fontSize: 13, fontWeight: "600", color: C.txtMuted, paddingBottom: 2 }}>{h}</span>)}
            {Array.from({ length: kosong }, (_, i) => <span key={i} />)}
            {sebulan.map(t => {
              const h = senaraiB.find(x => x.tarikh === t), sama = { display: "flex", alignItems: "center", justifyContent: "center", height: 38, borderRadius: 11, fontSize: 16 }
              if (!h) return <span key={t} aria-hidden="true" style={{ padding: 3 }}><span style={{ ...sama, color: C.txtMuted, ...(t === tarikh && { boxShadow: `inset 0 0 0 2px ${C.navyTxt}`, color: C.txt, fontWeight: "700" }) }}>{+t.slice(8)}</span></span>
              return (
                <button key={t} type="button" aria-label={`${h.hari}, ${tarikhPenuh(t)}: ${b} ${h.slots.length} waktu`} onClick={() => { setHariB(t); setPilih(pasangan(slotsA, h.slots)) }} style={{ padding: 3, border: "none", background: "none", fontFamily: "inherit", cursor: "pointer" }}>
                  <span style={{ ...sama, ...ronaPegawai(b, p, tim), fontWeight: "800" }}>{+t.slice(8)}</span>
                </button>
              )
            })}
          </div>
        </div>}
        {kaki()}
      </Helaian>
    )
  }

  // ── TUKAR HARI: dua hari bersebelahan, nama selepas bertukar ──
  const lajur = [[tarikh, a, b, slotsA], [hariB, b, a, senaraiB.find(h => h.tarikh === hariB)?.slots || []]]
  const baris = NAMA_WAKTU.map(w => lajur.map(([t, , , milik]) => ({ milik: milik.find(s => s.waktu === w), slot: semuaSlot(data).find(s => s.tarikh === t && s.waktu === w) })))
  const ada = (i, s) => pilih[i].includes(s.id), [nA, nB] = pilih.map(x => x.length)
  const setAda = (pasang, hidup) => setPilih(x => x.map((ids, i) => { const s = pasang[i]; return !s ? ids : hidup ? [...new Set([...ids, s.id])] : ids.filter(z => z !== s.id) }))
  const tukar = { peranan: p, a, b, slotA: pilih[0], slotB: pilih[1] }, tindih = tukarBertindih(data, tukar)
  return (
    <Helaian atas={`Tukar hari · ${label[p]}`} tajuk={`${a} dan ${b}`} sub="Jadual selepas bertukar. Tekan ⇄ jika satu waktu tidak ditukar." onTutup={tutup}>
      <div style={{ display: "grid", gridTemplateColumns: "62px 1fr 44px 1fr", gap: "6px 3px", alignItems: "center" }}>
        <span />
        {lajur.map(([t], i) => [i > 0 && <span key="r" />, <strong key={t + i} style={{ textAlign: "center", fontSize: 15, lineHeight: 1.25 }}>{hariDari(t)}<br /><span style={{ fontSize: 19 }}>{+t.slice(8)}</span></strong>])}
        {baris.map((dua, r) => {
          const milik = dua.map(x => x.milik), penuh = milik[0] && milik[1], hidup = milik.some((s, i) => s && ada(i, s))
          const sel = i => {
            const s = milik[i], [, lama, baharu] = lajur[i], t = s && ada(i, s), rupa = { minWidth: 0, minHeight: 46, padding: "3px 4px", borderRadius: 13, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, lineHeight: 1.15, overflowWrap: "anywhere", fontFamily: "inherit" }
            if (!s) return <span key={i} style={{ ...rupa, color: C.txtMuted }}>{dua[i].slot?.[p] || ""}</span>
            return (
              <button key={i} type="button" aria-pressed={t} aria-label={`${hariDari(lajur[i][0])}, ${NAMA_WAKTU[r]}: ${t ? `${baharu} ambil tugas ${lama}` : `${lama}, tidak ditukar`}`} onClick={() => setAda(i ? [null, s] : [s, null], !t)}
                style={{ ...rupa, cursor: "pointer", fontWeight: t ? "800" : "500", ...(t ? { border: "1.5px solid transparent", ...ronaPegawai(baharu, p, tim) } : { border: `1.5px dashed ${C.medanTepi}`, background: C.card, color: C.txtMuted }) }}>
                {t ? baharu : lama}
              </button>
            )
          }
          return [
            <span key={"w" + r} style={{ fontSize: 15, fontWeight: "700" }}>{NAMA_WAKTU[r]}</span>, sel(0),
            penuh ? <button key={"t" + r} type="button" aria-pressed={hidup} aria-label={`Tukar ${NAMA_WAKTU[r]}`} onClick={() => setAda(milik, !hidup)} style={{ width: 44, height: 46, border: "none", borderRadius: 13, background: "none", color: hidup ? C.navyTxt : C.medanTepi, display: "grid", placeItems: "center", cursor: "pointer" }}><ArrowLeftRight size={20} strokeWidth={hidup ? 2.6 : 2} aria-hidden="true" /></button> : <span key={"t" + r} />,
            sel(1),
          ]
        })}
      </div>
      {nA !== nB && <p role="status" style={{ ...nota, background: C.warningLt, color: C.warningTxt }}>Bilangan waktu mesti sama: {hariDari(tarikh)} {nA}, {hariDari(hariB)} {nB}.</p>}
      {tindih.length > 0 && <p role="status" style={{ ...nota, background: C.warningLt, color: C.warningTxt }}>{[...new Set(tindih.map(x => x.nama))].map(n => `${n} akan menjadi imam dan bilal serentak: ${ayatWaktu(tindih.filter(x => x.nama === n).map(x => x.slot.waktu))}.`).join(" ")}</p>}
      {kaki(nA > 0 && nA === nB, { jenis: "tukar", ...tukar })}
    </Helaian>
  )
}
