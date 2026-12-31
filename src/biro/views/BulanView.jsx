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
  const { mod, adaUbah, bendahariToken, bulanAktif, janaKadPenceramah, modalPenceramah, penceramahList, muatSemulaBulanAktif, praLaporanState, pratontonBendahari, pratontonPoster, setModalPenceramah, setPraLaporanState, setPratontonBendahari, setPratontonPoster, setShowSenaraiKad, setStatusSimpan, showSenaraiKad, simpanLoading, simpanSekarang, statusSimpan, timpaDenganVersiSaya } = p
  const { notis } = useUi()
  const [menjanaKad, setMenjanaKad] = useState("") // nama penceramah yang kadnya sedang dijana
  // Senarai kekal terbuka di belakang kad, supaya menutup kad kembali ke senarai untuk penceramah seterusnya
  async function bukaKad(nama) {
    setMenjanaKad(nama)
    try { await janaKadPenceramah(nama, showSenaraiKad) } catch (e) { console.error("Ralat jana kad:", e); notis("Kad tidak dapat dijana. Sila cuba lagi.") } finally { setMenjanaKad("") }
  }
  const teksSimpan = statusSimpan ? "Gagal simpan" : simpanLoading || adaUbah ? "Menyimpan…" : "Tersimpan"
  const kiraKad = {}
  if (showSenaraiKad) showSenaraiKad.data.minggu.flatMap(m => m.slots || []).forEach(s => { if (s.penceramah && s.waktu !== QIAM && !(s.programRasmi && !cariPenceramahDalam(penceramahList, s.penceramah)) && !pegawaiBertugas(s.penceramah)) (kiraKad[s.penceramah] ||= [0, 0, 0])[s.ditangguhJadual ? 2 : ditangguh(s) ? 1 : 0]++ })
  const kad = Object.entries(kiraKad).sort(([a], [b]) => a.localeCompare(b))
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
          <div>
            {kad.map(([nama, n]) => <BarisPilih key={nama} kiri={<Muka nama={nama} url={cariPenceramahDalam(penceramahList, nama)?.gambar_url} />} tajuk={nama} disabled={!!menjanaKad}
              sub={menjanaKad === nama ? "Sedang dijana…" : [n[0] && `${n[0]} kuliah`, n[1] && `${n[1]} ditangguhkan`, n[2] && `${n[2]} dibatalkan`].filter(Boolean).join(", ")} onClick={() => bukaKad(nama)} />)}
            {!kad.length && <KeadaanKosong ikon={Users} mesej="Belum ada penceramah pada bulan ini" petunjuk="Isi penceramah dalam jadual dahulu." />}
          </div>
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
