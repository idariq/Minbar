import { useEffect, useRef, useState } from "react"
import { Banknote, HandCoins, Image, Pencil } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Baris } from "../../components/ui/Borang.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import { penerimaSaguhati } from "../bayaran.js"
import { adaLejar } from "../lejar.js"
import { getNamaProgram } from "../program.js"
import { LALUAN, pilihanLaluan, saguhatiPengerusi, sebabBatal } from "../programBesar.js"
import { perluBatal, statusSlot } from "../slot.js"
import { bolehSerahan } from "../serahan.js"
import BayaranPenceramah from "./BayaranPenceramah.jsx"

function teksWang(slot, data) {
  if (slot.muslimat) return "Saguhati diuruskan HELWA."
  const saguhati = Number(slot.kadar) || 0, sarapan = Number(slot.sarapan) || 0, kos = saguhati + sarapan
  const pecahan = [saguhati > 0 && `saguhati RM ${saguhati}`, sarapan > 0 && `sarapan RM ${sarapan}`].filter(Boolean).join(" dan ").replace(/^s/, "S")
  if (saguhatiPengerusi(slot) && slot.status !== "Tangguh") return `Saguhati diberi terus oleh Pengerusi.${kos ? ` ${pecahan}${slot.sebenar ? " dibayar" : ""}.` : ""}`
  if (!kos) return "Tiada saguhati."
  if (slot.status === "Tangguh") return adaLejar(data) ? `Tidak dibayar. RM ${kos} kekal dalam baki.` : `Tidak dibayar. ${pecahan} dianjak ke slot lain.`
  return `${pecahan}${slot.sebenar ? " dibayar" : ""}.`
}

const LAIN = "\0lain"
/** Sebab batal: "Memberi laluan kepada" + nama program yang dipilih, atau ayat sendiri.
 *  Ayat sendiri disimpan apabila selesai ditaip (keluar dari medan atau helaian ditutup), bukan setiap huruf. */
function SebabBatal({ slot, data, bulan, onSimpan }) {
  const { C } = useTheme()
  const asal = slot.ganti === "Tiada Pengganti" ? "" : slot.ganti || ""
  const auto = sebabBatal({ ...slot, ganti: "" }, data, bulan)
  const [lain, setLain] = useState(!!asal && !asal.startsWith(LALUAN))
  const [teks, setTeks] = useState(lain ? asal : "")
  const belum = useRef(null)
  const refSimpan = useRef(onSimpan)
  useEffect(() => { refSimpan.current = onSimpan })
  const simpan = () => { if (belum.current !== null) refSimpan.current(belum.current.trim()); belum.current = null }
  useEffect(() => simpan, [])
  function pilih(v) {
    setLain(v === LAIN)
    belum.current = null
    onSimpan(v === LAIN ? teks.trim() : !v || LALUAN + v === auto ? "" : LALUAN + v)
  }
  const kini = (lain ? teks.trim() : asal) || auto
  return (
    <Baris label={lain ? "Sebab" : "Sebab: memberi laluan kepada"} petunjuk={kini ? `Kad penceramah menulis: Ditangguhkan. ${kini}.` : "Dipaparkan dalam kad penceramah."}>
      <Lungsur bebas penuh label="Memberi laluan kepada" tajuk="Memberi laluan kepada" kosong="Pilih program" nilai={lain ? LAIN : kini.startsWith(LALUAN) ? kini.slice(LALUAN.length) : ""} onUbah={pilih}
        pilihan={[...pilihanLaluan(slot, data, bulan), { nilai: LAIN, label: "Sebab lain" }]} style={{ minHeight: 52, borderRadius: 14, fontSize: 16 }} />
      {lain && <input aria-label="Sebab lain" value={teks} placeholder="cth: Gotong-royong masjid" onChange={e => { setTeks(e.target.value); belum.current = e.target.value }} onBlur={simpan}
        style={{ width: "100%", minHeight: 50, marginTop: 10, padding: "10px 14px", borderRadius: 14, border: `1px solid ${C.medanTepi}`, background: C.medan, color: C.txt, fontSize: 16, fontFamily: "inherit", boxSizing: "border-box" }} />}
    </Baris>
  )
}

