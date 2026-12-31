import { useState } from "react"
import { Users } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import BannerSimpan from "../../components/BannerSimpan.jsx"
import PratontonPdf from "../../components/PratontonPdf.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import LaporanBendahari from "../../pages/LaporanBendahari.jsx"
import JadualView from "./JadualView.jsx"
import { QIAM } from "../konstanta.js"
import { cariPenceramahDalam, ditangguh, pegawaiBertugas } from "../slot.js"
import Muka from "./Muka.jsx"
import PengurusPenceramah from "./PengurusPenceramah.jsx"
import PosterProgram from "./PosterProgram.jsx"
import WangView from "./WangView.jsx"

/** Satu bulan: tab Kuliah atau Bendahari, bersama pratonton dan helaian yang dikongsi keduanya. */
export default function BulanView(p) {
  const { C } = useTheme()
  const { mod, adaUbah, bendahariToken, bulanAktif, belumRamadan, janaKadPenceramah, rehatKad, modalPenceramah, penceramahList, muatSemulaBulanAktif, praLaporanState, pratontonBendahari, pratontonPoster, setModalPenceramah, setPraLaporanState, setPratontonBendahari, setPratontonPoster, setShowSenaraiKad, setStatusSimpan, showSenaraiKad, simpanLoading, simpanSekarang, statusSimpan, timpaDenganVersiSaya } = p
  const { notis } = useUi()
  const [menjanaKad, setMenjanaKad] = useState("") // nama penceramah yang kadnya sedang dijana
  // Senarai kekal terbuka di belakang kad, supaya menutup kad kembali ke senarai untuk penceramah seterusnya
  async function bukaKad(nama) {
    setMenjanaKad(nama)
    try { await janaKadPenceramah(nama, showSenaraiKad) } catch (e) { console.error("Ralat jana kad:", e); notis("Kad tidak dapat dijana. Sila cuba lagi.") } finally { setMenjanaKad("") }
  }
  const teksSimpan = statusSimpan ? "Gagal simpan" : simpanLoading || adaUbah ? "Menyimpan…" : "Tersimpan"
  const kiraKad = {}
  if (showSenaraiKad) showSenaraiKad.data.minggu.flatMap(m => m.slots || []).forEach(s => { if (s.penceramah && s.waktu !== QIAM && !(s.programRasmi && !cariPenceramahDalam(penceramahList, s.penceramah)) && !pegawaiBertugas(s.penceramah)) (kiraKad[s.penceramah] ||= [0, 0, 0, 0])[s.ditangguhJadual ? 2 : ditangguh(s) ? 1 : 0]++ })
  if (showSenaraiKad) rehatKad(showSenaraiKad).forEach(s => { (kiraKad[s.penceramah] ||= [0, 0, 0, 0])[3]++ })
  const kad = Object.entries(kiraKad).sort(([a], [b]) => a.localeCompare(b)), adaRehat = kad.some(([, n]) => n[3])
  // Bulan yang ada Ramadan atau raya: asingkan penceramah yang terjejas, kerana kad dan mesejnya berbeza
  const kumpulanKad = adaRehat ? [
    ["Semua direhatkan", kad.filter(([, n]) => n[3] && !(n[0] || n[1] || n[2]))],
    ["Sebahagian direhatkan", kad.filter(([, n]) => n[3] && (n[0] || n[1] || n[2]))],
    ["Tidak terjejas", kad.filter(([, n]) => !n[3])],
  ].filter(([, k]) => k.length) : [["", kad]]
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {pratontonBendahari && bendahariToken && (
        <div style={{ position: "fixed", inset: 0, zIndex: 600, display: "flex", flexDirection: "column", background: C.bg }}>
          <BarTajuk tajuk="Paparan bendahari" sub="Inilah yang dilihat oleh bendahari" onKembali={() => setPratontonBendahari(false)} />
          <div style={{ flex: 1, overflow: "auto" }}>
            <LaporanBendahari token={bendahariToken} onAdminLogin={() => setPratontonBendahari(false)} pratonton />
          </div>
        </div>
      )}
      <BannerSimpan status={statusSimpan} onCubaLagi={() => { setStatusSimpan(null); simpanSekarang() }} onMuatSemula={muatSemulaBulanAktif} onTimpa={timpaDenganVersiSaya} />

      {mod === "wang" ? <WangView key={bulanAktif?.id} {...p} teksSimpan={teksSimpan} /> : <JadualView key={bulanAktif?.id} {...p} teksSimpan={teksSimpan} />}

      {praLaporanState && <PratontonPdf dok={praLaporanState} tajuk="Laporan kewangan" onTutup={() => setPraLaporanState(null)} />}

      {showSenaraiKad && (
        <Helaian atas="Kad penceramah" tajuk={showSenaraiKad.label} sub="Pilih penceramah untuk jana kad" onTutup={() => setShowSenaraiKad(null)}>
          {belumRamadan(showSenaraiKad) && <p role="status" style={{ margin: 0, padding: "11px 14px", borderRadius: 14, fontSize: 15, fontWeight: "600", lineHeight: 1.45, background: C.warningLt, color: C.warningTxt }}>Tarikh Ramadan belum disimpan, jadi kad ini belum mengambil kira Ramadan dan raya. Simpan dahulu dalam Tetapan, Ramadan.</p>}
          {kumpulanKad.map(([tajuk, isi]) => <section key={tajuk} aria-label={tajuk || undefined}>
            {tajuk && <h3 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt }}>{tajuk} ({isi.length})</h3>}
            {isi.map(([nama, n]) => <BarisPilih key={nama} kiri={<Muka nama={nama} url={cariPenceramahDalam(penceramahList, nama)?.gambar_url} />} tajuk={nama} disabled={!!menjanaKad}
              sub={menjanaKad === nama ? "Sedang dijana…" : [n[0] && `${n[0]} kuliah`, n[1] && `${n[1]} ditangguhkan`, n[2] && `${n[2]} dibatalkan`, n[3] && `${n[3]} direhatkan`].filter(Boolean).join(", ")} onClick={() => bukaKad(nama)} />)}
            {!kad.length && <KeadaanKosong ikon={Users} mesej="Belum ada penceramah pada bulan ini" petunjuk="Isi penceramah dalam jadual dahulu." />}
          </section>)}
        </Helaian>
      )}
      {modalPenceramah && (
        <Helaian tajuk="Penceramah" sub="Tambah atau ubah, kemudian tutup untuk sambung" onTutup={() => setModalPenceramah(false)}>
          <PengurusPenceramah {...p} />
        </Helaian>
      )}
      <PosterProgram poster={pratontonPoster} onTutup={() => setPratontonPoster(null)} />
    </div>
  )
}
