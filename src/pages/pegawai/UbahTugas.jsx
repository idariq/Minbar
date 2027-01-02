import { useState } from "react"
import { ArrowLeftRight, ArrowRight, ChevronRight, UserX } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { ronaPegawai } from "../../biro/magnet.js"
import { JEMAAH, NAMA_WAKTU, PERANAN, diganti, gantiAuto, jenisGanti, patutGanti, pilihanGanti, semuaPegawai, semuaSlot } from "../../biro/pegawai.js"
import { HAD_GANDINGAN, dekatWaktu } from "../../biro/gantiSendiri.js"
import { hariDari, tarikhPenuh } from "../../biro/tarikh.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { hariBoleh } from "../../biro/tukarTugas.js"
import { NASIHAT_JEMAAH } from "../../biro/urusGanti.js"
import { useKini } from "../../hooks/useKini.js"
import { PilihSatu } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { LencanaWaktu, PetakIkon } from "../../components/ui/Kumpulan.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import IkonPegawai from "./IkonPegawai.jsx"
import RuangTukar, { TANYA_BUANG } from "./RuangTukar.jsx"

const RALAT = {
  berubah: "Jadual ini baru sahaja berubah, jadi perubahan belum disimpan. Tutup, kemudian semak semula.",
  gagal: "Belum disimpan. Semak sambungan internet, kemudian tekan Simpan sekali lagi.",
}
const label = Object.fromEntries(PERANAN)
const nota = { margin: 0, padding: "10px 12px", borderRadius: 14, fontSize: 15, lineHeight: 1.45 }

/** Ruang kerja satu hari dalam jadual yang sudah dikunci. Dibuka dengan menekan satu nama (`peranan`, `id`) atau "Sehari penuh" (tarikh sahaja): semua waktu hari itu terus ditanda tidak hadir.
 *  Jadual sebenar tidak berubah sehingga Simpan. `onSimpan({ jenis: "ganti", peranan, ubah } | { jenis: "tukar", peranan, a, b, slotA, slotB })`
 *  memulangkan "ok", "berubah" atau "gagal"; jika bukan "ok", ruang ini kekal terbuka. `onTutup(perluMuat)`. */