/** Semua tindakan satu kuliah: kehadiran, pengganti, saguhati dalam talian, poster, ubah butiran. `semuaPenceramah` = semua dalam senarai, termasuk yang tidak aktif. */
export default function HelaianSlot({ slot, data, bulan, atas, tajuk, sub, penceramahList, semuaPenceramah, pilihanPengisian, pilihanProgram, onStatus, onSebab, onGanti, onPengisianGanti, onProgramGanti, onPoster, posterLabel = "Poster", posterSedia, onSerahan, onUbah, onTutup }) {
  const { C } = useTheme()
  const kedua = { minHeight: 52, borderRadius: 16, border: `1px solid ${C.border}`, background: C.bg, color: C.navyTxt, fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }
  const batal = !!slot.ditangguhJadual
  const tindih = perluBatal(slot, data, bulan)
  const pengganti = penceramahList.map(p => p.nama)
  const penerima = penerimaSaguhati(slot, semuaPenceramah), [bayar, setBayar] = useState(null)
  return (
    <Helaian atas={atas} tajuk={tajuk} sub={sub} onTutup={onTutup}>
      {tindih && (
        <div role="note" style={{ padding: 14, borderRadius: 16, background: C.warningLt, color: C.warningTxt, fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>
          Bertindih dengan {getNamaProgram(tindih)}. Batalkan kuliah ini jika program itu menggantikannya.
          <button type="button" onClick={() => onStatus("Batal")} style={{ ...kedua, width: "100%", minHeight: 48, marginTop: 12, background: C.card }}>Batalkan kuliah ini</button>
        </div>
      )}
      <div role="group" aria-label="Status kehadiran" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 5, padding: 5, borderRadius: 19, background: C.bg, border: `1px solid ${C.border}` }}>
        {["Hadir", "Ganti", "Tangguh", "Batal"].map(v => {
          const pilih = statusSlot(slot) === v
          return (
            <button key={v} type="button" aria-pressed={pilih} onClick={() => onStatus(v)}
              style={{ minHeight: 48, borderRadius: 14, border: "none", cursor: "pointer", fontSize: 16, fontWeight: "700", fontFamily: "inherit",
                background: pilih ? (v === "Hadir" ? C.hijauPadat : C.navy) : "transparent", color: pilih ? "white" : C.txt }}>
              {v}
            </button>
          )
        })}
      </div>
      {batal && <div style={{ fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>Kuliah tidak diadakan. Tiada peruntukan, dan tidak dipaparkan dalam jadual A2.</div>}
      {batal && <SebabBatal key={slot.id} {...{ slot, data, bulan }} onSimpan={onSebab} />}
      {!batal && slot.status === "Ganti" && (
        <div>
          <div style={{ fontSize: 15, fontWeight: "700", marginBottom: 6 }}>Siapa yang ganti?</div>
          <Lungsur label="Pengganti" tajuk="Pilih pengganti" cari kosong="Pilih pengganti" nilai={slot.ganti || ""} onUbah={onGanti}
            pilihan={slot.ganti && !pengganti.includes(slot.ganti) ? [slot.ganti, ...pengganti] : pengganti}
            style={{ minHeight: 52, borderRadius: 14, fontSize: 16 }} />
          {slot.ganti && <>
            <div style={{ fontSize: 15, fontWeight: "700", margin: "14px 0 6px" }}>Program</div>
            <Lungsur label="Program pengganti" tajuk="Pilih program" nilai={slot.programGanti || ""} onUbah={onProgramGanti} pilihan={pilihanProgram}
              style={{ minHeight: 52, borderRadius: 14, fontSize: 16 }} />
            <div style={{ fontSize: 15, fontWeight: "700", margin: "14px 0 6px" }}>Pengisian</div>
            <Lungsur label="Pengisian pengganti" tajuk="Pilih pengisian" cari nilai={slot.pengisianGanti || ""} onUbah={onPengisianGanti} pilihan={pilihanPengisian}
              style={{ minHeight: 52, borderRadius: 14, fontSize: 16 }} />
          </>}
        </div>
      )}
      {!batal && <div style={{ fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>
        {teksWang(slot, data)}
        {slot.hadirAuto && <div style={{ fontWeight: "500", color: C.txtMuted }}>Ditanda Hadir secara automatik.</div>}
        {slot.autoTutup && !slot.status && <div style={{ fontWeight: "500", color: C.txtMuted }}>Status dikosongkan, jadi tidak ditanda Hadir secara automatik. Tekan Hadir jika kuliah berlangsung.</div>}
      </div>}
      {bolehSerahan(slot, data) && <button type="button" onClick={onSerahan} style={{ ...kedua, background: C.rona.hijau[0], color: C.rona.hijau[1], border: "none" }}><HandCoins size={20} aria-hidden="true" /> Bendahari beri mulai sini</button>}
      {penerima.map(p => <button key={p.id} type="button" onClick={() => setBayar(p)} style={kedua}><Banknote size={20} aria-hidden="true" style={{ flexShrink: 0 }} /> {penerima.length > 1 ? `Bayar ${p.nama}` : "Bayar saguhati"}</button>)}
      {onPoster && <button type="button" onClick={onPoster} disabled={!posterSedia} style={{ ...kedua, opacity: posterSedia ? 1 : 0.6 }}><Image size={20} aria-hidden="true" /> {posterSedia ? posterLabel : "Menjana…"}</button>}
      <button type="button" onClick={onUbah} style={{ minHeight: 46, border: "none", background: "none", color: C.navyTxt, fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Pencil size={18} aria-hidden="true" /> Ubah butiran
      </button>
      {bayar && <BayaranPenceramah penceramah={bayar} tajuk={penerima.length > 1 ? "Bayar saguhati" : `Saguhati RM ${Number(slot.kadar)}`} onTutup={() => setBayar(null)}
        nota={[penerima.length > 1 && `Saguhati program ini RM ${Number(slot.kadar)} untuk ${penerima.length} penceramah.`, slot.sarapan > 0 && `Tidak termasuk sarapan RM ${Number(slot.sarapan)}.`].filter(Boolean).join(" ")} />}
    </Helaian>
  )
}
