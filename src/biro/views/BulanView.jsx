import { Users } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import BannerSimpan from "../../components/BannerSimpan.jsx"
import PratontonPdf from "../../components/PratontonPdf.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import LaporanBendahari from "../../pages/LaporanBendahari.jsx"
import JadualView from "./JadualView.jsx"
import { cariPenceramahDalam } from "../slot.js"
import Muka from "./Muka.jsx"
import PengurusPenceramah from "./PengurusPenceramah.jsx"
import PratontonPoster from "./PratontonPoster.jsx"
import WangView from "./WangView.jsx"

/** Satu bulan: tab Jadual atau Wang, bersama pratonton dan helaian yang dikongsi keduanya. */
export default function BulanView(p) {
  const { C } = useTheme()
  const { mod, adaUbah, bendahariLink, bulanAktif, data, janaKadPenceramah, modalPenceramah, penceramahList, muatSemulaBulanAktif, praLaporanState, praState, pratontonBendahari, pratontonPoster, setModalPenceramah, setPraLaporanState, setPraState, setPratontonBendahari, setPratontonPoster, setShowSenaraiKad, setStatusSimpan, showSenaraiKad, simpanLoading, simpanSekarang, statusSimpan, timpaDenganVersiSaya } = p
  const teksSimpan = statusSimpan ? "Gagal simpan" : simpanLoading || adaUbah ? "Menyimpan…" : "Tersimpan"
  const kiraKad = {}
  if (showSenaraiKad) data.minggu.flatMap(m => m.slots || []).forEach(s => { if (s.penceramah && !s.ditangguhJadual) kiraKad[s.penceramah] = (kiraKad[s.penceramah] || 0) + 1 })
  const kad = Object.entries(kiraKad).sort(([a], [b]) => a.localeCompare(b))
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <PratontonPoster poster={pratontonPoster} onTutup={() => setPratontonPoster(null)} />
      {pratontonBendahari && bendahariLink && (
        <div style={{ position: "fixed", inset: 0, zIndex: 600, display: "flex", flexDirection: "column", background: C.bg }}>
          <BarTajuk tajuk="Paparan bendahari" sub="Inilah yang dilihat oleh bendahari" onKembali={() => setPratontonBendahari(false)} />
          <div style={{ flex: 1, overflow: "auto" }}>
            <LaporanBendahari token={bendahariLink.split("bendahari=")[1]} onAdminLogin={() => setPratontonBendahari(false)} pratonton />
          </div>
        </div>
      )}
      <BannerSimpan status={statusSimpan} onCubaLagi={() => { setStatusSimpan(null); simpanSekarang() }} onMuatSemula={muatSemulaBulanAktif} onTimpa={timpaDenganVersiSaya} />

      {mod === "wang" ? <WangView key={bulanAktif?.id} {...p} teksSimpan={teksSimpan} /> : <JadualView key={bulanAktif?.id} {...p} teksSimpan={teksSimpan} />}

      {praLaporanState && <PratontonPdf dok={praLaporanState} tajuk="Laporan" onTutup={() => setPraLaporanState(null)} />}
      {praState && <PratontonPdf dok={praState} tajuk="Jadual" onTutup={() => setPraState(null)} />}

      {showSenaraiKad && (
        <Helaian tajuk="Kad penceramah" sub="Pilih penceramah untuk jana kad" onTutup={() => setShowSenaraiKad(false)}>
          <div>
            {kad.map(([nama, n]) => <BarisPilih key={nama} kiri={<Muka nama={nama} url={cariPenceramahDalam(penceramahList, nama)?.gambar_url} />} tajuk={nama} sub={`${n} kuliah`} onClick={async () => { setShowSenaraiKad(false); await janaKadPenceramah(nama) }} />)}
            {!kad.length && <KeadaanKosong ikon={Users} mesej="Belum ada penceramah bulan ini" petunjuk="Isi penceramah dalam jadual dahulu." />}
          </div>
        </Helaian>
      )}
      {modalPenceramah && (
        <Helaian tajuk="Penceramah" sub="Tambah atau ubah, kemudian tutup untuk sambung" onTutup={() => setModalPenceramah(false)}>
          <PengurusPenceramah {...p} />
        </Helaian>
      )}
    </div>
  )
}
