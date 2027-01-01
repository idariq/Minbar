import { useState } from "react"
import { ArrowLeftRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { ronaPegawai } from "../../biro/magnet.js"
import { NAMA_WAKTU, PERANAN, semuaSlot } from "../../biro/pegawai.js"
import { hariDari, tarikhPenuh } from "../../biro/tarikh.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { ayatWaktu } from "../../biro/tugasSaya.js"
import { hariBoleh, tukarBertindih } from "../../biro/tukarTugas.js"
import { pasangan } from "../../biro/ubahTugas.js"
import { PilihSatu } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { PilihNama } from "./NamaPegawai.jsx"

const SINGKAT = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]
const nota = { margin: 0, padding: "10px 12px", borderRadius: 14, fontSize: 16, lineHeight: 1.45 }
// eslint-disable-next-line react-refresh/only-export-components -- soalan yang sama untuk UbahTugas
export const TANYA_BUANG = { tajuk: "Buang perubahan ini?", mesej: "Perubahan ini belum disimpan.", labelYa: "Buang", labelBatal: "Teruskan", bahaya: true }

/** Menukar tugas `nama` pada `tarikh` dengan hari seorang rakan: pilih rakan dan harinya pada kalendar kecil, kemudian semua waktu atau waktu tertentu, kemudian dua hari bersebelahan selepas bertukar.
 *  Digunakan oleh biro (UbahTugas) dan pegawai sendiri (TukarTugas; `anda` = namanya). `tetap` = rakan sudah diketahui, jadi terus memilih harinya. `kini` = had waktu pegawai: waktu yang sudah masuk tidak boleh ditukar.
 *  `onHantar({ a, b, slotA, slotB })`. `children` di atas senarai rakan. `onKembali` = langkah sebelum ini, jika ada. */