export default function UbahTugas({ data, tarikh, peranan: perananMula, id, onSimpan, onTutup }) {
  const { C } = useTheme()
  const { sahkan } = useUi()
  const masa = useKini(), dekat = s => dekatWaktu(s, masa)
  const tim = timData(data), sehari = semuaSlot(data).filter(s => s.tarikh === tarikh).sort((a, b) => NAMA_WAKTU.indexOf(a.waktu) - NAMA_WAKTU.indexOf(b.waktu))
  const ditekan = sehari.find(s => s.id === id)
  const [p, setP] = useState(perananMula || "imam")
  const asal = s => s[`${p}Asal`]
  const nama = ditekan && asal(ditekan) // orang yang ditekan; kosong jika tarikh sahaja yang ditekan
  const [cara, setCara] = useState(ditekan && diganti(ditekan, p) ? "ganti" : null)
  const [isi, setIsi] = useState({}) // penggantian: id waktu → nama baharu
  const [janji, setJanji] = useState({}) // id waktu → yang sepatutnya mengganti tetapi tidak datang
  const [tanyaJanji, setTanyaJanji] = useState(false)
  const [a, setA] = useState("") // orang yang bertukar hari
  const [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState("")

  const kini = s => isi[s.id] ?? s[p]
  const auto = s => gantiAuto(s, p, tim, dekat(s))
  // Gandingannya sendiri tidak boleh dirancang awal sebagai pengganti
  const terlaluAwal = (s, n) => n === s[p === "imam" ? "bilal" : "imam"] && n !== s[p] && n !== tim.pengerusi && !dekat(s)
  // Pengganti yang menanda sendiri, kemudian ditukar kepada orang lain: dia yang sepatutnya datang, melainkan dibuang dalam pilihan di bawah
  const patutAsal = s => patutGanti(s, p) || (kini(s) !== s[p] && s[`${p}Tanda`]?.oleh === s[p] ? s[p] : "")
  const patut = s => { const n = janji[s.id] ?? patutAsal(s); return n && kini(s) && ![asal(s), kini(s)].includes(n) && kini(s) !== asal(s) ? n : "" }
  const ubah = sehari.filter(s => kini(s) !== s[p] || patut(s) !== patutGanti(s, p)).map(s => ({ id: s.id, dulu: s[p], nama: kini(s), patut: patut(s) }))
  const adaUbah = cara === "ganti" && ubah.length > 0
  const bolehTukar = [...new Set(sehari.map(asal))].filter(n => (!nama || n === nama) && giliran(tim, p).includes(n) && hariBoleh(data, p, n).some(h => h.tarikh === tarikh))

  async function tutup() {
    if (sibuk) return false
    if (adaUbah && ralat !== RALAT.berubah && !(await sahkan(TANYA_BUANG))) return false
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
    setRalat(""); setCara(null); setIsi({}); setJanji({}); setTanyaJanji(false)
  }

  const hariTarikh = `${hariDari(tarikh)}, ${tarikhPenuh(tarikh)}`
  const kaki = (sedia, x) => <>
    {ralat && <p role="alert" style={{ ...nota, background: C.dangerLt, color: C.danger }}>{ralat}</p>}
    <div style={{ display: "flex", gap: 10 }}>
      <Butang varian="sekunder" disabled={sibuk} onClick={kembali} style={{ flex: "0 1 40%" }}>Kembali</Butang>
      <Butang disabled={!sedia || sibuk || ralat === RALAT.berubah} onClick={() => simpan(x)}>{sibuk ? "Menyimpan…" : "Simpan"}</Butang>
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
      <Helaian atas={nama ? `${hariTarikh} · ${ditekan.waktu}` : "Sehari penuh"} tajuk={nama ? `${label[p]} ${nama}` : hariTarikh} onTutup={tutup}>
        {!nama && <PilihSatu label="Tugas" pilihan={PERANAN} nilai={p} onUbah={setP} />}
        {tindakan(UserX, "kuning", nama ? `${nama} tidak hadir` : "Tidak hadir sehari penuh", "Orang lain menggantikan", () => { setCara("ganti"); setIsi(Object.fromEntries((nama ? [ditekan] : sehari.filter(s => s[p] === asal(s))).map(s => [s.id, auto(s)]))) })}
        {bolehTukar.map(n => tindakan(ArrowLeftRight, "biru", nama ? "Tukar hari" : `${n} tukar hari`, `Bertukar tugas dengan ${label[p].toLowerCase()} lain`, () => { setA(n); setCara("tukar") }))}
      </Helaian>
    )
  }

  // ── TIDAK HADIR: satu hari, lima waktu ──
  if (cara === "ganti") {
    const kumpulan = nama ? sehari.filter(s => asal(s) === nama) : sehari, semua = kumpulan.every(s => kini(s) !== asal(s))
    const tanda = (senarai, tidak) => setIsi(x => ({ ...x, ...Object.fromEntries(senarai.map(s => [s.id, tidak ? auto(s) : asal(s)])) }))
    const digantikan = sehari.filter(s => kini(s) && kini(s) !== asal(s)), pasang = new Map()
    for (const s of digantikan) { const k = `${patut(s) || asal(s)}|${kini(s)}`; pasang.set(k, (pasang.get(k) || 0) + 1) }
    const ayat = [...pasang].map(([k, n]) => { const [x, y] = k.split("|"); const jenis = jenisGanti(y, p, tim); return jenis === "jemaah" ? `${x} ${NASIHAT_JEMAAH}.` : jenis === "ganti" ? `${x} wajib ganti balik ${n} waktu ${y}.` : `${x} bayar ${y} ${n} waktu, tidak perlu ganti balik.` })
    const adaJanji = tanyaJanji || Object.keys(janji).length > 0 || digantikan.some(patut)
    return (
      <Helaian atas={hariTarikh} tajuk={`${label[p]} tidak hadir`} sub="Tekan nama yang tidak hadir. Tekan lagi jika hadir." onTutup={tutup}>
        <div role="group" aria-label={`${label[p]} sehari`} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sehari.map(s => {
            const tidak = kini(s) !== asal(s)
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <LencanaWaktu neutral waktu={s.waktu} />
                <button type="button" aria-pressed={tidak} aria-label={`${s.waktu}: ${asal(s)} tidak hadir`} onClick={() => tanda([s], !tidak)}
                  style={{ flex: tidak ? "0 1 auto" : 1, minWidth: 0, minHeight: 48, padding: "4px 8px", borderRadius: 14, border: `1.5px solid ${tidak ? C.border : "transparent"}`, ...(tidak ? { background: C.card, color: C.txtMuted, textDecoration: "line-through" } : ronaPegawai(asal(s), p, tim)), display: "flex", alignItems: "center", gap: 6, fontFamily: "inherit", fontSize: 16, lineHeight: 1.2, fontWeight: tidak ? "500" : "700", textAlign: "left", overflowWrap: "anywhere", cursor: "pointer" }}>
                  {!tidak && <IkonPegawai nama={asal(s)} peranan={p} tim={tim} saiz={22} />}{asal(s)}
                </button>
                {tidak && <>
                  <ArrowRight size={16} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <Lungsur bebas label={`${s.waktu}: pengganti ${asal(s)}`} tajuk={`Pengganti ${asal(s)}, ${s.waktu}`} nilai={kini(s)} kosong="Pilih" onUbah={n => setIsi(x => ({ ...x, [s.id]: n }))}
                    pilihan={[...new Set([...pilihanGanti(s, p, tim), ...semuaPegawai(tim)])].filter(n => n !== asal(s) && !terlaluAwal(s, n)).concat(JEMAAH)}
                    style={{ flex: 1, width: "auto", minWidth: 0, minHeight: 48, padding: "4px 5px 4px 8px", gap: 3, fontWeight: "700", ...(kini(s) ? { border: "1.5px solid transparent", ...ronaPegawai(kini(s), p, tim) } : { border: `1.5px solid ${C.danger}` }) }} />
                </>}
              </div>
            )
          })}
        </div>
        <Butang varian="sekunder" onClick={() => tanda(kumpulan.filter(s => semua || kini(s) === asal(s)), !semua)}>{semua ? "Hadir semula sehari" : "Tidak hadir sehari penuh"}</Butang>
        {digantikan.length > 0 && !adaJanji && <Butang varian="hantu" onClick={() => setTanyaJanji(true)}>Pengganti asal tidak hadir?</Butang>}
        {adaJanji && digantikan.length > 0 && <div role="group" aria-label="Pengganti asal" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: C.txt }}><strong>Pengganti asal.</strong> Pilih pegawai yang sepatutnya menggantikan tetapi tidak hadir. Pegawai ini akan direkodkan sebagai tidak hadir.</p>
          {digantikan.map(s => (
            <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <LencanaWaktu neutral waktu={s.waktu} />
              <Lungsur label={`${s.waktu}: pengganti asal`} tajuk={`Pengganti asal ${asal(s)}, ${s.waktu}`} nilai={patut(s)} onUbah={n => setJanji(x => ({ ...x, [s.id]: n }))}
                pilihan={[{ nilai: "", label: "Tiada" }, ...semuaPegawai(tim).filter(n => ![asal(s), kini(s)].includes(n))]} style={{ flex: 1, width: "auto", minWidth: 0 }} />
            </div>
          ))}
        </div>}
        {digantikan.some(s => !dekat(s)) && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>{p === "imam" ? "Bilal" : "Imam"} yang bergandingan pada waktu itu boleh dipilih mulai {HAD_GANDINGAN} jam sebelum azan.</p>}
        {ayat.length > 0 && <p role="status" style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>{ayat.join(" ")}</p>}
        {kaki(ubah.length > 0 && ubah.every(u => u.nama), { jenis: "ganti", ubah })}
      </Helaian>
    )
  }

  // ── TUKAR HARI ──
  return <RuangTukar data={data} peranan={p} nama={a} tarikh={tarikh} atas={`${label[p]} ${a} · ${hariTarikh}`} tajuk="Tukar hari" sibuk={sibuk} ralat={ralat} mati={ralat === RALAT.berubah}
    labelHantar={sibuk ? "Menyimpan…" : "Simpan"} onHantar={t => simpan({ jenis: "tukar", ...t })} onKembali={kembali} onTutup={() => onTutup(ralat === RALAT.berubah)} />
}
