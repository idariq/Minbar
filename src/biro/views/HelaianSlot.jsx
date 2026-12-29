import { HandCoins, Image, Pencil } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import { adaLejar } from "../lejar.js"
import { saguhatiPengerusi } from "../programBesar.js"
import { bolehSerahan } from "../serahan.js"

function teksWang(slot, data) {
  if (slot.muslimat) return "Saguhati diuruskan HELWA."
  const saguhati = Number(slot.kadar) || 0, sarapan = Number(slot.sarapan) || 0, kos = saguhati + sarapan
  const pecahan = [saguhati > 0 && `saguhati RM ${saguhati}`, sarapan > 0 && `sarapan RM ${sarapan}`].filter(Boolean).join(" dan ").replace(/^s/, "S")
  if (saguhatiPengerusi(slot) && slot.status !== "Tangguh") return `Saguhati diberi terus oleh Pengerusi.${kos ? ` ${pecahan}${slot.sebenar ? " dibayar" : ""}.` : ""}`
  if (!kos) return "Tiada saguhati."
  if (slot.status === "Tangguh") return adaLejar(data) ? `Tidak dibayar. RM ${kos} kekal dalam baki.` : `Tidak dibayar. ${pecahan} dianjak ke slot lain.`
  return `${pecahan}${slot.sebenar ? " dibayar" : ""}.`
}

/** Semua tindakan satu kuliah: kehadiran, pengganti, poster, ubah butiran. */
export default function HelaianSlot({ slot, data, atas, tajuk, sub, penceramahList, pilihanPengisian, pilihanProgram, onStatus, onGanti, onPengisianGanti, onProgramGanti, onPoster, posterLabel = "Poster", posterSedia, onSerahan, onUbah, onTutup }) {
  const { C } = useTheme()
  const kedua = { minHeight: 52, borderRadius: 16, border: `1px solid ${C.border}`, background: C.bg, color: C.navyTxt, fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }
  const pengganti = penceramahList.map(p => p.nama)
  return (
    <Helaian atas={atas} tajuk={tajuk} sub={sub} onTutup={onTutup}>
      {slot.ditangguhJadual ? (
        <div style={{ padding: 14, borderRadius: 16, background: C.warningLt, color: C.warningTxt, fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>
          Ditangguhkan dalam jadual{slot.ganti ? `: ${slot.ganti}` : ""}. Tekan Ubah butiran untuk mengaktifkannya semula.
        </div>
      ) : (<>
      <div role="group" aria-label="Status kehadiran" style={{ display: "flex", gap: 5, padding: 5, borderRadius: 19, background: C.bg, border: `1px solid ${C.border}` }}>
        {["Hadir", "Ganti", "Tangguh"].map(v => {
          const pilih = slot.status === v
          return (
            <button key={v} type="button" aria-pressed={pilih} onClick={() => onStatus(v)}
              style={{ flex: 1, minHeight: 52, borderRadius: 14, border: "none", cursor: "pointer", fontSize: 16, fontWeight: "700", fontFamily: "inherit",
                background: pilih ? (v === "Hadir" ? C.hijauPadat : C.navy) : "transparent", color: pilih ? "white" : C.txt }}>
              {v}
            </button>
          )
        })}
      </div>
      {slot.status === "Ganti" && (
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
      <div style={{ fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>
        {teksWang(slot, data)}
        {slot.hadirAuto && <div style={{ fontWeight: "500", color: C.txtMuted }}>Ditanda Hadir secara automatik.</div>}
        {slot.autoTutup && !slot.status && <div style={{ fontWeight: "500", color: C.txtMuted }}>Status dikosongkan, jadi tidak ditanda Hadir secara automatik. Tekan Hadir jika kuliah berlangsung.</div>}
      </div>
      {bolehSerahan(slot, data) && <button type="button" onClick={onSerahan} style={{ ...kedua, background: C.rona.hijau[0], color: C.rona.hijau[1], border: "none" }}><HandCoins size={20} aria-hidden="true" /> Bendahari beri mulai sini</button>}
      </>)}
      {onPoster && <button type="button" onClick={onPoster} disabled={!posterSedia} style={{ ...kedua, opacity: posterSedia ? 1 : 0.6 }}><Image size={20} aria-hidden="true" /> {posterSedia ? posterLabel : "Menjana…"}</button>}
      <button type="button" onClick={onUbah} style={{ minHeight: 46, border: "none", background: "none", color: C.navyTxt, fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Pencil size={18} aria-hidden="true" /> Ubah butiran
      </button>
    </Helaian>
  )
}