export default function RuangTukar({ data, peranan: p, nama: a, anda, tetap, tarikh, kini, atas, tajuk, sibuk, ralat, mati, labelHantar, onHantar, onKembali, onTutup, children }) {
  const { C } = useTheme()
  const { sahkan } = useUi()
  const tim = timData(data)
  const [rakan, setB] = useState([]), [hariB, setHariB] = useState("")
  const b = tetap || (rakan[0] === p ? rakan[1] : "") // peranan ditukar = pilih rakan semula
  const [pilih, setPilih] = useState([[], []]) // waktu yang ditukar: [hari a, hari b]
  const [pilihWaktu, setPilihWaktu] = useState(false) // langkah "waktu mana"; dilangkau jika hanya satu waktu boleh ditukar
  const [cara, setCara] = useState("semua"), [tertentu, setTertentu] = useState([])

  async function tutup() {
    if (sibuk || (hariB && !mati && !(await sahkan(TANYA_BUANG)))) return false
    onTutup()
  }
  const senaraiB = hariBoleh(data, p, b, kini), slotsA = hariBoleh(data, p, a, kini).find(h => h.tarikh === tarikh)?.slots || [], slotsB = senaraiB.find(h => h.tarikh === hariB)?.slots || []
  const waktuSama = lain => NAMA_WAKTU.filter(w => [slotsA, lain].every(x => x.some(s => s.waktu === w))), samaWaktu = waktuSama(slotsB)
  const undur = !hariB ? onKembali : pilihWaktu || samaWaktu.length < 2 ? () => setHariB("") : () => setPilihWaktu(true)
  const kaki = (sedia, x) => <>
    {ralat && <p role="alert" style={{ ...nota, background: C.dangerLt, color: C.danger }}>{ralat}</p>}
    {(undur || x) && <div style={{ display: "flex", gap: 10 }}>
      <Butang varian="sekunder" disabled={sibuk} onClick={undur} style={{ flex: "0 1 40%" }}>Kembali</Butang>
      {x && <Butang disabled={!sedia || sibuk || mati} onClick={() => onHantar(x)}>{labelHantar}</Butang>}
    </div>}
  </>

  // ── TUKAR HARI: pilih rakan dan harinya ──
  if (!hariB) {
    const sebulan = [...new Set(semuaSlot(data).map(s => s.tarikh))].sort(), kosong = new Date(`${sebulan[0]}T00:00:00`).getDay()
    return (
      <Helaian atas={atas} tajuk={tajuk} sub={tetap ? undefined : `${anda === a ? "Anda" : a} bertukar dengan siapa?`} onTutup={tutup}>
        {children}
        {!tetap && <PilihNama tanpaLain label="Bertukar dengan" peranan={p} tim={tim} senarai={giliran(tim, p).filter(n => n !== a)} nilai={b} onPilih={x => setB([p, x])} />}
        {b && !senaraiB.length && <p role="status" style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>{b} tiada hari yang boleh ditukar dalam bulan ini.</p>}
        {senaraiB.length > 0 && <div>
          <h3 style={{ margin: "0 0 6px", fontSize: 16, lineHeight: 1.4, fontWeight: "700" }}>{anda === b ? `Pilih hari anda untuk diberi kepada ${a}` : `Pilih hari ${b}`}</h3>
          <div role="group" aria-label={`Hari ${b}`} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", margin: "0 -6px", textAlign: "center" }}>
            {SINGKAT.map(h => <span key={h} aria-hidden="true" style={{ fontSize: 14, fontWeight: "600", color: C.txtMuted, paddingBottom: 2 }}>{h}</span>)}
            {Array.from({ length: kosong }, (_, i) => <span key={i} />)}
            {sebulan.map(t => {
              const h = senaraiB.find(x => x.tarikh === t), sama = { display: "flex", alignItems: "center", justifyContent: "center", height: 38, borderRadius: 11, fontSize: 16 }
              if (!h) return <span key={t} aria-hidden="true" style={{ padding: 3 }}><span style={{ ...sama, color: C.txtMuted, ...(t === tarikh && { boxShadow: `inset 0 0 0 2px ${C.navyTxt}`, color: C.txt, fontWeight: "700" }) }}>{+t.slice(8)}</span></span>
              return (
                <button key={t} type="button" aria-label={`${h.hari}, ${tarikhPenuh(t)}: ${b} ${h.slots.length} waktu`} onClick={() => { setHariB(t); setPilih(pasangan(slotsA, h.slots)); setPilihWaktu(waktuSama(h.slots).length > 1); setCara("semua"); setTertentu([]) }} style={{ padding: 3, border: "none", background: "none", fontFamily: "inherit", cursor: "pointer" }}>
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

  // ── TUKAR HARI: semua waktu atau waktu tertentu ──
  const berdua = anda ? `Anda dan ${anda === a ? b : a}` : `${a} dan ${b}`
  if (pilihWaktu) {
    const hanya = s => cara === "semua" ? s : s.filter(x => tertentu.includes(x.waktu))
    return (
      <Helaian atas={berdua} tajuk="Tukar waktu mana?" sub={`${hariDari(tarikh)}, ${tarikhPenuh(tarikh)} dengan ${hariDari(hariB)}, ${tarikhPenuh(hariB)}`} onTutup={tutup}>
        <PilihSatu label="Waktu yang ditukar" pilihan={[["semua", "Semua waktu"], ["tertentu", "Waktu tertentu"]]} nilai={cara} onUbah={setCara} />
        {cara === "tertentu" && <div role="group" aria-label="Waktu" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {samaWaktu.map(w => {
            const ada = tertentu.includes(w)
            return <button key={w} type="button" aria-pressed={ada} onClick={() => setTertentu(ada ? tertentu.filter(x => x !== w) : [...tertentu, w])} style={{ minHeight: 48, padding: "0 14px", borderRadius: 14, border: `1.5px solid ${ada ? C.navy : C.medanTepi}`, background: ada ? C.navy : C.card, color: ada ? "white" : C.txt, fontFamily: "inherit", fontSize: 16, fontWeight: "700", cursor: "pointer" }}>{w}</button>
          })}
        </div>}
        <div style={{ display: "flex", gap: 10 }}>
          <Butang varian="sekunder" onClick={undur} style={{ flex: "0 1 40%" }}>Kembali</Butang>
          <Butang disabled={cara === "tertentu" && !tertentu.length} onClick={() => { setPilih(pasangan(hanya(slotsA), hanya(slotsB))); setPilihWaktu(false) }}>Seterusnya</Butang>
        </div>
      </Helaian>
    )
  }

  // ── TUKAR HARI: dua hari bersebelahan, nama selepas bertukar ──
  const lajur = [[tarikh, a, b, slotsA], [hariB, b, a, slotsB]]
  const baris = NAMA_WAKTU.map(w => lajur.map(([t, , , milik]) => ({ milik: milik.find(s => s.waktu === w), slot: semuaSlot(data).find(s => s.tarikh === t && s.waktu === w) })))
  const ada = (i, s) => pilih[i].includes(s.id), [nA, nB] = pilih.map(x => x.length)
  const setAda = (pasang, hidup) => setPilih(x => x.map((ids, i) => { const s = pasang[i]; return !s ? ids : hidup ? [...new Set([...ids, s.id])] : ids.filter(z => z !== s.id) }))
  const tukar = { a, b, slotA: pilih[0], slotB: pilih[1] }, tindih = tukarBertindih(data, { peranan: p, ...tukar })
  return (
    <Helaian atas={`${tajuk} · ${Object.fromEntries(PERANAN)[p]}`} tajuk={berdua} sub="Jadual selepas bertukar. Tekan ⇄ untuk mengubah waktu." onTutup={tutup}>
      <div style={{ display: "grid", gridTemplateColumns: "62px 1fr 44px 1fr", gap: "6px 3px", alignItems: "center" }}>
        <span />
        {lajur.map(([t], i) => [i > 0 && <span key="r" />, <strong key={t + i} style={{ textAlign: "center", fontSize: 16, lineHeight: 1.25 }}>{hariDari(t)}<br /><span style={{ fontSize: 19 }}>{+t.slice(8)}</span></strong>])}
        {baris.map((dua, r) => {
          const milik = dua.map(x => x.milik), penuh = milik[0] && milik[1], hidup = milik.some((s, i) => s && ada(i, s))
          const sel = i => {
            const s = milik[i], [, lama, baharu] = lajur[i], t = s && ada(i, s), rupa = { minWidth: 0, minHeight: 46, padding: "3px 4px", borderRadius: 13, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, lineHeight: 1.15, overflowWrap: "anywhere", fontFamily: "inherit" }
            if (!s) return <span key={i} style={{ ...rupa, color: C.txtMuted, textAlign: "center" }}>{dua[i].slot?.[p] || ""}</span>
            return (
              <button key={i} type="button" aria-pressed={t} aria-label={`${hariDari(lajur[i][0])}, ${NAMA_WAKTU[r]}: ${t ? `${baharu} ambil tugas ${lama}` : `${lama}, tidak ditukar`}`} onClick={() => setAda(i ? [null, s] : [s, null], !t)}
                style={{ ...rupa, cursor: "pointer", fontWeight: t ? "800" : "500", ...(t ? { border: "1.5px solid transparent", ...ronaPegawai(baharu, p, tim) } : { border: `1.5px dashed ${C.medanTepi}`, background: C.card, color: C.txtMuted }) }}>
                {t ? baharu : lama}
              </button>
            )
          }
          return [
            <span key={"w" + r} style={{ fontSize: 16, fontWeight: "700", letterSpacing: "-0.03em" }}>{NAMA_WAKTU[r]}</span>, sel(0),
            penuh ? <button key={"t" + r} type="button" aria-pressed={hidup} aria-label={`Tukar ${NAMA_WAKTU[r]}`} onClick={() => setAda(milik, !hidup)} style={{ width: 44, height: 46, border: "none", borderRadius: 13, background: "none", color: hidup ? C.navyTxt : C.medanTepi, display: "grid", placeItems: "center", cursor: "pointer" }}><ArrowLeftRight size={20} strokeWidth={hidup ? 2.6 : 2} aria-hidden="true" /></button> : <span key={"t" + r} />,
            sel(1),
          ]
        })}
      </div>
      {nA !== nB && <p role="status" style={{ ...nota, background: C.warningLt, color: C.warningTxt }}>Bilangan waktu mesti sama: {hariDari(tarikh)} {nA}, {hariDari(hariB)} {nB}.</p>}
      {tindih.length > 0 && <p role="status" style={{ ...nota, background: C.warningLt, color: C.warningTxt }}>{[...new Set(tindih.map(x => x.nama))].map(n => `${n} akan menjadi imam dan bilal serentak: ${ayatWaktu(tindih.filter(x => x.nama === n).map(x => x.slot.waktu))}.`).join(" ")}</p>}
      {kaki(nA > 0 && nA === nB, tukar)}
    </Helaian>
  )
}
